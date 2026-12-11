import { valentineDemoGift } from "@/data/valentineDemo";
import MuseumExperience from "@/components/museum/MuseumExperience";

export default function MuseumDemoPage() {
  return <MuseumExperience giftData={valentineDemoGift} roomId="demo" />;
}
