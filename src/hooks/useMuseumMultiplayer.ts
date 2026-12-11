"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseClientOrNull } from "@/lib/supabase";

export interface LocalPlayerProfile {
  id: string;
  name: string;
  color: string;
}

export interface PlayerPose {
  x: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  isSitting: boolean;
}

export interface PoseBroadcastPayload extends PlayerPose {
  id: string;
  name: string;
  color: string;
}

export interface ChatBroadcastPayload {
  id: string;
  name: string;
  text: string;
  timestamp: number;
}

export interface CelebrateBroadcastPayload {
  byName: string;
}

export interface RemoteChatBubble {
  text: string;
  timestamp: number;
}

export interface RemoteVisitor {
  id: string;
  name: string;
  color: string;
  lastChat?: RemoteChatBubble;
}

interface PresenceMeta {
  id?: string;
  name?: string;
  color?: string;
  x?: number;
  z?: number;
  yaw?: number;
  isMoving?: boolean;
  isSitting?: boolean;
}

interface UseMuseumMultiplayerOptions {
  roomId: string;
  profile: LocalPlayerProfile | null;
  localPoseRef: MutableRefObject<PlayerPose>;
  onRemoteCelebrate: (byName: string) => void;
}

interface UseMuseumMultiplayerResult {
  remoteVisitors: RemoteVisitor[];
  remotePosesRef: MutableRefObject<Record<string, PoseBroadcastPayload>>;
  isConnected: boolean;
  sendChat: (text: string) => void;
  broadcastCelebrate: () => void;
}

const POSE_INTERVAL_MS = 66; // ~15 updates/sec
const HEARTBEAT_MS = 4500;
const CHAT_BUBBLE_LIFETIME_MS = 6000;

export function useMuseumMultiplayer({
  roomId,
  profile,
  localPoseRef,
  onRemoteCelebrate,
}: UseMuseumMultiplayerOptions): UseMuseumMultiplayerResult {
  const [remoteVisitors, setRemoteVisitors] = useState<RemoteVisitor[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const remotePosesRef = useRef<Record<string, PoseBroadcastPayload>>({});
  const channelRef = useRef<RealtimeChannel | null>(null);
  const onRemoteCelebrateRef = useRef(onRemoteCelebrate);
  const chatTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    onRemoteCelebrateRef.current = onRemoteCelebrate;
  }, [onRemoteCelebrate]);

  useEffect(() => {
    if (!profile) {
      return;
    }

    const supabase = getSupabaseClientOrNull();
    if (!supabase) {
      // Gracefully degrade to solo mode if Supabase env vars are missing
      return;
    }

    const myId = profile.id;
    const channelName = `museum-room:${roomId}`;
    const channel = supabase.channel(channelName, {
      config: {
        presence: { key: myId },
        broadcast: { self: false },
      },
    });
    channelRef.current = channel;

    const syncFromPresence = () => {
      const state = channel.presenceState<PresenceMeta>();
      const activeIds = new Set<string>();
      const discovered: Array<{ id: string; name: string; color: string }> = [];

      Object.entries(state).forEach(([presenceKey, entries]) => {
        const latest = entries[entries.length - 1];
        const visitorId = latest?.id || presenceKey;
        if (!visitorId || visitorId === myId) return;

        activeIds.add(visitorId);
        const name = latest?.name?.trim() || "Visitor";
        const color = latest?.color || "#d4af37";
        discovered.push({ id: visitorId, name, color });

        // Initialize pose entry if we haven't received a broadcast pose yet
        if (!remotePosesRef.current[visitorId]) {
          remotePosesRef.current[visitorId] = {
            id: visitorId,
            name,
            color,
            x: typeof latest?.x === "number" ? latest.x : 0,
            z: typeof latest?.z === "number" ? latest.z : 6.2,
            yaw: typeof latest?.yaw === "number" ? latest.yaw : 0,
            isMoving: Boolean(latest?.isMoving),
            isSitting: Boolean(latest?.isSitting),
          };
        }
      });

      // Prune disconnected visitor poses
      Object.keys(remotePosesRef.current).forEach((id) => {
        if (!activeIds.has(id)) {
          delete remotePosesRef.current[id];
        }
      });

      setRemoteVisitors((prev) => {
        const prevMap = new Map(prev.map((v) => [v.id, v]));
        return discovered.map((item) => {
          const existing = prevMap.get(item.id);
          return {
            id: item.id,
            name: item.name,
            color: item.color,
            lastChat: existing?.lastChat,
          };
        });
      });
    };

    channel.on("presence", { event: "sync" }, syncFromPresence);
    channel.on("presence", { event: "join" }, syncFromPresence);
    channel.on("presence", { event: "leave" }, syncFromPresence);

    channel.on(
      "broadcast",
      { event: "pose" },
      ({ payload }: { payload: PoseBroadcastPayload }) => {
        if (!payload || !payload.id || payload.id === myId) return;

        remotePosesRef.current[payload.id] = payload;

        // Only update React state if this visitor isn't listed yet or changed display info
        setRemoteVisitors((prev) => {
          const existing = prev.find((v) => v.id === payload.id);
          if (
            existing &&
            existing.name === payload.name &&
            existing.color === payload.color
          ) {
            return prev;
          }
          if (existing) {
            return prev.map((v) =>
              v.id === payload.id
                ? { ...v, name: payload.name, color: payload.color }
                : v
            );
          }
          return [
            ...prev,
            { id: payload.id, name: payload.name, color: payload.color },
          ];
        });
      }
    );

    channel.on(
      "broadcast",
      { event: "chat" },
      ({ payload }: { payload: ChatBroadcastPayload }) => {
        if (!payload || !payload.id || payload.id === myId || !payload.text) {
          return;
        }

        const msgTimestamp = payload.timestamp || Date.now();
        const visitorId = payload.id;

        setRemoteVisitors((prev) => {
          const exists = prev.some((v) => v.id === visitorId);
          if (!exists) {
            return [
              ...prev,
              {
                id: visitorId,
                name: payload.name || "Visitor",
                color: remotePosesRef.current[visitorId]?.color || "#d4af37",
                lastChat: { text: payload.text, timestamp: msgTimestamp },
              },
            ];
          }
          return prev.map((v) =>
            v.id === visitorId
              ? {
                  ...v,
                  name: payload.name || v.name,
                  lastChat: { text: payload.text, timestamp: msgTimestamp },
                }
              : v
          );
        });

        // Clear existing timeout for this visitor and auto-fade after 6s
        const prevTimer = chatTimersRef.current.get(visitorId);
        if (prevTimer) {
          window.clearTimeout(prevTimer);
        }
        const timerId = window.setTimeout(() => {
          setRemoteVisitors((prev) =>
            prev.map((v) =>
              v.id === visitorId && v.lastChat?.timestamp === msgTimestamp
                ? { ...v, lastChat: undefined }
                : v
            )
          );
          chatTimersRef.current.delete(visitorId);
        }, CHAT_BUBBLE_LIFETIME_MS);
        chatTimersRef.current.set(visitorId, timerId);
      }
    );

    channel.on(
      "broadcast",
      { event: "celebrate" },
      ({ payload }: { payload: CelebrateBroadcastPayload }) => {
        onRemoteCelebrateRef.current(payload?.byName || "Your partner");
      }
    );

    let lastSent: PlayerPose | null = null;
    let lastSentAt = 0;

    const sendCurrentPose = (force = false) => {
      if (channelRef.current !== channel) return;
      const pose = localPoseRef.current;
      const now = Date.now();

      const changed =
        !lastSent ||
        Math.abs(pose.x - lastSent.x) > 0.015 ||
        Math.abs(pose.z - lastSent.z) > 0.015 ||
        Math.abs(pose.yaw - lastSent.yaw) > 0.02 ||
        pose.isMoving !== lastSent.isMoving ||
        pose.isSitting !== lastSent.isSitting;

      if (!force && !changed && now - lastSentAt < HEARTBEAT_MS) {
        return;
      }

      lastSent = { ...pose };
      lastSentAt = now;

      const payload: PoseBroadcastPayload = {
        id: profile.id,
        name: profile.name,
        color: profile.color,
        x: Number(pose.x.toFixed(3)),
        z: Number(pose.z.toFixed(3)),
        yaw: Number(pose.yaw.toFixed(3)),
        isMoving: pose.isMoving,
        isSitting: pose.isSitting,
      };

      void channel.send({
        type: "broadcast",
        event: "pose",
        payload,
      });
    };

    let poseTimer: number | null = null;

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        setIsConnected(true);
        const initialPose = localPoseRef.current;
        void channel.track({
          id: profile.id,
          name: profile.name,
          color: profile.color,
          x: initialPose.x,
          z: initialPose.z,
          yaw: initialPose.yaw,
          isMoving: initialPose.isMoving,
          isSitting: initialPose.isSitting,
        });
        sendCurrentPose(true);
        poseTimer = window.setInterval(
          () => sendCurrentPose(false),
          POSE_INTERVAL_MS
        );
      } else if (
        status === "CLOSED" ||
        status === "CHANNEL_ERROR" ||
        status === "TIMED_OUT"
      ) {
        setIsConnected(false);
      }
    });

    const timersMap = chatTimersRef.current;

    return () => {
      if (poseTimer !== null) {
        window.clearInterval(poseTimer);
      }
      timersMap.forEach((timerId) => window.clearTimeout(timerId));
      timersMap.clear();
      remotePosesRef.current = {};
      channelRef.current = null;
      setIsConnected(false);
      setRemoteVisitors([]);
      void channel.untrack();
      void supabase.removeChannel(channel);
    };
  }, [roomId, profile, localPoseRef]);

  const sendChat = useCallback(
    (rawText: string) => {
      const text = rawText.trim().slice(0, 80);
      if (!text || !profile || !channelRef.current) return;

      const payload: ChatBroadcastPayload = {
        id: profile.id,
        name: profile.name,
        text,
        timestamp: Date.now(),
      };

      void channelRef.current.send({
        type: "broadcast",
        event: "chat",
        payload,
      });
    },
    [profile]
  );

  const broadcastCelebrate = useCallback(() => {
    if (!profile || !channelRef.current) return;

    const payload: CelebrateBroadcastPayload = {
      byName: profile.name,
    };

    void channelRef.current.send({
      type: "broadcast",
      event: "celebrate",
      payload,
    });
  }, [profile]);

  return {
    remoteVisitors,
    remotePosesRef,
    isConnected,
    sendChat,
    broadcastCelebrate,
  };
}
