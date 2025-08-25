# Twilio Video App

A production-ready full-stack Twilio Programmable Video application built with React, TypeScript, and Node.js.

## Features

- 🎥 **Video Conferencing**: High-quality video calls with multiple participants
- 🎤 **Audio Controls**: Mute/unmute with real-time audio indicators
- 📹 **Video Controls**: Camera on/off with fallback avatars
- 🖥️ **Screen Sharing**: Share your screen with other participants
- 💬 **Real-time Chat**: Text messaging via Twilio DataTracks
- ✋ **Hand Raising**: Virtual hand raising for better meeting management
- 👥 **Participant Management**: See who's in the room with status indicators
- 🔧 **Settings**: Device selection and preferences
- ⌨️ **Keyboard Shortcuts**: Quick controls (M=mute, V=video, S=screen share, C=chat)
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Architecture

This is a monorepo with the following structure:

```
├── apps/
│   ├── web/          # React + TypeScript + Vite frontend
│   └── server/       # Node.js + TypeScript + Express backend
├── packages/
│   ├── ui/           # Shared UI components
│   └── config/       # Shared configuration (ESLint, Prettier, TypeScript)
└── package.json      # Root workspace configuration
```

## Tech Stack

### Frontend (`apps/web`)
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Zustand** for state management
- **React Router** for navigation
- **Twilio Video SDK** for video functionality
- **React Hot Toast** for notifications

### Backend (`apps/server`)
- **Node.js** with TypeScript
- **Express** web framework
- **Twilio REST API** for access token generation
- **Zod** for input validation
- **Pino** for logging
- **Helmet** and **CORS** for security

### Shared Packages
- **`@twilio-video-app/ui`**: Reusable UI components
- **`@twilio-video-app/config`**: Shared tooling configuration

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Twilio account with Video API enabled

### 1. Clone and Install

```bash
git clone <your-repo>
cd twilio-video-app
npm install
```

### 2. Environment Setup

#### Backend Configuration (`apps/server/.env`)
```env
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_API_KEY_SID=your_api_key_sid
TWILIO_API_KEY_SECRET=your_api_key_secret
PORT=4000
NODE_ENV=development
```

#### Frontend Configuration (`apps/web/.env`)
```env
VITE_API_BASE=http://localhost:4000
```

### 3. Get Twilio Credentials

1. Go to [Twilio Console](https://console.twilio.com/)
2. Get your **Account SID** from the dashboard
3. Create an **API Key** in Settings > API Keys
4. Copy the **API Key SID** and **API Key Secret**

### 4. Run the Application

```bash
# Start both frontend and backend
npm run dev

# Or run individually:
npm run dev:server  # Backend only
npm run dev:web     # Frontend only
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:4000

## Available Scripts

```bash
# Development
npm run dev          # Start both apps in development mode
npm run dev:server   # Start backend only
npm run dev:web      # Start frontend only

# Building
npm run build        # Build all apps
npm run build:server # Build backend only
npm run build:web    # Build frontend only

# Code Quality
npm run lint         # Lint all packages
npm run format       # Format code with Prettier
npm run type-check   # TypeScript type checking

# Testing
npm test             # Run all tests
```

## Usage

1. **Join a Room**: Enter your name and room name on the lobby page
2. **Camera/Mic Setup**: Preview and test your devices before joining
3. **In-Room Controls**:
   - Toggle mute/unmute (M key)
   - Toggle video on/off (V key)
   - Start/stop screen sharing (S key)
   - Open/close chat (C key)
   - Raise/lower hand
   - Leave room (Escape key)

## Keyboard Shortcuts

- **M**: Toggle mute/unmute
- **V**: Toggle video on/off
- **S**: Toggle screen sharing
- **C**: Toggle chat panel
- **Escape**: Leave room

## Project Structure

```
apps/web/src/
├── components/       # React components
├── pages/           # Route components (Lobby, Room)
├── lib/             # Utilities (Twilio, media, formatting)
├── state/           # Zustand stores
└── styles/          # Global styles

apps/server/src/
├── routes/          # API routes
├── types/           # TypeScript types
├── env.ts           # Environment validation
├── logger.ts        # Logging setup
└── index.ts         # Server entry point

packages/ui/src/
├── components/      # Reusable UI components
├── hooks/           # Custom React hooks
└── styles/          # Shared styles
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details
