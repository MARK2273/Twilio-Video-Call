import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Monitor, 
  MonitorOff,
  Hand,
  MessageSquare,
  Settings,
  PhoneOff
} from "lucide-react";
import { IconButton } from "./IconButton";

export interface ControlBarProps {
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
  className?: string;
}

export function ControlBar({
  isMuted,
  isVideoEnabled,
  isScreenSharing,
  isHandRaised,
  isChatOpen,
  onToggleMute,
  onToggleVideo,
  onToggleScreenShare,
  onToggleHandRaise,
  onToggleChat,
  onOpenSettings,
  onLeave,
  className,
}: ControlBarProps) {
  return (
    <div className={`flex items-center justify-center gap-2 p-4 bg-white/10 backdrop-blur-sm rounded-lg ${className}`}>
      <IconButton
        icon={isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        tooltip={isMuted ? "Unmute" : "Mute"}
        hotkey="M"
        pressed={!isMuted}
        onClick={onToggleMute}
        variant={isMuted ? "destructive" : "ghost"}
      />
      
      <IconButton
        icon={isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        tooltip={isVideoEnabled ? "Turn off camera" : "Turn on camera"}
        hotkey="V"
        pressed={isVideoEnabled}
        onClick={onToggleVideo}
        variant={!isVideoEnabled ? "destructive" : "ghost"}
      />
      
      <IconButton
        icon={isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
        tooltip={isScreenSharing ? "Stop sharing" : "Share screen"}
        hotkey="S"
        pressed={isScreenSharing}
        onClick={onToggleScreenShare}
      />
      
      <IconButton
        icon={<Hand className="w-5 h-5" />}
        tooltip={isHandRaised ? "Lower hand" : "Raise hand"}
        pressed={isHandRaised}
        onClick={onToggleHandRaise}
        variant={isHandRaised ? "default" : "ghost"}
      />
      
      <IconButton
        icon={<MessageSquare className="w-5 h-5" />}
        tooltip="Toggle chat"
        hotkey="C"
        pressed={isChatOpen}
        onClick={onToggleChat}
      />
      
      <div className="w-px h-8 bg-gray-300 mx-2" />
      
      <IconButton
        icon={<Settings className="w-5 h-5" />}
        tooltip="Settings"
        onClick={onOpenSettings}
      />
      
      <IconButton
        icon={<PhoneOff className="w-5 h-5" />}
        tooltip="Leave call"
        hotkey="Esc"
        onClick={onLeave}
        variant="destructive"
      />
    </div>
  );
}
