# HQ Connect - Secure Communication App

React Native app with E2EE, screenshot prevention, and device security.

## Quick Start
```bash
npm install
npm start
npm run android  # or npm run ios
```

**Network Setup**: Update IP in `src/services/WebSocketService.js`

## Architecture

### Frontend (React Native)
- **App.js** - Main app entry point
- **src/screens/** - UI screens (Login, Chat, Call, Profile)
- **src/components/SecurityBanner.js** - E2EE status indicator
- **src/services/** - API & WebSocket connections
- **src/utils/security.js** - Device security checks

### Backend Services
- **backend/server.js** - Main API server
- **admin-backend/server.js** - Admin panel API
- **admin-frontend/** - Web admin dashboard

### File Connections
```
App.js → screens/ → services/ → backend/
├── LoginScreen.js → ApiService.js → server.js
├── ChatListScreen.js → WebSocketService.js → server.js
├── ConversationScreen.js → WebSocketService.js → server.js
└── CallScreen.js → WebRTC → server.js

SecurityBanner.js ← All screens
security.js ← LoginScreen.js
```

## Security Features
- **E2EE Indicators** - Visual encryption status
- **Screenshot Prevention** - Android FLAG_SECURE
- **Root/Jailbreak Detection** - Device validation
- **Copy Protection** - Disabled text selection

## Key Dependencies
- react-native-paper, @react-navigation
- react-native-device-info, react-native-webrtc
- react-native-vector-icons, react-native-screens