# NIRMAAN - Construction Field Management Platform

A Proof-Based Construction Field Management Platform for Indian Construction Sites.

## Tech Stack

- **Frontend**: React (Vite) + Tailwind CSS
- **PWA**: Service Workers + Workbox
- **Offline Storage**: IndexedDB
- **Backend**: Node.js + Express
- **Database**: PostgreSQL (Mock data for development)

## Features

### Three User Roles

1. **Builder/Owner**: High-level project visibility and metrics
2. **Project Manager**: Project supervision, approvals, and alerts
3. **Site Engineer**: Field operations (mobile-first)

### Core Functionality

- **Attendance Marking**: GPS-enabled, time-windowed (7 AM - 10 AM)
- **Daily Progress Reports (DPR)**: Work type, photo upload, GPS location
- **Material Requests**: Engineer raises, Manager approves
- **AQI Display**: Location-based air quality information
- **Offline Support**: Full offline functionality with background sync

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Install all dependencies** (root, backend, and frontend):

```bash
npm run install:all
```

Or manually:

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### Running the Application

#### Option 1: Run Both Frontend and Backend Together

From the root directory:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend dev server on `http://localhost:3000`

#### Option 2: Run Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Accessing the Application

1. Open your browser and navigate to `http://localhost:3000`
2. You'll see a role selector screen with three options:
   - **Rajesh Kumar** (Builder/Owner)
   - **Priya Sharma** (Project Manager)
   - **Amit Singh** (Site Engineer)

3. Select a role to access the respective dashboard

## Project Structure

```
Nirmaan/
├── backend/
│   ├── db/
│   │   └── init.js          # Database initialization (mock data)
│   ├── routes/
│   │   ├── attendance.js     # Attendance API routes
│   │   ├── dpr.js            # DPR API routes
│   │   ├── material.js       # Material request API routes
│   │   ├── projects.js       # Project API routes
│   │   ├── users.js          # User API routes
│   │   └── aqi.js            # AQI API routes
│   ├── server.js             # Express server
│   └── package.json
├── frontend/
│   ├── public/
│   │   └── sw.js             # Service worker
│   ├── src/
│   │   ├── components/
│   │   │   ├── engineer/     # Engineer-specific components
│   │   │   ├── RoleSelector.jsx
│   │   │   ├── OfflineIndicator.jsx
│   │   │   └── AQIDisplay.jsx
│   │   ├── pages/
│   │   │   ├── BuilderDashboard.jsx
│   │   │   ├── ManagerDashboard.jsx
│   │   │   └── EngineerDashboard.jsx
│   │   ├── utils/
│   │   │   ├── api.js         # API client
│   │   │   ├── auth.js        # Authentication utilities
│   │   │   ├── indexedDB.js  # IndexedDB operations
│   │   │   ├── offlineSync.js # Offline sync logic
│   │   │   └── serviceWorker.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
└── package.json
```

## Key Features Explained

### Offline Functionality

- All forms (Attendance, DPR, Material Requests) work offline
- Data is stored in IndexedDB when offline
- Automatic sync when connection is restored
- Visual indicator shows online/offline status

### Attendance Marking

- Can only be marked once per day per project
- Time window: 7:00 AM - 9:59 AM
- Automatically captures:
  - Date and time
  - GPS coordinates
- Engineer enters total labour count

### Daily Progress Report (DPR)

- One DPR per day per project
- Required fields:
  - Work type (slab, brickwork, electrical, non-noisy)
  - Site photo (camera capture supported)
- Auto-captures timestamp and GPS location
- Can be saved offline and synced later

### Material Requests

- Engineer raises requests with:
  - Material name
  - Quantity
  - Purpose/remarks
- Manager can approve or reject with remarks
- Status tracking (pending/approved/rejected)

### AQI Integration

- Automatically fetches AQI based on GPS location
- Displays AQI value and category
- Cached for offline viewing
- Helps plan noisy vs non-noisy work

## Development Notes

- **Mock Data**: The backend uses in-memory mock data for development
- **Authentication**: Currently uses role-based selection (no real auth)
- **Image Upload**: Photo uploads use data URLs (in production, upload to cloud storage)
- **Database**: PostgreSQL schema is defined but uses mock data initially

## Production Deployment

For production:

1. Set up PostgreSQL database
2. Update `DATABASE_URL` in backend `.env`
3. Implement real image upload to cloud storage
4. Add proper authentication (JWT, OAuth, etc.)
5. Configure AQI API key if using paid service
6. Build frontend: `cd frontend && npm run build`
7. Deploy backend and serve frontend build

## Browser Support

- Modern browsers with IndexedDB support
- Service Worker support required for PWA features
- Geolocation API for GPS features

## License

ISC

