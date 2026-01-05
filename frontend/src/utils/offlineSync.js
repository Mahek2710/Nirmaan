import { getPendingSync, markAsSynced } from './indexedDB';
import { attendanceAPI, dprAPI, materialAPI } from './api';
import { isOnline } from './api';

// Sync attendance
async function syncAttendance() {
  const pending = await getPendingSync('attendance');
  for (const record of pending) {
    try {
      await attendanceAPI.submit(record);
      await markAsSynced('attendance', record.id);
    } catch (error) {
      console.error('Failed to sync attendance:', error);
    }
  }
}

// Sync DPRs
async function syncDPRs() {
  const pending = await getPendingSync('dprs');
  for (const record of pending) {
    try {
      await dprAPI.submit(record);
      await markAsSynced('dprs', record.id);
    } catch (error) {
      console.error('Failed to sync DPR:', error);
    }
  }
}

// Sync material requests
async function syncMaterialRequests() {
  const pending = await getPendingSync('materialRequests');
  for (const record of pending) {
    try {
      await materialAPI.submit(record);
      await markAsSynced('materialRequests', record.id);
    } catch (error) {
      console.error('Failed to sync material request:', error);
    }
  }
}

// Sync all pending data
export async function syncAll() {
  if (!isOnline()) {
    return { synced: false, message: 'Offline - will sync when connection is restored' };
  }

  try {
    await Promise.all([syncAttendance(), syncDPRs(), syncMaterialRequests()]);
    return { synced: true, message: 'All data synced successfully' };
  } catch (error) {
    return { synced: false, message: error.message };
  }
}

// Listen for online event and sync
export function setupOfflineSync() {
  window.addEventListener('online', () => {
    syncAll();
  });

  // Periodic sync check (every 30 seconds when online)
  setInterval(() => {
    if (isOnline()) {
      syncAll();
    }
  }, 30000);
}

