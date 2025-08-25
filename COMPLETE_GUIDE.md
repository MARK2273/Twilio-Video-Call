# 🎥 Complete Twilio Video Call Project Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Explained](#architecture-explained)
3. [Backend Deep Dive](#backend-deep-dive)
4. [Frontend Deep Dive](#frontend-deep-dive)
5. [Shared Packages](#shared-packages)
6. [Data Flow](#data-flow)
7. [Step-by-Step User Journey](#step-by-step-user-journey)
8. [File-by-File Breakdown](#file-by-file-breakdown)
9. [Key Concepts](#key-concepts)
10. [Troubleshooting](#troubleshooting)

---

## 1. Project Overview

### What is This Project?
This is a **complete video calling application** similar to Zoom, Google Meet, or Microsoft Teams, built using:
- **Twilio Video API**: Handles the actual video/audio streaming
- **React**: Frontend user interface
- **Node.js**: Backend server
- **TypeScript**: Type-safe JavaScript

### What Can Users Do?
- Join video rooms with multiple people
- Turn camera/microphone on/off
- Share their screen
- Send text messages (chat)
- Raise their hand virtually
- See who's talking (dominant speaker)
- See network quality indicators

---

## 2. Architecture Explained

### Monorepo Structure
```
twilio-video-app/
├── apps/
│   ├── server/     ← Backend API (Node.js)
│   └── web/        ← Frontend App (React)
├── packages/
│   ├── config/     ← Shared configurations
│   └── ui/         ← Shared UI components
└── package.json    ← Root configuration
```

### Why This Structure?
- **Monorepo**: All related code in one place
- **Separation**: Frontend and backend are separate but connected
- **Shared Code**: UI components and configs are reused
- **Scalability**: Easy to add more apps (mobile, admin panel, etc.)

---

## 3. Backend Deep Dive (`apps/server/`)

### Purpose of Backend
The backend has ONE main job: **Generate secure access tokens** for Twilio Video.

### Why Do We Need Tokens?
- **Security**: Can't put Twilio secrets in frontend (users can see them)
- **Control**: Backend decides who can join which rooms
- **Authentication**: Could add user login/permissions later

### File Structure
```
apps/server/src/
├── index.ts        ← Main server file
├── env.ts          ← Environment variables validation
├── logger.ts       ← Logging setup
├── routes/
│   └── video.ts    ← API endpoints for video tokens
└── types/
    └── index.ts    ← TypeScript type definitions
```

### Detailed File Breakdown

#### `apps/server/src/index.ts` - Main Server
```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();

// Security middleware
app.use(helmet());           // Adds security headers
app.use(cors());            // Allows frontend to call backend
app.use(express.json());    // Parses JSON requests

// Routes
app.use('/api/video', videoRoutes);  // All video endpoints start with /api/video

app.listen(4000);  // Server runs on port 4000
```

**What this does:**
1. Creates an Express server
2. Adds security (helmet) and cross-origin support (cors)
3. Sets up JSON parsing for requests
4. Connects video routes
5. Starts server on port 4000

#### `apps/server/src/env.ts` - Environment Validation
```typescript
import { z } from 'zod';

const envSchema = z.object({
  TWILIO_ACCOUNT_SID: z.string().min(1),      // Required Twilio Account ID
  TWILIO_API_KEY_SID: z.string().min(1),     // Required API Key ID
  TWILIO_API_KEY_SECRET: z.string().min(1),  // Required API Secret
  PORT: z.string().default('4000'),          // Server port (default 4000)
  NODE_ENV: z.string().default('development') // Environment
});

export const env = envSchema.parse(process.env);
```

**What this does:**
1. Validates that all required environment variables exist
2. Ensures they're not empty strings
3. Provides defaults for optional variables
4. Crashes early if configuration is wrong (better than runtime errors)

#### `apps/server/src/routes/video.ts` - Token Generation
```typescript
export async function generateToken(req: Request, res: Response) {
  // 1. Validate input
  const { identity, roomName } = tokenRequestSchema.parse(req.body);
  
  // 2. Create Twilio access token
  const token = new AccessToken(
    env.TWILIO_ACCOUNT_SID,
    env.TWILIO_API_KEY_SID,
    env.TWILIO_API_KEY_SECRET,
    { identity, ttl: 3600 }  // Token expires in 1 hour
  );
  
  // 3. Add video permissions
  const videoGrant = new VideoGrant({ room: roomName });
  token.addGrant(videoGrant);
  
  // 4. Return token to frontend
  res.json({
    token: token.toJwt(),    // JWT token string
    identity,
    room: roomName,
    expiresAt: new Date(Date.now() + 3600000).toISOString()
  });
}
```

**Step-by-step process:**
1. **Validate**: Check that identity and roomName are provided
2. **Create Token**: Use Twilio SDK to create access token
3. **Add Permissions**: Grant access to specific video room
4. **Return**: Send JWT token back to frontend

**Security Notes:**
- Token expires in 1 hour (prevents indefinite access)
- Each token is tied to specific user identity and room
- Backend keeps Twilio secrets safe

---

## 4. Frontend Deep Dive (`apps/web/`)

### Purpose of Frontend
The frontend provides the **user interface** for video calling and handles all user interactions.

### File Structure
```
apps/web/src/
├── main.tsx           ← App entry point
├── App.tsx            ← Main app component
├── index.css          ← Global styles
├── pages/
│   ├── Lobby.tsx      ← Pre-join screen
│   ├── Room.tsx       ← Video call screen
│   └── NotFound.tsx   ← 404 page
├── components/        ← UI components
├── lib/               ← Utility functions
└── state/             ← App state management
```

### Detailed File Breakdown

#### `apps/web/src/main.tsx` - App Entry Point
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>      {/* Enables routing */}
      <App />
      <Toaster />        {/* Toast notifications */}
    </BrowserRouter>
  </React.StrictMode>
);
```

**What this does:**
1. Creates React app root
2. Wraps app in router for navigation
3. Adds toast notifications
4. Renders main App component

#### `apps/web/src/App.tsx` - Main App Component
```typescript
import { Routes, Route } from 'react-router-dom';
import { Lobby } from './pages/Lobby';
import { Room } from './pages/Room';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-900">
      <Routes>
        <Route path="/" element={<Lobby />} />           {/* Home page */}
        <Route path="/room/:roomId" element={<Room />} /> {/* Video room */}
        <Route path="*" element={<NotFound />} />        {/* 404 page */}
      </Routes>
    </div>
  );
}
```

**What this does:**
1. Sets up routing between pages
2. `/` → Lobby (join room page)
3. `/room/roomname` → Video call room
4. `*` → 404 for invalid URLs

#### `apps/web/src/pages/Lobby.tsx` - Pre-Join Screen
This is where users enter their name and room before joining.

**Key Functions:**
```typescript
// 1. Get user's camera/microphone for preview
const handleStartPreview = async () => {
  const tracks = await createPreviewTracks();  // Get camera/mic
  setPreviewTracks(tracks);                    // Show preview
};

// 2. Join room when user clicks "Join"
const handleJoinRoom = async () => {
  // Get token from backend
  const { token } = await fetchAccessToken(uniqueIdentity, roomName);
  
  // Store in session for Room page
  sessionStorage.setItem('twilioToken', token);
  
  // Navigate to room
  navigate(`/room/${encodeURIComponent(roomName)}`);
};
```

**User Flow:**
1. User enters display name and room name
2. User clicks "Start Preview" → Camera/mic preview appears
3. User can test devices and adjust settings
4. User clicks "Join Room" → Gets token and enters room

#### `apps/web/src/pages/Room.tsx` - Video Call Screen
This is the main video calling interface.

**Key State Management:**
```typescript
const {
  room,              // Twilio Room object
  isConnected,       // Are we connected to room?
  participants,      // Other people in room
  isMuted,          // Is our mic muted?
  isVideoEnabled,   // Is our camera on?
  chatOpen,         // Is chat panel open?
} = useRoomStore();
```

**Key Functions:**
```typescript
// 1. Connect to Twilio room
const initializeRoom = async () => {
  const { room } = await connectToRoom({ token });
  setupRoomEventListeners(room, dataTrack);
};

// 2. Toggle microphone
const handleToggleMute = async () => {
  const audioTrack = room.localParticipant.audioTracks.values()[0];
  if (isMuted) {
    audioTrack.track.enable();   // Unmute
  } else {
    audioTrack.track.disable();  // Mute
  }
};

// 3. Toggle camera
const handleToggleVideo = async () => {
  const videoTrack = room.localParticipant.videoTracks.values()[0];
  if (isVideoEnabled) {
    videoTrack.track.disable();  // Turn off camera
  } else {
    videoTrack.track.enable();   // Turn on camera
  }
};
```

**User Flow:**
1. Page loads → Connects to Twilio room
2. User sees video grid with all participants
3. User can toggle mic/camera, share screen, chat
4. Real-time updates when others join/leave

#### `apps/web/src/lib/twilio.ts` - Twilio Integration
This file handles all Twilio Video SDK interactions.

**Key Functions:**

##### `fetchAccessToken()` - Get Token from Backend
```typescript
export async function fetchAccessToken(identity: string, roomName: string) {
  const response = await fetch(`${API_BASE}/api/video/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity, roomName })
  });
  return response.json();  // Returns { token, identity, room, expiresAt }
}
```

##### `connectToRoom()` - Join Video Room
```typescript
export async function connectToRoom({ token }) {
  // 1. Create local media tracks
  const audioTrack = await createLocalAudioTrack();
  const videoTrack = await createLocalVideoTrack();
  const dataTrack = new LocalDataTrack();  // For chat
  
  // 2. Connect to Twilio room
  const room = await connect(token, {
    tracks: [audioTrack, videoTrack, dataTrack],
    dominantSpeaker: true,    // Track who's speaking
    networkQuality: true      // Show connection quality
  });
  
  return { room, localTracks: [audioTrack, videoTrack], dataTrack };
}
```

##### `setupRoomEventListeners()` - Handle Room Events
```typescript
export function setupRoomEventListeners(room, dataTrack) {
  // When someone joins
  room.on("participantConnected", (participant) => {
    store.addParticipant(participant);
    toast.success(`${participant.identity} joined`);
  });
  
  // When someone leaves
  room.on("participantDisconnected", (participant) => {
    store.removeParticipant(participant.sid);
    toast(`${participant.identity} left`);
  });
  
  // When someone's video/audio changes
  room.on("trackSubscribed", (track, publication, participant) => {
    if (track.kind === "video") {
      // Attach video to DOM element
      attachTrack(track, participant.sid);
    }
  });
}
```

#### `apps/web/src/state/useRoomStore.ts` - State Management
Uses Zustand for managing app state.

```typescript
interface RoomState {
  // Connection state
  room: Room | null;
  isConnected: boolean;
  isConnecting: boolean;
  
  // Participants
  participants: Map<string, ParticipantInfo>;
  localParticipant: LocalParticipant | null;
  
  // Media state
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  
  // UI state
  chatOpen: boolean;
  handRaisedSids: Set<string>;
}

const useRoomStore = create<RoomState>((set, get) => ({
  // Initial state
  room: null,
  isConnected: false,
  participants: new Map(),
  
  // Actions
  setRoom: (room) => set({ room }),
  addParticipant: (participant) => set((state) => ({
    participants: new Map(state.participants).set(participant.sid, {
      identity: participant.identity,
      sid: participant.sid,
      tracks: new Map(),
      isMuted: true,
      isVideoEnabled: false
    })
  })),
  
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted }))
}));
```

---

## 5. Shared Packages

### `packages/ui/` - Shared UI Components

#### `VideoTile.tsx` - Individual Video Display
```typescript
export function VideoTile({
  identity,        // Participant name
  videoTrack,      // Video stream
  audioTrack,      // Audio stream
  isLocal,         // Is this the current user?
  isMuted,         // Is mic muted?
  isVideoEnabled   // Is camera on?
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Attach video stream to video element
  useEffect(() => {
    if (videoRef.current && videoTrack && isVideoEnabled) {
      videoTrack.attach(videoRef.current);
      return () => videoTrack.detach(videoRef.current);
    }
  }, [videoTrack, isVideoEnabled]);
  
  return (
    <div className="relative bg-gray-900 rounded-lg">
      {/* Video element - only show when camera is on */}
      {isVideoEnabled && (
        <video ref={videoRef} autoPlay muted={isLocal} playsInline />
      )}
      
      {/* Fallback when camera is off */}
      {!isVideoEnabled && (
        <div className="flex items-center justify-center">
          <div className="w-16 h-16 bg-gray-600 rounded-full">
            <span className="text-xl font-semibold">
              {identity.charAt(0).toUpperCase()}
            </span>
          </div>
          <VideoOff className="w-6 h-6 text-gray-400" />
        </div>
      )}
      
      {/* Participant info overlay */}
      <div className="absolute bottom-0 left-0 right-0">
        <span className="text-white text-sm">
          {identity} {isLocal && "(You)"}
        </span>
        {isMuted ? <MicOff /> : <Mic />}
      </div>
    </div>
  );
}
```

### `packages/config/` - Shared Configuration
Contains ESLint, Prettier, and TypeScript configurations that all packages use.

---

## 6. Data Flow

### Complete User Journey Data Flow

#### 1. User Joins Room
```
Frontend (Lobby) → Backend → Twilio → Frontend (Room)
```

**Detailed Steps:**
1. **User Input**: User enters name "John" and room "meeting123"
2. **Token Request**: Frontend calls `POST /api/video/token`
3. **Token Generation**: Backend creates JWT with Twilio SDK
4. **Token Response**: Backend returns token to frontend
5. **Room Connection**: Frontend uses token to connect to Twilio
6. **Room Setup**: Twilio creates/joins room, returns Room object
7. **Event Listeners**: Frontend sets up listeners for room events
8. **UI Update**: Room page shows connected state

#### 2. Another User Joins
```
Twilio → Frontend (All Connected Users)
```

**Detailed Steps:**
1. **New Connection**: "Jane" joins the same room
2. **Twilio Event**: Twilio sends "participantConnected" event
3. **Event Handler**: All connected clients receive the event
4. **State Update**: Each client adds Jane to their participants list
5. **UI Update**: Jane's video tile appears for everyone
6. **Toast Notification**: "Jane joined the call" appears

#### 3. User Toggles Camera
```
Frontend → Twilio → Frontend (All Users)
```

**Detailed Steps:**
1. **User Action**: John clicks camera button
2. **Track Control**: Frontend calls `videoTrack.disable()`
3. **Twilio Event**: Twilio sends "trackDisabled" event
4. **Event Handler**: All clients receive the event
5. **State Update**: John's `isVideoEnabled` becomes `false`
6. **UI Update**: John's video tile shows avatar instead of video

#### 4. Chat Message
```
Frontend → DataTrack → Frontend (All Users)
```

**Detailed Steps:**
1. **User Types**: John types "Hello everyone"
2. **Data Send**: Frontend sends via `dataTrack.send(JSON.stringify(message))`
3. **Twilio Relay**: Twilio relays data to all participants
4. **Data Receive**: Other clients receive via "message" event
5. **State Update**: Message added to chat store
6. **UI Update**: Message appears in chat panel

---

## 7. Step-by-Step User Journey

### Complete Flow from Start to Finish

#### Phase 1: Landing on App
1. **URL**: User visits `http://localhost:5173`
2. **Route**: React Router loads `<Lobby />` component
3. **UI**: User sees form with "Display Name" and "Room Name" fields
4. **State**: App is in initial state, no connections

#### Phase 2: Entering Details
1. **Input**: User types "John Doe" in display name
2. **Input**: User types "team-meeting" in room name
3. **Validation**: Frontend validates inputs (not empty)
4. **Button**: "Start Preview" button becomes enabled

#### Phase 3: Device Preview
1. **Click**: User clicks "Start Preview"
2. **Permission**: Browser asks for camera/microphone access
3. **Grant**: User grants permissions
4. **Media**: Frontend calls `createPreviewTracks()`
5. **Display**: User sees their own video preview
6. **Button**: "Join Room" button appears

#### Phase 4: Joining Room
1. **Click**: User clicks "Join Room"
2. **API Call**: Frontend calls backend `/api/video/token`
3. **Backend**: Server generates Twilio access token
4. **Response**: Backend returns token + metadata
5. **Storage**: Frontend stores token in sessionStorage
6. **Navigation**: React Router navigates to `/room/team-meeting`

#### Phase 5: Room Connection
1. **Page Load**: `<Room />` component mounts
2. **Token Retrieval**: Gets token from sessionStorage
3. **Twilio Connect**: Calls `connectToRoom()` with token
4. **Media Creation**: Creates local audio/video tracks
5. **Room Join**: Twilio connects to room "team-meeting"
6. **Event Setup**: Sets up all room event listeners

#### Phase 6: In the Room
1. **UI Update**: Room interface appears
2. **Video Grid**: Shows user's own video tile
3. **Controls**: Mute, camera, screen share buttons active
4. **Status**: "Connected" indicator shows
5. **Ready**: User can now interact with others

#### Phase 7: Another User Joins
1. **New User**: "Jane Smith" joins same room
2. **Event**: Twilio fires "participantConnected"
3. **Handler**: Frontend receives event
4. **State**: Jane added to participants Map
5. **UI**: Jane's video tile appears in grid
6. **Notification**: "Jane Smith joined the call" toast

#### Phase 8: Interactions
1. **Mute Toggle**: John clicks mute button
   - Track disabled via `audioTrack.disable()`
   - UI shows muted state
   - Other users see John as muted
   
2. **Chat Message**: Jane sends "Hello!"
   - Message sent via DataTrack
   - All users receive message
   - Chat panel updates with new message
   
3. **Screen Share**: John shares screen
   - New screen track created
   - Published to room
   - Other users see John's screen

#### Phase 9: Leaving Room
1. **Click**: User clicks "Leave" button
2. **Confirmation**: Modal asks "Are you sure?"
3. **Confirm**: User confirms leaving
4. **Cleanup**: All tracks stopped and unpublished
5. **Disconnect**: Room connection closed
6. **Navigation**: Redirected back to lobby
7. **Notification**: Other users see "John left the call"

---

## 8. File-by-File Breakdown

### Backend Files

#### `apps/server/package.json`
```json
{
  "name": "@twilio-video-app/server",
  "scripts": {
    "dev": "nodemon src/index.ts",      // Development with auto-reload
    "build": "tsc",                     // Compile TypeScript
    "start": "node dist/index.js"       // Production start
  },
  "dependencies": {
    "express": "^4.18.2",              // Web server framework
    "twilio": "^4.19.0",               // Twilio SDK for tokens
    "zod": "^3.22.4",                  // Input validation
    "cors": "^2.8.5",                  // Cross-origin requests
    "helmet": "^7.1.0"                 // Security headers
  }
}
```

#### `apps/server/src/types/index.ts`
```typescript
// Request/Response types for API endpoints
export interface TokenRequest {
  identity: string;    // User's display name
  roomName: string;    // Room to join
}

export interface TokenResponse {
  token: string;       // JWT access token
  identity: string;    // Confirmed identity
  room: string;        // Confirmed room name
  expiresAt: string;   // When token expires
}

// Twilio Room participant info
export interface ParticipantInfo {
  sid: string;         // Unique participant ID
  identity: string;    // Display name
  tracks: Map<string, any>;  // Audio/video tracks
  isMuted: boolean;
  isVideoEnabled: boolean;
  networkQuality: number;
}
```

### Frontend Files

#### `apps/web/package.json`
```json
{
  "name": "@twilio-video-app/web",
  "scripts": {
    "dev": "vite",                     // Development server
    "build": "tsc && vite build",      // Production build
    "preview": "vite preview"          // Preview build
  },
  "dependencies": {
    "react": "^18.2.0",               // UI framework
    "react-router-dom": "^6.20.1",    // Routing
    "twilio-video": "^2.28.1",        // Twilio Video SDK
    "zustand": "^4.4.7",              // State management
    "react-hot-toast": "^2.4.1",      // Notifications
    "@headlessui/react": "^1.7.17",   // Accessible UI components
    "tailwindcss": "^3.3.6"           // CSS framework
  }
}
```

#### `apps/web/src/components/VideoGrid.tsx`
```typescript
export function VideoGrid() {
  const { participants, room, dominantSpeakerSid } = useRoomStore();
  
  // Combine local participant with remote participants
  const allParticipants = useMemo(() => {
    const participantList = [];
    
    // Add local participant (yourself)
    if (room?.localParticipant) {
      participantList.push({
        sid: room.localParticipant.sid,
        identity: room.localParticipant.identity,
        isLocal: true,
        tracks: new Map() // Will be populated with actual tracks
      });
    }
    
    // Add remote participants (others)
    participants.forEach((participant) => {
      participantList.push({
        ...participant,
        isLocal: false
      });
    });
    
    return participantList;
  }, [participants, room]);
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {allParticipants.map((participant) => {
        // Get video and audio tracks for this participant
        let videoTrack = null;
        let audioTrack = null;
        
        if (participant.isLocal && room?.localParticipant) {
          // For local participant, get tracks from Twilio room
          const videoPublication = Array.from(room.localParticipant.videoTracks.values())[0];
          const audioPublication = Array.from(room.localParticipant.audioTracks.values())[0];
          videoTrack = videoPublication?.track;
          audioTrack = audioPublication?.track;
        } else {
          // For remote participants, get from stored tracks
          participant.tracks.forEach((track) => {
            if (track.kind === "video") videoTrack = track;
            if (track.kind === "audio") audioTrack = track;
          });
        }
        
        return (
          <VideoTile
            key={participant.sid}
            identity={participant.identity}
            videoTrack={videoTrack}
            audioTrack={audioTrack}
            isLocal={participant.isLocal}
            isDominantSpeaker={dominantSpeakerSid === participant.sid}
            isMuted={participant.isMuted}
            isVideoEnabled={participant.isVideoEnabled}
            networkQuality={participant.networkQuality}
          />
        );
      })}
    </div>
  );
}
```

#### `apps/web/src/components/RoomControlBar.tsx`
```typescript
export function RoomControlBar({
  isMuted,
  isVideoEnabled,
  isScreenSharing,
  onToggleMute,
  onToggleVideo,
  onToggleScreenShare,
  onLeave
}) {
  return (
    <div className="flex items-center justify-center gap-4 p-4 bg-gray-800">
      {/* Microphone Button */}
      <IconButton
        onClick={onToggleMute}
        variant={isMuted ? "danger" : "primary"}
        className="w-12 h-12"
      >
        {isMuted ? <MicOff /> : <Mic />}
      </IconButton>
      
      {/* Camera Button */}
      <IconButton
        onClick={onToggleVideo}
        variant={isVideoEnabled ? "primary" : "danger"}
        className="w-12 h-12"
      >
        {isVideoEnabled ? <Video /> : <VideoOff />}
      </IconButton>
      
      {/* Screen Share Button */}
      <IconButton
        onClick={onToggleScreenShare}
        variant={isScreenSharing ? "success" : "secondary"}
        className="w-12 h-12"
      >
        <Monitor />
      </IconButton>
      
      {/* Leave Button */}
      <Button
        onClick={onLeave}
        variant="danger"
        className="px-6 py-2"
      >
        Leave Call
      </Button>
    </div>
  );
}
```

#### `apps/web/src/lib/media.ts`
```typescript
// Create preview tracks for lobby
export async function createPreviewTracks(): Promise<LocalTrack[]> {
  try {
    const audioTrack = await createLocalAudioTrack({
      echoCancellation: true,
      noiseSuppression: true
    });
    
    const videoTrack = await createLocalVideoTrack({
      width: 640,
      height: 480,
      frameRate: 24
    });
    
    return [audioTrack, videoTrack];
  } catch (error) {
    console.error("Failed to create preview tracks:", error);
    throw new Error("Unable to access camera or microphone");
  }
}

// Start screen sharing
export async function startScreenShare(): Promise<LocalVideoTrack> {
  try {
    const screenTrack = await createLocalVideoTrack({
      video: {
        mediaSource: 'screen',  // Capture screen instead of camera
        width: 1920,
        height: 1080
      }
    });
    
    return screenTrack;
  } catch (error) {
    console.error("Failed to start screen share:", error);
    throw new Error("Screen sharing not supported or permission denied");
  }
}

// Get available media devices
export async function getMediaDevices() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    
    return {
      audioInputs: devices.filter(d => d.kind === 'audioinput'),
      videoInputs: devices.filter(d => d.kind === 'videoinput'),
      audioOutputs: devices.filter(d => d.kind === 'audiooutput')
    };
  } catch (error) {
    console.error("Failed to get media devices:", error);
    return { audioInputs: [], videoInputs: [], audioOutputs: [] };
  }
}
```

---

## 9. Key Concepts

### Twilio Video Concepts

#### Access Tokens
- **What**: JWT tokens that grant access to Twilio Video
- **Why**: Security - keeps your Twilio credentials safe
- **How**: Backend generates, frontend uses to connect
- **Expiry**: Tokens expire (usually 1 hour) for security

#### Rooms
- **What**: Virtual spaces where participants meet
- **Types**: Group rooms (multiple participants)
- **Lifecycle**: Created when first person joins, destroyed when empty
- **Naming**: Any string can be a room name

#### Participants
- **Local Participant**: You (the current user)
- **Remote Participants**: Other people in the room
- **Identity**: Display name for each participant
- **SID**: Unique identifier assigned by Twilio

#### Tracks
- **Audio Tracks**: Microphone input/output
- **Video Tracks**: Camera input or screen share
- **Data Tracks**: For sending text messages/custom data
- **Local vs Remote**: Your tracks vs others' tracks

#### Publications
- **What**: Wrapper around tracks that includes metadata
- **States**: Published (others can see) vs Unpublished
- **Control**: Enable/disable tracks without unpublishing

### React Concepts

#### State Management (Zustand)
```typescript
// Global state that all components can access
const useRoomStore = create((set, get) => ({
  // State
  participants: new Map(),
  isMuted: false,
  
  // Actions
  addParticipant: (participant) => set((state) => ({
    participants: new Map(state.participants).set(participant.sid, participant)
  })),
  
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted }))
}));

// Usage in components
function MyComponent() {
  const { participants, isMuted, toggleMute } = useRoomStore();
  
  return (
    <button onClick={toggleMute}>
      {isMuted ? "Unmute" : "Mute"}
    </button>
  );
}
```

#### useEffect Hook
```typescript
// Runs code when component mounts or dependencies change
useEffect(() => {
  // Setup code
  const cleanup = setupSomething();
  
  // Cleanup function (runs when component unmounts)
  return () => {
    cleanup();
  };
}, [dependency1, dependency2]); // Only re-run if these change
```

#### useCallback Hook
```typescript
// Memoizes functions to prevent unnecessary re-renders
const handleClick = useCallback(() => {
  doSomething();
}, [dependency]); // Only recreate function if dependency changes
```

### TypeScript Concepts

#### Interfaces
```typescript
// Define the shape of objects
interface User {
  id: string;
  name: string;
  email?: string;  // Optional property
}

// Usage
const user: User = {
  id: "123",
  name: "John Doe"
  // email is optional
};
```

#### Generics
```typescript
// Reusable types
interface ApiResponse<T> {
  data: T;
  success: boolean;
  message: string;
}

// Usage
const userResponse: ApiResponse<User> = {
  data: { id: "123", name: "John" },
  success: true,
  message: "User found"
};
```

---

## 10. Troubleshooting

### Common Issues and Solutions

#### "Failed to connect to room"
**Symptoms**: User can't join video room
**Causes**:
1. Invalid Twilio credentials
2. Network connectivity issues
3. Token expired
4. Room name contains invalid characters

**Solutions**:
1. Check `.env` file has correct Twilio credentials
2. Test internet connection
3. Generate new token
4. Use alphanumeric room names only

#### "Camera/Microphone not working"
**Symptoms**: No video/audio in preview or room
**Causes**:
1. Browser permissions denied
2. Device in use by another app
3. Hardware issues
4. HTTPS required (some browsers)

**Solutions**:
1. Check browser permissions (click lock icon in address bar)
2. Close other video apps (Zoom, Teams, etc.)
3. Test with different device
4. Use HTTPS in production

#### "Frozen video when camera disabled"
**Symptoms**: Video shows last frame instead of avatar
**Causes**:
1. Video element not properly hidden
2. Track not properly detached
3. State not updated correctly

**Solutions**:
1. Ensure `isVideoEnabled` state is correct
2. Detach video track when disabled
3. Hide video element conditionally

#### "Audio not audible"
**Symptoms**: Can see others but can't hear them
**Causes**:
1. Browser autoplay policy
2. Audio elements not created
3. Volume set to 0
4. Audio track not attached

**Solutions**:
1. Add user interaction to enable audio
2. Create `<audio>` elements for remote participants
3. Set `volume = 1.0` on audio elements
4. Properly attach audio tracks

### Debug Tools

#### Browser Developer Tools
1. **Console**: Check for JavaScript errors
2. **Network**: Verify API calls to backend
3. **Application**: Check sessionStorage/localStorage
4. **Media**: See active camera/microphone usage

#### Twilio Console
1. **Usage**: See active rooms and participants
2. **Logs**: View connection and error logs
3. **Insights**: Analyze call quality metrics

#### Code Debugging
```typescript
// Add console logs to track flow
console.log("Connecting to room:", roomName);
console.log("Token received:", token);
console.log("Room connected:", room.name);
console.log("Participants:", room.participants.size);

// Log Twilio events
room.on("participantConnected", (participant) => {
  console.log("Participant joined:", participant.identity);
});

room.on("trackSubscribed", (track, publication, participant) => {
  console.log("Track subscribed:", track.kind, "from", participant.identity);
});
```

### Performance Optimization

#### Video Quality Settings
```typescript
// Lower quality for better performance
const videoTrack = await createLocalVideoTrack({
  width: 320,      // Lower resolution
  height: 240,
  frameRate: 15    // Lower frame rate
});

// Bandwidth limits
const room = await connect(token, {
  maxAudioBitrate: 16000,    // 16 kbps audio
  maxVideoBitrate: 500000,   // 500 kbps video
  preferredVideoCodecs: ['VP8'] // Efficient codec
});
```

#### Memory Management
```typescript
// Always clean up tracks
useEffect(() => {
  return () => {
    tracks.forEach(track => {
      track.stop();
      track.detach();
    });
  };
}, []);

// Remove event listeners
useEffect(() => {
  const handleEvent = () => {};
  room.on("participantConnected", handleEvent);
  
  return () => {
    room.off("participantConnected", handleEvent);
  };
}, []);
```

---

## Summary

This Twilio Video Call project is a complete, production-ready video conferencing application that demonstrates:

1. **Full-Stack Architecture**: Separate frontend and backend with clear responsibilities
2. **Real-Time Communication**: Video, audio, and data streaming via Twilio
3. **Modern Development**: TypeScript, React, Node.js with best practices
4. **User Experience**: Intuitive interface with comprehensive features
5. **Scalability**: Monorepo structure ready for expansion

The key to understanding this project is following the data flow from user actions through the frontend, to the backend, through Twilio's infrastructure, and back to all connected users. Each file has a specific purpose in this flow, and together they create a seamless video calling experience.
