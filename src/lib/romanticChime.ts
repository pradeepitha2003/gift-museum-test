export function playRomanticChime(): void {
  if (typeof window === "undefined") return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Soft warm Cmaj9 harp-like chime notes (C5, E5, G5, B5, D6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    masterGain.connect(ctx.destination);

    notes.forEach((freq, idx) => {
      const startTime = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, startTime);

      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(0.28 / (1 + idx * 0.14), startTime + 0.035);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.65);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      osc.stop(startTime + 1.7);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {
        // Ignore close errors if context is already closed
      });
    }, 2500);
  } catch {
    // Gracefully ignore audio errors (e.g., restricted autoplay environments)
  }
}
