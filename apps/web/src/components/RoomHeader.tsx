import { useState, useEffect } from "react";
import { Button, IconButton } from "@twilio-video-app/ui";
import { Users, Settings, PhoneOff, Wifi, WifiOff } from "lucide-react";
import { Timer } from "./Timer";
import { useRoomStore } from "../state/useRoomStore";

interface RoomHeaderProps {
  roomName: string;
  participantCount: number;
  onToggleParticipants: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
}

export function RoomHeader({
  roomName,
  participantCount,
  onToggleParticipants,
  onOpenSettings,
  onLeave,
}: RoomHeaderProps) {
  const [startTime] = useState(Date.now());
  const { isConnected, networkQuality } = useRoomStore();

  const getConnectionIcon = () => {
    if (!isConnected) {
      return <WifiOff className="w-4 h-4 text-red-400" />;
    }
    
    return <Wifi className={`w-4 h-4 ${
      networkQuality >= 4 ? "text-green-400" :
      networkQuality >= 2 ? "text-yellow-400" : "text-red-400"
    }`} />;
  };

  const getConnectionText = () => {
    if (!isConnected) return "Disconnected";
    
    switch (networkQuality) {
      case 5: return "Excellent";
      case 4: return "Good";
      case 3: return "Fair";
      case 2: return "Poor";
      case 1: return "Very Poor";
      default: return "Unknown";
    }
  };

  return (
    <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-white truncate">
            {roomName}
          </h1>
          
          <div className="flex items-center space-x-2 text-sm text-gray-300">
            <Timer startTime={startTime} />
            
            <div className="w-px h-4 bg-gray-600" />
            
            <div className="flex items-center space-x-1">
              {getConnectionIcon()}
              <span>{getConnectionText()}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleParticipants}
            className="text-gray-300 hover:text-white"
          >
            <Users className="w-4 h-4 mr-2" />
            {participantCount + 1} {/* +1 for local participant */}
          </Button>

          <IconButton
            icon={<Settings className="w-5 h-5" />}
            tooltip="Settings"
            onClick={onOpenSettings}
            variant="ghost"
          />

          <Button
            variant="destructive"
            size="sm"
            onClick={onLeave}
          >
            <PhoneOff className="w-4 h-4 mr-2" />
            Leave
          </Button>
        </div>
      </div>
    </header>
  );
}
