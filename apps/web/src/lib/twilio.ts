import { connect, Room, LocalTrack, LocalDataTrack, ConnectOptions, createLocalAudioTrack, createLocalVideoTrack } from "twilio-video";
import toast from "react-hot-toast";
import { useRoomStore } from "../state/useRoomStore";

export interface TokenResponse {
  token: string;
  identity: string;
  room: string;
  expiresAt: string;
}

export interface ConnectToRoomOptions {
  token: string;
  options?: ConnectOptions;
}

export interface ConnectToRoomResult {
  room: Room;
  localTracks: LocalTrack[];
  dataTrack: LocalDataTrack;
}

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export async function fetchAccessToken(identity: string, roomName: string): Promise<TokenResponse> {
  const response = await fetch(`${API_BASE}/api/video/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      identity,
      room: roomName,
      ttlMinutes: 120,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch access token");
  }

  return response.json();
}

export async function connectToRoom({ token, options = {} }: ConnectToRoomOptions): Promise<ConnectToRoomResult> {
  try {
    // Create local audio and video tracks first
    console.log("Creating local media tracks...");
    
    const audioTrack = await createLocalAudioTrack({
      echoCancellation: true,
      noiseSuppression: true,
    });
    
    const videoTrack = await createLocalVideoTrack({
      width: 640,
      height: 480,
      frameRate: 24,
    });

    // Create data track for chat
    const dataTrack = new LocalDataTrack({
      name: "chat",
    });

    console.log("Created tracks:", {
      audio: audioTrack ? 'success' : 'failed',
      video: videoTrack ? 'success' : 'failed',
      data: dataTrack ? 'success' : 'failed'
    });

    const defaultOptions: ConnectOptions = {
      tracks: [audioTrack, videoTrack, dataTrack],
      networkQuality: {
        local: 1,
        remote: 1,
      },
      dominantSpeaker: true,
      maxAudioBitrate: 16000,
      maxVideoBitrate: 2400000,
      preferredVideoCodecs: ["VP8", "H264"],
      logLevel: 'warn',
      ...options,
    };

    console.log("Attempting to connect to Twilio Video room...");
    
    // Add connection timeout and retry logic
    const connectionPromise = connect(token, defaultOptions);
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Connection timeout after 30 seconds')), 30000);
    });
    
    const room = await Promise.race([connectionPromise, timeoutPromise]) as Room;
    console.log("Successfully connected to room:", room.name);
    
    const localTracks = [audioTrack, videoTrack, dataTrack].filter(track => track !== null) as LocalTrack[];

    return { room, localTracks, dataTrack };
  } catch (error) {
    console.error("Failed to connect to room:", error);
    
    // Provide more specific error messages
    if (error instanceof Error) {
      if (error.message.includes('duplicate identity')) {
        throw new Error('Another participant with the same name is already in the room. Please try again.');
      } else if (error.message.includes('token')) {
        throw new Error('Invalid access token. Please try joining again.');
      } else if (error.message.includes('Signaling connection error') || error.message.includes('WebSocket')) {
        throw new Error('Unable to connect to Twilio servers. Please check your internet connection and try again.');
      } else if (error.message.includes('timeout')) {
        throw new Error('Connection timed out. Please check your internet connection and try again.');
      } else if (error.message.includes('room')) {
        throw new Error('Unable to join the room. Please check your connection and try again.');
      } else if (error.message.includes('media') || error.message.includes('getUserMedia')) {
        throw new Error('Unable to access camera or microphone. Please check your permissions and try again.');
      }
    }
    
    throw error;
  }
}

export function setupRoomEventListeners(room: Room, _dataTrack: LocalDataTrack) {
  const store = useRoomStore.getState();

  // Set initial state
  store.setRoom(room);
  store.setLocalParticipant(room.localParticipant);
  store.setConnected(true);
  store.setConnecting(false);
  store.setConnectionError(null);

  // Set local tracks and initial states
  const localTracks = Array.from(room.localParticipant.tracks.values())
    .map(publication => publication.track)
    .filter(track => track !== null);
  store.setLocalTracks(localTracks);

  // Set initial local track states
  const audioPublication = Array.from(room.localParticipant.audioTracks.values())[0];
  const videoPublication = Array.from(room.localParticipant.videoTracks.values())[0];
  
  store.setMuted(!audioPublication?.track?.isEnabled);
  store.setVideoEnabled(videoPublication?.track?.isEnabled !== false);

  // Add existing participants
  room.participants.forEach((participant) => {
    console.log(`Adding existing participant: ${participant.identity}`);
    store.addParticipant(participant);
    attachParticipantTracks(participant);
  });

  // Participant connected
  room.on("participantConnected", (participant) => {
    console.log(`👋 Participant connected: ${participant.identity} (SID: ${participant.sid})`);
    console.log(`📊 Participant tracks on connect:`, {
      totalTracks: participant.tracks.size,
      audioTracks: Array.from(participant.audioTracks.values()).length,
      videoTracks: Array.from(participant.videoTracks.values()).length,
      dataTracks: Array.from(participant.dataTracks.values()).length
    });
    
    // Log each track
    participant.tracks.forEach((publication, trackSid) => {
      console.log(`🎵 Track on connect:`, {
        sid: trackSid,
        kind: publication.kind,
        trackName: publication.trackName,
        isSubscribed: publication.isSubscribed,
        track: publication.track ? 'exists' : 'null'
      });
    });
    
    store.addParticipant(participant);
    attachParticipantTracks(participant);
    
    // Extract display name from identity (remove timestamp and random string)
    const displayName = participant.identity.split('-')[0];
    toast.success(`${displayName} joined the call`);
  });

  // Participant disconnected
  room.on("participantDisconnected", (participant) => {
    console.log(`Participant disconnected: ${participant.identity} (SID: ${participant.sid})`);
    
    // Remove participant from store
    store.removeParticipant(participant.sid);
    
    // Clean up any remaining tracks for this participant
    // Tracks will be detached automatically when components unmount
    
    // Extract display name from identity (remove timestamp and random string)
    const displayName = participant.identity.split('-')[0];
    toast(`${displayName} left the call`);
  });

  // Track subscribed
  room.on("trackSubscribed", (track, _publication, participant) => {
    console.log(`🔔 Track subscribed: ${track.kind} from ${participant.identity} (SID: ${participant.sid})`);
    console.log(`📊 Track details:`, {
      kind: track.kind,
      enabled: track.isEnabled,
      sid: track.sid,
      name: track.name
    });
    
    attachTrack(track, participant.sid);
    
    // Update participant state
    if (track.kind === "audio") {
      console.log(`🔊 Audio track subscribed for ${participant.identity}, enabled: ${track.isEnabled}`);
      store.updateParticipant(participant.sid, { isMuted: !track.isEnabled });
    } else if (track.kind === "video") {
      console.log(`📹 Video track subscribed for ${participant.identity}, enabled: ${track.isEnabled}`);
      store.updateParticipant(participant.sid, { isVideoEnabled: track.isEnabled });
      
      // Set up direct track listeners
      track.on('enabled', () => {
        console.log(`🟢 Direct video track enabled for ${participant.identity}`);
        store.updateParticipant(participant.sid, { isVideoEnabled: true });
      });
      
      track.on('disabled', () => {
        console.log(`🔴 Direct video track disabled for ${participant.identity}`);
        store.updateParticipant(participant.sid, { isVideoEnabled: false });
      });
    }
  });

  // Track unsubscribed
  room.on("trackUnsubscribed", (track, _publication, participant) => {
    console.log(`Track unsubscribed: ${track.kind} from ${participant.identity}`);
    // Track will be detached automatically when component unmounts
  });

  // Track enabled/disabled - these events are handled at the participant level
  // They will be set up when participants connect

  // Dominant speaker changed
  room.on("dominantSpeakerChanged", (participant) => {
    store.setDominantSpeaker(participant ? participant.sid : null);
  });

  // Network quality changed
  room.localParticipant.on("networkQualityLevelChanged", (networkQuality) => {
    store.setNetworkQuality(networkQuality);
  });

  room.on("participantReconnected", (participant) => {
    console.log(`Participant reconnected: ${participant.identity}`);
    toast.success(`${participant.identity} reconnected`);
  });

  room.on("participantReconnecting", (participant) => {
    console.log(`Participant reconnecting: ${participant.identity}`);
    toast(`${participant.identity} is reconnecting...`);
  });

  // Room disconnected
  room.on("disconnected", (_room, error) => {
    console.log("Disconnected from room:", error);
    store.setConnected(false);
    store.setRoom(null);
    
    if (error) {
      store.setConnectionError(error.message);
      toast.error(`Disconnected: ${error.message}`);
    } else {
      toast("Left the call");
    }
  });

  // Connection state changes
  room.on("reconnecting", (error) => {
    console.log("Reconnecting to room:", error);
    store.setConnecting(true);
    store.setConnectionError("Reconnecting...");
    toast("Reconnecting to the call...");
  });

  room.on("reconnected", () => {
    console.log("Reconnected to room");
    store.setConnecting(false);
    store.setConnectionError(null);
    toast.success("Reconnected to the call");
  });

  // Handle connection failures - this event doesn't exist on Room
  // Connection failures are handled in the connectToRoom function

  // Data track messages (chat)
  room.participants.forEach((participant) => {
    participant.dataTracks.forEach((publication) => {
      if (publication.track) {
        setupDataTrackListeners(publication.track, participant.identity);
      }
    });

    participant.on("trackSubscribed", (track) => {
      if (track.kind === "data") {
        setupDataTrackListeners(track as any, participant.identity);
      }
    });
  });

  // Periodic state synchronization to ensure UI stays in sync
  const syncInterval = setInterval(() => {
    room.participants.forEach((participant) => {
      const store = useRoomStore.getState();
      const storedParticipant = store.participants.get(participant.sid);
      
      if (storedParticipant) {
        let needsUpdate = false;
        const updates: any = {};
        
        // Check video track state from actual room participant
        const videoPublication = Array.from(participant.videoTracks.values())[0];
        if (videoPublication && videoPublication.track) {
          const actualVideoEnabled = videoPublication.track.isEnabled;
          if (storedParticipant.isVideoEnabled !== actualVideoEnabled) {
            console.log(`🔄 Sync: ${participant.identity} video state mismatch. Store: ${storedParticipant.isVideoEnabled}, Actual: ${actualVideoEnabled}`);
            updates.isVideoEnabled = actualVideoEnabled;
            needsUpdate = true;
          }
        }
        
        // Check audio track state from actual room participant
        const audioPublication = Array.from(participant.audioTracks.values())[0];
        if (audioPublication && audioPublication.track) {
          const actualMuted = !audioPublication.track.isEnabled;
          if (storedParticipant.isMuted !== actualMuted) {
            console.log(`🔄 Sync: ${participant.identity} audio state mismatch. Store: ${storedParticipant.isMuted}, Actual: ${actualMuted}`);
            updates.isMuted = actualMuted;
            needsUpdate = true;
          }
        }
        
        if (needsUpdate) {
          store.updateParticipant(participant.sid, updates);
        }
      }
    });
  }, 1000); // Check every second

  return () => {
    // Cleanup function
    clearInterval(syncInterval);
    room.removeAllListeners();
    room.localParticipant.removeAllListeners();
    room.participants.forEach((participant) => {
      participant.removeAllListeners();
    });
  };
}

function attachParticipantTracks(participant: any) {
  console.log(`🔗 Attaching tracks for participant: ${participant.identity}`);
  console.log(`📊 Available tracks:`, {
    totalTracks: participant.tracks.size,
    tracksList: Array.from(participant.tracks.entries()).map(([sid, pub]) => ({
      sid,
      kind: pub.kind,
      isSubscribed: pub.isSubscribed,
      hasTrack: !!pub.track
    }))
  });
  
  const store = useRoomStore.getState();
  let hasVideo = false;
  let hasAudio = false;
  let isVideoEnabled = false;
  let isMuted = true;
  
  participant.tracks.forEach((publication: any) => {
    console.log(`📋 Processing publication:`, {
      kind: publication.kind,
      isSubscribed: publication.isSubscribed,
      hasTrack: !!publication.track,
      trackEnabled: publication.track ? publication.track.isEnabled : 'N/A'
    });
    
    if (publication.track) {
      console.log(`✅ Attaching ${publication.track.kind} track for ${participant.identity}, enabled: ${publication.track.isEnabled}`);
      attachTrack(publication.track, participant.sid);
      
      // Check initial track states
      if (publication.track.kind === "video") {
        hasVideo = true;
        isVideoEnabled = publication.track.isEnabled;
        console.log(`📹 Found video track: enabled=${isVideoEnabled}`);
      } else if (publication.track.kind === "audio") {
        hasAudio = true;
        isMuted = !publication.track.isEnabled;
        console.log(`🔊 Found audio track: muted=${isMuted}`);
      }
    } else {
      console.log(`⚠️ No track object for ${publication.kind} publication`);
      
      // Even if no track object, store the publication metadata
      const tracks = new Map(participant.tracks as Map<string, any>);
      tracks.set(publication.sid, {
        sid: publication.sid,
        kind: publication.kind,
        isEnabled: false,
        name: publication.trackName
      });
      store.updateParticipant(participant.sid, { tracks });
    }
  });
  
  // Update participant state with initial track states
  const finalState = {
    isVideoEnabled: hasVideo ? isVideoEnabled : false,
    isMuted: hasAudio ? isMuted : true
  };
  
  store.updateParticipant(participant.sid, finalState);
  
  console.log(`🎯 Final initial state for ${participant.identity}:`, finalState);

  participant.on("trackSubscribed", (track: any) => {
    console.log(`Track subscribed: ${track.kind} from ${participant.identity}`);
    attachTrack(track, participant.sid);
  });

  participant.on("trackUnsubscribed", (track: any) => {
    console.log(`Track unsubscribed: ${track.kind} from ${participant.identity}`);
    // Track will be detached automatically when component unmounts
    
    // Remove track from participant's tracks in store
    const store = useRoomStore.getState();
    const participantInfo = store.participants.get(participant.sid);
    if (participantInfo) {
      const tracks = new Map(participantInfo.tracks);
      tracks.delete(track.sid);
      store.updateParticipant(participant.sid, { tracks });
    }
  });

  // Set up track enabled/disabled listeners for this participant
  participant.on("trackEnabled", (publication: any) => {
    const track = publication.track;
    if (track) {
      console.log(`🟢 Track enabled: ${track.kind} from ${participant.identity} (SID: ${participant.sid})`);
      const store = useRoomStore.getState();
      if (track.kind === "audio") {
        store.updateParticipant(participant.sid, { isMuted: false });
        console.log(`🔊 Updated ${participant.identity} audio: unmuted`);
      } else if (track.kind === "video") {
        store.updateParticipant(participant.sid, { isVideoEnabled: true });
        console.log(`📹 Updated ${participant.identity} video enabled: true`);
      }
    }
  });

  participant.on("trackDisabled", (publication: any) => {
    const track = publication.track;
    if (track) {
      console.log(`🔴 Track disabled: ${track.kind} from ${participant.identity} (SID: ${participant.sid})`);
      const store = useRoomStore.getState();
      if (track.kind === "audio") {
        store.updateParticipant(participant.sid, { isMuted: true });
        console.log(`🔇 Updated ${participant.identity} audio: muted`);
      } else if (track.kind === "video") {
        store.updateParticipant(participant.sid, { isVideoEnabled: false });
        console.log(`📹❌ Updated ${participant.identity} video enabled: false`);
        
        // Force a state check
        const updatedParticipant = store.participants.get(participant.sid);
        console.log(`📊 Participant state after update:`, updatedParticipant);
      }
    }
  });
}

function attachTrack(track: any, participantSid: string) {
  const store = useRoomStore.getState();
  const participant = store.participants.get(participantSid);
  
  if (participant) {
    // Store track SID and metadata, not the track object itself
    const tracks = new Map(participant.tracks);
    tracks.set(track.sid, {
      sid: track.sid,
      kind: track.kind,
      isEnabled: track.isEnabled,
      name: track.name
    });
    store.updateParticipant(participantSid, { tracks });
    
    // Set up direct listeners on the track for real-time state updates
    if (track.kind === 'video') {
      console.log(`🎥 Setting up video track listeners for participant ${participantSid}`);
      
      // Listen for enabled/disabled events directly on the track
      track.on('enabled', () => {
        console.log(`🟢 Video track enabled event fired for participant ${participantSid}`);
        store.updateParticipant(participantSid, { isVideoEnabled: true });
        
        // Update the track metadata in our store
        const updatedTracks = new Map(store.participants.get(participantSid)?.tracks);
        if (updatedTracks.has(track.sid)) {
          const trackMetadata = updatedTracks.get(track.sid);
          updatedTracks.set(track.sid, { ...trackMetadata, isEnabled: true });
          store.updateParticipant(participantSid, { tracks: updatedTracks });
        }
      });
      
      track.on('disabled', () => {
        console.log(`🔴 Video track disabled event fired for participant ${participantSid}`);
        store.updateParticipant(participantSid, { isVideoEnabled: false });
        
        // Update the track metadata in our store
        const updatedTracks = new Map(store.participants.get(participantSid)?.tracks);
        if (updatedTracks.has(track.sid)) {
          const trackMetadata = updatedTracks.get(track.sid);
          updatedTracks.set(track.sid, { ...trackMetadata, isEnabled: false });
          store.updateParticipant(participantSid, { tracks: updatedTracks });
        }
      });
    }
  }
}



function setupDataTrackListeners(dataTrack: any, senderIdentity: string) {
  const store = useRoomStore.getState();

  dataTrack.on("message", (data: string) => {
    try {
      const message = JSON.parse(data);
      if (message.type === "chat") {
        store.addChatMessage({
          text: message.text,
          sender: senderIdentity,
        });
      } else if (message.type === "handRaise") {
        const participantSid = Array.from(store.participants.entries())
          .find(([, p]) => p.identity === senderIdentity)?.[0];
        
        if (participantSid) {
          store.toggleHandRaise(participantSid);
        }
      }
    } catch (error) {
      console.error("Failed to parse data track message:", error);
    }
  });
}

export function sendChatMessage(dataTrack: LocalDataTrack, text: string) {
  const message = {
    type: "chat",
    text,
    timestamp: Date.now(),
  };

  try {
    dataTrack.send(JSON.stringify(message));
    return true;
  } catch (error) {
    console.error("Failed to send chat message:", error);
    return false;
  }
}

export function sendHandRaiseSignal(dataTrack: LocalDataTrack, raised: boolean) {
  const message = {
    type: "handRaise",
    raised,
    timestamp: Date.now(),
  };

  try {
    dataTrack.send(JSON.stringify(message));
    return true;
  } catch (error) {
    console.error("Failed to send hand raise signal:", error);
    return false;
  }
}

export function disconnectFromRoom(room: Room) {
  console.log("Disconnecting from room:", room.name);
  
  // Stop and unpublish all local tracks first
  room.localParticipant.tracks.forEach(publication => {
    if (publication.track && publication.kind !== 'data') {
      // Unpublish the track first
      room.localParticipant.unpublishTrack(publication.track);
      
      // Stop local tracks (audio/video tracks have stop method)
      if (publication.kind === 'audio' || publication.kind === 'video') {
        const localTrack = publication.track as any;
        if (localTrack && typeof localTrack.stop === 'function') {
          localTrack.stop();
        }
      }
    }
  });
  
  // Disconnect from room
  room.disconnect();
  
  // Clear the store
  const store = useRoomStore.getState();
  store.reset();
}
