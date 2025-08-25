import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input } from "@twilio-video-app/ui";
import { Video, VideoOff, Mic, MicOff, Settings } from "lucide-react";
import toast from "react-hot-toast";
import { DeviceSelector } from "../components/DeviceSelector";
import { fetchAccessToken } from "../lib/twilio";
import { createPreviewTracks, getStoredUserPreferences, storeUserPreferences, requestMediaPermissions } from "../lib/media";
import { validateDisplayName, validateRoomName, generateRoomId } from "../lib/format";
import { clearAllTwilioData } from "../lib/cleanup";
import { useRoomStore } from "../state/useRoomStore";

export function Lobby() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [previewTracks, setPreviewTracks] = useState<any[]>([]);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [hasPermissions, setHasPermissions] = useState(false);

  const setIdentity = useRoomStore(state => state.setIdentity);

  useEffect(() => {
    // Clear any existing session data on lobby load
    clearAllTwilioData();

    // Load stored preferences
    const { displayName: storedName, lastRoom } = getStoredUserPreferences();
    setDisplayName(storedName);
    setRoomName(lastRoom);

    // Request permissions and create preview
    initializePreview();
  }, []);

  const initializePreview = async () => {
    try {
      const hasPerms = await requestMediaPermissions();
      setHasPermissions(hasPerms);

      if (hasPerms) {
        const tracks = await createPreviewTracks();
        setPreviewTracks(tracks);
      }
    } catch (error) {
      console.error("Failed to initialize preview:", error);
      toast.error("Failed to access camera and microphone");
    }
  };

  const toggleVideo = () => {
    const videoTrack = previewTracks.find(track => track.kind === "video");
    if (videoTrack) {
      if (isVideoEnabled) {
        videoTrack.disable();
      } else {
        videoTrack.enable();
      }
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const toggleAudio = () => {
    const audioTrack = previewTracks.find(track => track.kind === "audio");
    if (audioTrack) {
      if (isAudioEnabled) {
        audioTrack.disable();
      } else {
        audioTrack.enable();
      }
      setIsAudioEnabled(!isAudioEnabled);
    }
  };

  const handleJoinRoom = async () => {
    const nameError = validateDisplayName(displayName);
    if (nameError) {
      toast.error(nameError);
      return;
    }

    const roomError = validateRoomName(roomName);
    if (roomError) {
      toast.error(roomError);
      return;
    }

    setIsJoining(true);

    try {
      // Clear any existing session data first
      sessionStorage.removeItem('twilioToken');
      sessionStorage.removeItem('twilioIdentity');
      sessionStorage.removeItem('twilioDisplayName');
      sessionStorage.removeItem('twilioRoom');

      // Reset the room store to clear any ghost participants
      const { reset } = useRoomStore.getState();
      reset();

      // Store preferences
      storeUserPreferences(displayName, roomName);
      setIdentity(displayName);

      // Create unique identity to avoid duplicates (more unique)
      const uniqueIdentity = `${displayName}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Stop preview tracks first
      previewTracks.forEach(track => {
        if (track && typeof track.stop === 'function') {
          track.stop();
        }
      });
      
      // Fetch access token
      const tokenData = await fetchAccessToken(uniqueIdentity, roomName);
      
      // Store token and identity in sessionStorage temporarily
      sessionStorage.setItem('twilioToken', tokenData.token);
      sessionStorage.setItem('twilioIdentity', uniqueIdentity);
      sessionStorage.setItem('twilioDisplayName', displayName);
      sessionStorage.setItem('twilioRoom', roomName);
      
      // Navigate to room without passing any objects
      navigate(`/room/${encodeURIComponent(roomName)}`);
    } catch (error) {
      console.error("Failed to join room:", error);
      toast.error(error instanceof Error ? error.message : "Failed to join room");
      setIsJoining(false);
    }
  };

  const generateRandomRoom = () => {
    setRoomName(generateRoomId());
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Twilio Video Call
          </h1>
          <p className="text-lg text-gray-600">
            Join or create a video call room
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="grid md:grid-cols-2 gap-0">
            {/* Preview Section */}
            <div className="bg-gray-900 p-6 flex flex-col">
              <h2 className="text-white text-lg font-semibold mb-4">
                Camera Preview
              </h2>
              
              <div className="flex-1 relative bg-gray-800 rounded-lg overflow-hidden mb-4">
                {hasPermissions && previewTracks.length > 0 ? (
                  <VideoPreview 
                    tracks={previewTracks} 
                    isVideoEnabled={isVideoEnabled}
                    displayName={displayName}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center text-gray-400">
                      <VideoOff className="w-12 h-12 mx-auto mb-2" />
                      <p>Camera preview unavailable</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Preview Controls */}
              <div className="flex justify-center gap-3">
                <Button
                  variant={isAudioEnabled ? "secondary" : "destructive"}
                  size="icon"
                  onClick={toggleAudio}
                  disabled={!hasPermissions}
                >
                  {isAudioEnabled ? (
                    <Mic className="w-5 h-5" />
                  ) : (
                    <MicOff className="w-5 h-5" />
                  )}
                </Button>
                
                <Button
                  variant={isVideoEnabled ? "secondary" : "destructive"}
                  size="icon"
                  onClick={toggleVideo}
                  disabled={!hasPermissions}
                >
                  {isVideoEnabled ? (
                    <Video className="w-5 h-5" />
                  ) : (
                    <VideoOff className="w-5 h-5" />
                  )}
                </Button>
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSettings(!showSettings)}
                >
                  <Settings className="w-5 h-5" />
                </Button>
              </div>

              {showSettings && (
                <div className="mt-4">
                  <DeviceSelector />
                </div>
              )}
            </div>

            {/* Join Form Section */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">
                Join a Room
              </h2>

              <div className="space-y-4">
                <div>
                  <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-2">
                    Display Name
                  </label>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Enter your name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={isJoining}
                  />
                </div>

                <div>
                  <label htmlFor="roomName" className="block text-sm font-medium text-gray-700 mb-2">
                    Room Name
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="roomName"
                      type="text"
                      placeholder="Enter room name"
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      disabled={isJoining}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={generateRandomRoom}
                      disabled={isJoining}
                    >
                      Random
                    </Button>
                  </div>
                </div>

                <Button
                  onClick={handleJoinRoom}
                  disabled={isJoining || !displayName.trim() || !roomName.trim()}
                  className="w-full"
                  size="lg"
                >
                  {isJoining ? "Joining..." : "Join Room"}
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-500 text-center">
                  By joining, you agree to allow access to your camera and microphone
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface VideoPreviewProps {
  tracks: any[];
  isVideoEnabled: boolean;
  displayName: string;
}

function VideoPreview({ tracks, isVideoEnabled, displayName }: VideoPreviewProps) {
  const videoTrack = tracks.find(track => track.kind === "video");

  useEffect(() => {
    if (videoTrack && isVideoEnabled) {
      const videoElement = document.getElementById("preview-video") as HTMLVideoElement;
      if (videoElement) {
        videoTrack.attach(videoElement);
        return () => {
          videoTrack.detach(videoElement);
        };
      }
    }
  }, [videoTrack, isVideoEnabled]);

  return (
    <div className="relative w-full h-full">
      {isVideoEnabled && videoTrack ? (
        <video
          id="preview-video"
          className="w-full h-full object-cover"
          autoPlay
          muted
          playsInline
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-xl font-semibold text-white">
                {displayName.charAt(0).toUpperCase() || "?"}
              </span>
            </div>
            <VideoOff className="w-6 h-6 text-gray-400 mx-auto" />
          </div>
        </div>
      )}
      
      {/* Name overlay */}
      <div className="absolute bottom-3 left-3">
        <span className="text-white text-sm font-medium bg-black/50 px-2 py-1 rounded">
          {displayName || "You"} (Preview)
        </span>
      </div>
    </div>
  );
}
