const DB_NAME = 'NirmaanDB';
const DB_VERSION = 1;

let db = null;

export function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // Attendance store
      if (!database.objectStoreNames.contains('attendance')) {
        const attendanceStore = database.createObjectStore('attendance', { keyPath: 'id', autoIncrement: true });
        attendanceStore.createIndex('projectId', 'projectId', { unique: false });
        attendanceStore.createIndex('date', 'date', { unique: false });
        attendanceStore.createIndex('syncStatus', 'syncStatus', { unique: false });
      }

      // DPR store
      if (!database.objectStoreNames.contains('dprs')) {
        const dprStore = database.createObjectStore('dprs', { keyPath: 'id', autoIncrement: true });
        dprStore.createIndex('projectId', 'projectId', { unique: false });
        dprStore.createIndex('date', 'date', { unique: false });
        dprStore.createIndex('syncStatus', 'syncStatus', { unique: false });
      }

      // Material requests store
      if (!database.objectStoreNames.contains('materialRequests')) {
        const materialStore = database.createObjectStore('materialRequests', { keyPath: 'id', autoIncrement: true });
        materialStore.createIndex('projectId', 'projectId', { unique: false });
        materialStore.createIndex('status', 'status', { unique: false });
        materialStore.createIndex('syncStatus', 'syncStatus', { unique: false });
      }

      // AQI cache store
      if (!database.objectStoreNames.contains('aqiCache')) {
        database.createObjectStore('aqiCache', { keyPath: 'key' });
      }
    };
  });
}

export function getDB() {
  if (db) return Promise.resolve(db);
  return initDB();
}

// Generic add function
export function addToDB(storeName, data) {
  return getDB().then((database) => {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add({ ...data, syncStatus: 'pending' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  });
}

// Generic get all function
export function getAllFromDB(storeName) {
  return getDB().then((database) => {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  });
}

// Generic get by index function
export function getByIndex(storeName, indexName, value) {
  return getDB().then((database) => {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  });
}

// Generic update function
export function updateInDB(storeName, id, updates) {
  return getDB().then((database) => {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const data = getRequest.result;
        if (data) {
          const updated = { ...data, ...updates };
          const putRequest = store.put(updated);
          putRequest.onsuccess = () => resolve(updated);
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          reject(new Error('Record not found'));
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  });
}

// Get pending sync items
export function getPendingSync(storeName) {
  return getByIndex(storeName, 'syncStatus', 'pending');
}

// Mark as synced
export function markAsSynced(storeName, id) {
  return updateInDB(storeName, id, { syncStatus: 'synced' });
}

