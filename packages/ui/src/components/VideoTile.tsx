import { useEffect, useRef } from "react";
import { clsx } from "clsx";
import { Mic, MicOff, Video, VideoOff, Hand } from "lucide-react";
import { Badge } from "./Badge";

export interface VideoTileProps {
  identity: string;
  videoTrack?: any;
  audioTrack?: any;
  isLocal?: boolean;
  isDominantSpeaker?: boolean;
  isHandRaised?: boolean;
  isMuted?: boolean;
  isVideoEnabled?: boolean;
  networkQuality?: number;
  className?: string;
}

export function VideoTile({
  identity,
  videoTrack,
  audioTrack,
  isLocal = false,
  isDominantSpeaker = false,
  isHandRaised = false,
  isMuted = false,
  isVideoEnabled = true,
  networkQuality = 5,
  className,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Attach video track
  useEffect(() => {
    console.log(`🎥 VideoTile ${identity}: videoTrack=${!!videoTrack}, isVideoEnabled=${isVideoEnabled}, isLocal=${isLocal}`);
    
    if (videoRef.current && videoTrack && isVideoEnabled) {
      console.log(`✅ Attaching video track for ${identity} (video enabled)`);
      videoTrack.attach(videoRef.current);
      return () => {
        console.log(`🔌 Detaching video track for ${identity} on cleanup`);
        videoTrack.detach(videoRef.current);
      };
    } else if (videoRef.current && videoTrack && !isVideoEnabled) {
      // Detach and clear video when disabled to prevent frozen frame
      console.log(`❌ Detaching video track for ${identity} (video disabled)`);
      videoTrack.detach(videoRef.current);
      videoRef.current.srcObject = null;
    } else if (!videoTrack) {
      console.log(`⚠️ No video track for ${identity}`);
    }
  }, [videoTrack, isVideoEnabled, identity, isLocal]);

  // Attach audio track
  useEffect(() => {
    if (audioRef.current && audioTrack && !isLocal) {
      console.log(`Attaching audio track for ${identity}`);
      audioTrack.attach(audioRef.current);
      audioRef.current.volume = 1.0;
      return () => {
        audioTrack.detach(audioRef.current);
      };
    }
  }, [audioTrack, isLocal, identity]);

  return (
    <div
      className={clsx(
        "relative bg-gray-900 rounded-lg overflow-hidden aspect-video",
        isDominantSpeaker && "dominant-speaker-ring",
        className
      )}
    >
      {/* Video element - only show when video is enabled */}
      {isVideoEnabled && (
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          autoPlay
          muted={isLocal}
          playsInline
        />
      )}

      {/* Audio element for remote participants */}
      {!isLocal && (
        <audio
          ref={audioRef}
          autoPlay
          playsInline
          style={{ display: 'none' }}
        />
      )}

      {/* Fallback when video is disabled */}
      {!isVideoEnabled && (
        <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-bold text-white">
                {identity.charAt(0).toUpperCase()}
              </span>
            </div>
            <p className="text-white text-lg font-medium mb-2">{identity}</p>
            <VideoOff className="w-8 h-8 text-gray-400 mx-auto" />
          </div>
        </div>
      )}

      {/* Top overlay - Hand raised */}
      {isHandRaised && (
        <div className="absolute top-2 left-2">
          <Badge variant="warning" className="flex items-center gap-1">
            <Hand className="w-3 h-3" />
            Hand raised
          </Badge>
        </div>
      )}

      {/* Bottom overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-white text-sm font-medium truncate">
              {identity} {isLocal && "(You)"}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            {/* Audio indicator */}
            {isMuted ? (
              <MicOff className="w-4 h-4 text-red-400" />
            ) : (
              <Mic className="w-4 h-4 text-green-400" />
            )}
            
            {/* Video indicator */}
            {!isVideoEnabled && (
              <VideoOff className="w-4 h-4 text-red-400" />
            )}
            
            {/* Network quality */}
            <div className="flex items-center">
              {Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className={clsx(
                    "w-1 h-2 mx-px rounded-sm",
                    i < networkQuality ? "bg-green-400" : "bg-gray-600"
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
