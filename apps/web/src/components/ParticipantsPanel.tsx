import { X, Mic, MicOff, Video, VideoOff, Hand, Signal } from "lucide-react";
import { IconButton, Badge } from "@twilio-video-app/ui";
import { useRoomStore } from "../state/useRoomStore";

interface ParticipantsPanelProps {
  onClose: () => void;
}

export function ParticipantsPanel({ onClose }: ParticipantsPanelProps) {
  const {
    room,
    participants,
    handRaisedSids,
    identity,
  } = useRoomStore();

  if (!room) return null;

  // Get all participants including local
  const allParticipants = [
    {
      sid: room.localParticipant.sid,
      identity: room.localParticipant.identity,
      isLocal: true,
      isMuted: !Array.from(room.localParticipant.audioTracks.values())[0]?.track?.isEnabled,
      isVideoEnabled: Array.from(room.localParticipant.videoTracks.values())[0]?.track?.isEnabled !== false,
      networkQuality: 5,
    },
    ...Array.from(participants.entries()).map(([sid, participant]) => ({
      sid,
      identity: participant.identity,
      isLocal: false,
      isMuted: participant.isMuted,
      isVideoEnabled: participant.isVideoEnabled,
      networkQuality: participant.networkQuality,
    })),
  ];

  const getNetworkQualityIcon = (quality: number) => {
    return (
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className={`w-1 h-2 mx-px rounded-sm ${
              i < quality ? "bg-green-400" : "bg-gray-600"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h2 className="text-lg font-semibold text-white">
          Participants ({allParticipants.length})
        </h2>
        <IconButton
          icon={<X className="w-5 h-5" />}
          onClick={onClose}
          variant="ghost"
        />
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-3">
          {allParticipants.map((participant) => (
            <div
              key={participant.sid}
              className="flex items-center justify-between p-3 bg-gray-700 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                {/* Avatar */}
                <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                  <span className="text-sm font-semibold text-white">
                    {participant.identity.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* Name and status */}
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-white font-medium">
                      {participant.isLocal 
                        ? identity || participant.identity.split('-')[0]
                        : participant.identity.split('-')[0]
                      }
                    </span>
                    {participant.isLocal && (
                      <Badge variant="secondary" className="text-xs">
                        You
                      </Badge>
                    )}
                    {handRaisedSids.has(participant.sid) && (
                      <Hand className="w-4 h-4 text-yellow-400" />
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2 mt-1">
                    {/* Audio status */}
                    {participant.isMuted ? (
                      <MicOff className="w-3 h-3 text-red-400" />
                    ) : (
                      <Mic className="w-3 h-3 text-green-400" />
                    )}
                    
                    {/* Video status */}
                    {participant.isVideoEnabled ? (
                      <Video className="w-3 h-3 text-green-400" />
                    ) : (
                      <VideoOff className="w-3 h-3 text-red-400" />
                    )}
                    
                    {/* Network quality */}
                    <div className="flex items-center space-x-1">
                      <Signal className="w-3 h-3 text-gray-400" />
                      {getNetworkQualityIcon(participant.networkQuality)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
