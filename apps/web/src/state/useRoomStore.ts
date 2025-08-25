import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Room, LocalTrack, RemoteParticipant, LocalParticipant } from "twilio-video";

export interface ChatMessage {
  id: string;
  text: string;
  sender: string;
  timestamp: number;
  delivered: boolean;
}

export interface ParticipantInfo {
  sid: string;
  identity: string;
  networkQuality: number;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isHandRaised: boolean;
  tracks: Map<string, any>;
}

export interface RoomState {
  // Connection state
  room: Room | null;
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;
  
  // Local participant
  identity: string;
  localTracks: LocalTrack[];
  localParticipant: LocalParticipant | null;
  
  // Remote participants
  participants: Map<string, ParticipantInfo>;
  dominantSpeakerSid: string | null;
  
  // Media state
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  screenShareTrack: any | null;
  
  // UI state
  chatOpen: boolean;
  chatMessages: ChatMessage[];
  handRaisedSids: Set<string>;
  networkQuality: number;
  
  // Recording state
  isRecording: boolean;
  recordingSid: string | null;
  recordingStartTime: Date | null;
  
  // Actions
  setRoom: (room: Room | null) => void;
  setConnected: (connected: boolean) => void;
  setConnecting: (connecting: boolean) => void;
  setConnectionError: (error: string | null) => void;
  setIdentity: (identity: string) => void;
  setLocalTracks: (tracks: LocalTrack[]) => void;
  setLocalParticipant: (participant: LocalParticipant | null) => void;
  addParticipant: (participant: RemoteParticipant) => void;
  removeParticipant: (sid: string) => void;
  updateParticipant: (sid: string, updates: Partial<ParticipantInfo>) => void;
  setDominantSpeaker: (sid: string | null) => void;
  setMuted: (muted: boolean) => void;
  setVideoEnabled: (enabled: boolean) => void;
  setScreenSharing: (sharing: boolean) => void;
  setScreenShareTrack: (track: any | null) => void;
  setChatOpen: (open: boolean) => void;
  addChatMessage: (message: Omit<ChatMessage, "id" | "timestamp" | "delivered">) => void;
  markMessageDelivered: (messageId: string) => void;
  toggleHandRaise: (sid: string) => void;
  setNetworkQuality: (quality: number) => void;
  reset: () => void;
}

const initialState = {
  room: null,
  isConnected: false,
  isConnecting: false,
  connectionError: null,
  identity: "",
  localTracks: [],
  localParticipant: null,
  participants: new Map(),
  dominantSpeakerSid: null,
  isMuted: false,
  isVideoEnabled: true,
  isScreenSharing: false,
  screenShareTrack: null,
  chatOpen: false,
  chatMessages: [],
  handRaisedSids: new Set<string>(),
  networkQuality: 5,
  isRecording: false,
  recordingSid: null,
  recordingStartTime: null,
};

export const useRoomStore = create<RoomState>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    setRoom: (room) => set({ room }),
    setConnected: (isConnected) => set({ isConnected }),
    setConnecting: (isConnecting) => set({ isConnecting }),
    setConnectionError: (connectionError) => set({ connectionError }),
    setIdentity: (identity) => set({ identity }),
    setLocalTracks: (localTracks) => set({ localTracks }),
    setLocalParticipant: (localParticipant) => set({ localParticipant }),

    addParticipant: (participant) => {
      const participants = new Map(get().participants);
      participants.set(participant.sid, {
        sid: participant.sid,
        identity: participant.identity,
        networkQuality: 5,
        isMuted: true, // Assume muted until we get track info
        isVideoEnabled: false, // Assume no video until we get track info
        isHandRaised: false,
        tracks: new Map(),
      });
      set({ participants });
    },

    removeParticipant: (sid) => {
      const participants = new Map(get().participants);
      participants.delete(sid);
      
      const handRaisedSids = new Set(get().handRaisedSids);
      handRaisedSids.delete(sid);
      
      set({ 
        participants, 
        handRaisedSids,
        dominantSpeakerSid: get().dominantSpeakerSid === sid ? null : get().dominantSpeakerSid
      });
    },

    updateParticipant: (sid, updates) => {
      const participants = new Map(get().participants);
      const participant = participants.get(sid);
      if (participant) {
        participants.set(sid, { ...participant, ...updates });
        set({ participants });
      }
    },

    setDominantSpeaker: (dominantSpeakerSid) => set({ dominantSpeakerSid }),
    setMuted: (isMuted) => set({ isMuted }),
    setVideoEnabled: (isVideoEnabled) => set({ isVideoEnabled }),
    setScreenSharing: (isScreenSharing) => set({ isScreenSharing }),
    setScreenShareTrack: (screenShareTrack) => set({ screenShareTrack }),
    setChatOpen: (chatOpen) => set({ chatOpen }),

    addChatMessage: (message) => {
      const newMessage: ChatMessage = {
        ...message,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        delivered: false,
      };
      set({ chatMessages: [...get().chatMessages, newMessage] });
    },

    markMessageDelivered: (messageId) => {
      const chatMessages = get().chatMessages.map(msg =>
        msg.id === messageId ? { ...msg, delivered: true } : msg
      );
      set({ chatMessages });
    },

    toggleHandRaise: (sid) => {
      const handRaisedSids = new Set(get().handRaisedSids);
      if (handRaisedSids.has(sid)) {
        handRaisedSids.delete(sid);
      } else {
        handRaisedSids.add(sid);
      }
      set({ handRaisedSids });
    },

    setNetworkQuality: (networkQuality) => set({ networkQuality }),
    
    setRecording: (recording: { isRecording: boolean; recordingSid: string | null; recordingStartTime: Date | null }) => 
      set({ 
        isRecording: recording.isRecording, 
        recordingSid: recording.recordingSid, 
        recordingStartTime: recording.recordingStartTime 
      }),

    reset: () => set(initialState),
  }))
);
