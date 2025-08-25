import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useHotkeys } from "@twilio-video-app/ui";
import toast from "react-hot-toast";
import { RoomHeader } from "../components/RoomHeader";
import { VideoGrid } from "../components/VideoGrid";
import { RoomControlBar } from "../components/RoomControlBar";
import { ParticipantsPanel } from "../components/ParticipantsPanel";
import { ChatPanel } from "../components/ChatPanel";
import { SettingsDialog } from "../components/SettingsDialog";
import { LeaveConfirmDialog } from "../components/LeaveConfirmDialog";
import { useRoomStore } from "../state/useRoomStore";
import { connectToRoom, setupRoomEventListeners, disconnectFromRoom, sendHandRaiseSignal } from "../lib/twilio";
import { startScreenShare, stopScreenShare } from "../lib/media";

export function Room() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  
  const [showParticipants, setShowParticipants] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [dataTrack, setDataTrack] = useState<any>(null);
  const [cleanupRoom, setCleanupRoom] = useState<(() => void) | null>(null);

  const {
    room,
    isConnected,
    isConnecting,
    connectionError,

    isMuted,
    isVideoEnabled,
    isScreenSharing,
    chatOpen,
    handRaisedSids,
    setConnecting,
    setIdentity,
    setMuted,
    setVideoEnabled,
    setScreenSharing,
    setScreenShareTrack,
    setChatOpen,
    toggleHandRaise,
    reset,
  } = useRoomStore();

  // Cleanup on page unload to prevent duplicate connections
  useEffect(() => {
    const handleBeforeUnload = (_event: BeforeUnloadEvent) => {
      if (room) {
        // Clean up room connection
        if (cleanupRoom) {
          cleanupRoom();
        }
        disconnectFromRoom(room);
      }
      // Clear session storage to prevent duplicate identity issues
      sessionStorage.removeItem('twilioToken');
      sessionStorage.removeItem('twilioIdentity');
      sessionStorage.removeItem('twilioDisplayName');
      sessionStorage.removeItem('twilioRoom');
    };

    const handleUnload = () => {
      if (room) {
        if (cleanupRoom) {
          cleanupRoom();
        }
        disconnectFromRoom(room);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('unload', handleUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('unload', handleUnload);
    };
  }, [room, cleanupRoom]);

  // Initialize room connection
  useEffect(() => {
    // Prevent multiple connection attempts
    if (isConnecting || isConnected) {
      return;
    }

    const token = sessionStorage.getItem('twilioToken');
    const storedIdentity = sessionStorage.getItem('twilioIdentity');
    const storedDisplayName = sessionStorage.getItem('twilioDisplayName');
    const storedRoom = sessionStorage.getItem('twilioRoom');

    if (!token || !storedIdentity) {
      toast.error("No access token found. Please join from the lobby.");
      navigate("/");
      return;
    }

    if (!roomId) {
      toast.error("Invalid room ID");
      navigate("/");
      return;
    }

    // Verify room matches
    if (storedRoom !== decodeURIComponent(roomId)) {
      toast.error("Room mismatch. Please join from the lobby.");
      navigate("/");
      return;
    }

    const initializeRoom = async () => {
      setConnecting(true);
      
      try {
        console.log(`Connecting to room with identity: ${storedIdentity}`);
        
        // Check media permissions first
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
          console.log("Media permissions granted");
        } catch (mediaError) {
          console.warn("Media permission issue:", mediaError);
          toast.error("Please allow camera and microphone access to join the room");
        }

        // Initialize audio context for better audio support
        try {
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
          if (audioContext.state === 'suspended') {
            await audioContext.resume();
          }
          console.log("Audio context initialized");
        } catch (audioError) {
          console.warn("Audio context initialization failed:", audioError);
        }
        
        const { room, localTracks, dataTrack } = await connectToRoom({
          token,
          options: {
            name: storedIdentity, // Use the unique identity
          },
        });

        console.log("Connected with local tracks:", localTracks.length);
        setDataTrack(dataTrack);
        
        // Setup event listeners
        const cleanup = setupRoomEventListeners(room, dataTrack);
        setCleanupRoom(() => cleanup);

        toast.success(`Joined room: ${roomId}`);
        
        // Set the display name for UI purposes
        if (storedDisplayName) {
          setIdentity(storedDisplayName);
        }
        
        // Clear session storage after successful connection
        sessionStorage.removeItem('twilioToken');
        sessionStorage.removeItem('twilioIdentity');
        sessionStorage.removeItem('twilioDisplayName');
        sessionStorage.removeItem('twilioRoom');
      } catch (error) {
        console.error("Failed to connect to room:", error);
        setConnecting(false);
        
        // Clear session storage on error
        sessionStorage.removeItem('twilioToken');
        sessionStorage.removeItem('twilioIdentity');
        sessionStorage.removeItem('twilioDisplayName');
        sessionStorage.removeItem('twilioRoom');
        
        toast.error(error instanceof Error ? error.message : "Failed to join room");
        navigate("/");
      }
    };

    // Add a small delay to prevent rapid connection attempts
    const timeoutId = setTimeout(initializeRoom, 100);

    // Cleanup on unmount
    return () => {
      clearTimeout(timeoutId);
      if (cleanupRoom) {
        cleanupRoom();
      }
      if (room) {
        disconnectFromRoom(room);
      }
    };
  }, [roomId, navigate, setConnecting, isConnecting, isConnected, room, cleanupRoom]);

  // Handle connection errors
  useEffect(() => {
    if (connectionError) {
      toast.error(`Connection error: ${connectionError}`);
    }
  }, [connectionError]);

  // Enable audio playback on user interaction
  const enableAudioPlayback = useCallback(() => {
    // Find all audio elements and try to play them
    const audioElements = document.querySelectorAll('audio');
    audioElements.forEach(audio => {
      if (audio.paused) {
        audio.play().catch(e => console.log('Audio play failed:', e));
      }
    });
  }, []);

  // Mute/unmute audio
  const handleToggleMute = useCallback(async () => {
    if (!room?.localParticipant) return;

    const audioPublication = Array.from(room.localParticipant.audioTracks.values())[0];
    if (audioPublication && audioPublication.track) {
      if (isMuted) {
        audioPublication.track.enable();
        setMuted(false);
        console.log("Audio enabled");
      } else {
        audioPublication.track.disable();
        setMuted(true);
        console.log("Audio disabled");
      }
    }
  }, [room, isMuted, setMuted]);

  // Toggle video
  const handleToggleVideo = useCallback(async () => {
    if (!room?.localParticipant) return;

    const videoPublication = Array.from(room.localParticipant.videoTracks.values())[0];
    if (videoPublication && videoPublication.track) {
      if (isVideoEnabled) {
        videoPublication.track.disable();
        setVideoEnabled(false);
        console.log("Video disabled");
      } else {
        videoPublication.track.enable();
        setVideoEnabled(true);
        console.log("Video enabled");
      }
    }
  }, [room, isVideoEnabled, setVideoEnabled]);

  // Toggle screen share
  const handleToggleScreenShare = useCallback(async () => {
    if (!room?.localParticipant) return;

    if (isScreenSharing) {
      // Stop screen sharing
      const screenTrack = Array.from(room.localParticipant.videoTracks.values())
        .find(pub => pub.trackName === "screen");
      
      if (screenTrack) {
        room.localParticipant.unpublishTrack(screenTrack.track!);
        stopScreenShare(screenTrack.track!);
      }
      
      setScreenSharing(false);
      setScreenShareTrack(null);
      toast("Screen sharing stopped");
    } else {
      // Start screen sharing
      try {
        const screenTrack = await startScreenShare();
        if (screenTrack) {
          await room.localParticipant.publishTrack(screenTrack);
          
          setScreenSharing(true);
          setScreenShareTrack(screenTrack);
          toast.success("Screen sharing started");
        }
      } catch (error) {
        console.error("Failed to start screen share:", error);
        toast.error("Failed to start screen sharing");
      }
    }
  }, [room, isScreenSharing, setScreenSharing, setScreenShareTrack]);

  // Toggle hand raise
  const handleToggleHandRaise = useCallback(() => {
    if (!room?.localParticipant || !dataTrack) return;

    const isRaised = handRaisedSids.has(room.localParticipant.sid);
    toggleHandRaise(room.localParticipant.sid);
    sendHandRaiseSignal(dataTrack, !isRaised);
    
    toast(isRaised ? "Hand lowered" : "Hand raised");
  }, [room, dataTrack, handRaisedSids, toggleHandRaise]);

  // Toggle chat
  const handleToggleChat = useCallback(() => {
    setChatOpen(!chatOpen);
  }, [chatOpen, setChatOpen]);

  // Leave room
  const handleLeave = useCallback(() => {
    setShowLeaveConfirm(true);
  }, []);

  const confirmLeave = useCallback(() => {
    console.log("Leaving room...");
    
    // Clean up room connection
    if (cleanupRoom) {
      cleanupRoom();
      setCleanupRoom(null);
    }
    
    if (room) {
      disconnectFromRoom(room);
    }
    
    // Clear any remaining session data
    sessionStorage.removeItem('twilioToken');
    sessionStorage.removeItem('twilioIdentity');
    sessionStorage.removeItem('twilioDisplayName');
    sessionStorage.removeItem('twilioRoom');
    
    // Reset state
    reset();
    
    // Navigate back to lobby
    navigate("/");
  }, [room, cleanupRoom, reset, navigate]);

  // Keyboard shortcuts
  useHotkeys([
    { key: "m", callback: handleToggleMute },
    { key: "v", callback: handleToggleVideo },
    { key: "s", callback: handleToggleScreenShare },
    { key: "c", callback: handleToggleChat },
    { key: "escape", callback: handleLeave },
  ]);

  if (!isConnected && !isConnecting) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <h2 className="text-2xl font-bold mb-2">Connection Lost</h2>
          <p className="text-gray-400 mb-4">
            {connectionError || "Disconnected from the room"}
          </p>
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Return to Lobby
          </button>
        </div>
      </div>
    );
  }



  if (isConnecting) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-2">Joining Room</h2>
          <p className="text-gray-400">Connecting to {roomId}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-900 flex flex-col overflow-hidden" onClick={enableAudioPlayback}>
      {/* Header */}
      <RoomHeader
        roomName={roomId || "Unknown Room"}
        participantCount={room?.participants.size || 0}
        onToggleParticipants={() => setShowParticipants(!showParticipants)}
        onOpenSettings={() => setShowSettings(true)}
        onLeave={handleLeave}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Participants Panel */}
        {showParticipants && (
          <div className="w-80 bg-gray-800 border-r border-gray-700">
            <ParticipantsPanel onClose={() => setShowParticipants(false)} />
          </div>
        )}

        {/* Video Grid */}
        <div className="flex-1 p-4">
          <VideoGrid />
        </div>

        {/* Chat Panel */}
        {chatOpen && (
          <div className="w-80 bg-gray-800 border-l border-gray-700">
            <ChatPanel 
              dataTrack={dataTrack}
              onClose={() => setChatOpen(false)} 
            />
          </div>
        )}
      </div>

      {/* Control Bar */}
      <div className="p-4">
        <RoomControlBar
          isMuted={isMuted}
          isVideoEnabled={isVideoEnabled}
          isScreenSharing={isScreenSharing}
          isHandRaised={room?.localParticipant ? handRaisedSids.has(room.localParticipant.sid) : false}
          isChatOpen={chatOpen}
          onToggleMute={handleToggleMute}
          onToggleVideo={handleToggleVideo}
          onToggleScreenShare={handleToggleScreenShare}
          onToggleHandRaise={handleToggleHandRaise}
          onToggleChat={handleToggleChat}
          onOpenSettings={() => setShowSettings(true)}
          onLeave={handleLeave}
        />
      </div>

      {/* Dialogs */}
      <SettingsDialog
        open={showSettings}
        onClose={() => setShowSettings(false)}
      />

      <LeaveConfirmDialog
        open={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onConfirm={confirmLeave}
      />
    </div>
  );
}
