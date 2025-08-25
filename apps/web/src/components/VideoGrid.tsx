import { VideoTile } from "@twilio-video-app/ui";
import { useRoomStore } from "../state/useRoomStore";
import { clsx } from "clsx";

export function VideoGrid() {
  const {
    room,
    participants,
    dominantSpeakerSid,
    handRaisedSids,
    identity,
  } = useRoomStore();

  if (!room) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center text-gray-400">
          <p>No active room</p>
        </div>
      </div>
    );
  }

  // Get all participants including local
  const allParticipants = [
    {
      sid: room.localParticipant.sid,
      identity: room.localParticipant.identity,
      isLocal: true,
      tracks: room.localParticipant.tracks,
      networkQuality: 5,
      isMuted: false,
      isVideoEnabled: true,
    },
    ...Array.from(participants.entries()).map(([sid, participant]) => {
      console.log(`🧑‍🤝‍🧑 Remote participant ${participant.identity}: isVideoEnabled=${participant.isVideoEnabled}, isMuted=${participant.isMuted}`);
      return {
        sid,
        identity: participant.identity,
        isLocal: false,
        tracks: participant.tracks,
        networkQuality: participant.networkQuality || 5,
        isMuted: participant.isMuted,
        isVideoEnabled: participant.isVideoEnabled,
      };
    }),
  ];

  const participantCount = allParticipants.length;
  const gridClass = `video-grid video-grid-${Math.min(participantCount, 12)}`;

  return (
    <div className={clsx("w-full h-full", gridClass)}>
      {allParticipants.map((participant) => {
        let videoTrack = null;
        let audioTrack = null;

        if (participant.isLocal) {
          // For local participant, get tracks from publications
          const videoPublication = Array.from(participant.tracks.values())
            .find((pub: any) => pub.track && pub.track.kind === "video");
          const audioPublication = Array.from(participant.tracks.values())
            .find((pub: any) => pub.track && pub.track.kind === "audio");
          
          videoTrack = videoPublication?.track;
          audioTrack = audioPublication?.track;
          
          console.log("Local participant tracks:", {
            video: videoTrack ? `${videoTrack.kind} - enabled: ${videoTrack.isEnabled}` : 'none',
            audio: audioTrack ? `${audioTrack.kind} - enabled: ${audioTrack.isEnabled}` : 'none'
          });
        } else {
          // For remote participants, get fresh track objects from the room
          const roomParticipant = room.participants.get(participant.sid);
          if (roomParticipant) {
            // Get video track
            const videoPublication = Array.from(roomParticipant.videoTracks.values())[0];
            if (videoPublication && videoPublication.track) {
              videoTrack = videoPublication.track;
              console.log(`Remote participant ${participant.identity} video track:`, {
                enabled: videoTrack.isEnabled,
                sid: videoTrack.sid,
                kind: videoTrack.kind
              });
            }
            
            // Get audio track
            const audioPublication = Array.from(roomParticipant.audioTracks.values())[0];
            if (audioPublication && audioPublication.track) {
              audioTrack = audioPublication.track;
              console.log(`Remote participant ${participant.identity} audio track:`, {
                enabled: audioTrack.isEnabled,
                sid: audioTrack.sid,
                kind: audioTrack.kind
              });
            }
          }
        }

        // Extract clean display name (remove timestamp and random string)
        const displayName = participant.isLocal 
          ? identity || participant.identity.split('-')[0]
          : participant.identity.split('-')[0];

        return (
          <VideoTile
            key={participant.sid}
            identity={displayName}
            videoTrack={videoTrack}
            audioTrack={audioTrack}
            isLocal={participant.isLocal}
            isDominantSpeaker={dominantSpeakerSid === participant.sid}
            isHandRaised={handRaisedSids.has(participant.sid)}
            isMuted={participant.isLocal 
              ? !audioTrack?.isEnabled 
              : participant.isMuted
            }
            isVideoEnabled={participant.isLocal 
              ? videoTrack?.isEnabled !== false
              : participant.isVideoEnabled
            }
            networkQuality={participant.networkQuality}
          />
        );
      })}
    </div>
  );
}
