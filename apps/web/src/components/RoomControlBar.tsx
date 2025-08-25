import { ControlBar } from "@twilio-video-app/ui";

interface RoomControlBarProps {
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  isHandRaised: boolean;
  isChatOpen: boolean;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onToggleHandRaise: () => void;
  onToggleChat: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
}

export function RoomControlBar(props: RoomControlBarProps) {
  return (
    <div className="flex justify-center">
      <ControlBar {...props} />
    </div>
  );
}
