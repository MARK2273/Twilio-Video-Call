# 🚀 Quick Start Guide

## Prerequisites Checklist
- [ ] Node.js 18+ installed
- [ ] npm installed  
- [ ] Twilio account created
- [ ] Code editor (VS Code recommended)

## Setup Steps

### 1. Get Twilio Credentials
1. Go to [Twilio Console](https://console.twilio.com/)
2. Copy your **Account SID** from dashboard
3. Go to Settings → API Keys → Create API Key
4. Copy **API Key SID** and **API Key Secret**
5. Keep these safe - you'll need them next!

### 2. Environment Setup
Create `apps/server/.env`:
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY_SID=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY_SECRET=your_api_key_secret_here
PORT=4000
NODE_ENV=development
```

Create `apps/web/.env`:
```env
VITE_API_BASE=http://localhost:4000
```

### 3. Install & Run
```bash
# Install all dependencies
npm install

# Start both frontend and backend
npm run dev
```

### 4. Test the App
1. Open http://localhost:5173
2. Enter your name: "John"
3. Enter room name: "test-room"
4. Click "Start Preview" → Allow camera/mic
5. Click "Join Room"
6. Open another browser tab/window
7. Join same room with different name
8. Test video calling features!

## What Each Command Does

```bash
npm install          # Downloads all dependencies for all packages
npm run dev          # Starts both frontend (port 5173) and backend (port 4000)
npm run dev:web      # Starts only frontend
npm run dev:server   # Starts only backend
npm run build        # Builds everything for production
npm run lint         # Checks code quality
npm run format       # Formats code with Prettier
```

## Folder Structure Quick Reference

```
twilio-video-app/
├── apps/
│   ├── web/         ← React frontend (port 5173)
│   └── server/      ← Node.js backend (port 4000)
├── packages/
│   ├── ui/          ← Shared components
│   └── config/      ← Shared configs
└── package.json     ← Root workspace
```

## Common Issues

### "Failed to connect"
- ✅ Check Twilio credentials in `.env`
- ✅ Make sure backend is running (port 4000)
- ✅ Check browser console for errors

### "Camera not working"
- ✅ Allow camera/microphone permissions
- ✅ Close other video apps (Zoom, Teams)
- ✅ Try different browser

### "Can't hear audio"
- ✅ Check browser audio permissions
- ✅ Click anywhere in the room to enable audio
- ✅ Check system volume

## Next Steps
1. Read `COMPLETE_GUIDE.md` for detailed explanations
2. Explore the code starting with `apps/web/src/pages/Lobby.tsx`
3. Try customizing the UI components
4. Add new features like recording or backgrounds

## Need Help?
- Check browser console for errors
- Look at `COMPLETE_GUIDE.md` for detailed explanations
- Test with simple room names (no spaces or special characters)
- Make sure both frontend and backend are running
