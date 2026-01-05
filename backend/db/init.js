import pg from 'pg';
const { Pool } = pg;

// For development, using in-memory mock data
// In production, replace with actual PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost/nirmaan',
  // For mock mode, we'll use a simple in-memory store
});

// In-memory data store for development/mock mode
export const mockData = {
  users: [
    { id: 1, name: 'Rajesh Kumar', role: 'builder', email: 'builder@nirmaan.com' },
    { id: 2, name: 'Priya Sharma', role: 'manager', email: 'manager@nirmaan.com' },
    { id: 3, name: 'Amit Singh', role: 'engineer', email: 'engineer@nirmaan.com' },
  ],
  projects: [
    { id: 1, name: 'Residential Complex - Phase 1', location: 'Mumbai, Maharashtra', latitude: 19.0760, longitude: 72.8777, builderId: 1, managerId: 2, engineerId: 3, status: 'active', createdAt: new Date().toISOString() },
    { id: 2, name: 'Commercial Tower - Sector 5', location: 'Delhi, NCR', latitude: 28.6139, longitude: 77.2090, builderId: 1, managerId: 2, engineerId: 3, status: 'active', createdAt: new Date().toISOString() },
  ],
  workTypes: ['slab', 'brickwork', 'electrical', 'non-noisy'], // Predefined work types
  attendance: [],
  dprs: [],
  materialRequests: [],
};

// Initialize database schema (mock implementation)
export async function initDatabase() {
  try {
    // In production, create actual tables
    // For now, we'll use in-memory data
    console.log('Database initialized (mock mode)');
    return true;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

// Helper function to get data
export function getData(table) {
  return mockData[table] || [];
}

// Helper function to add data
export function addData(table, record) {
  const data = mockData[table];
  const newId = data.length > 0 ? Math.max(...data.map(r => r.id)) + 1 : 1;
  const newRecord = { ...record, id: newId };
  data.push(newRecord);
  return newRecord;
}

// Helper function to find data
export function findData(table, condition) {
  const data = mockData[table];
  return data.find(condition);
}

// Helper function to filter data
export function filterData(table, condition) {
  const data = mockData[table];
  return data.filter(condition);
}

// Helper function to update data
export function updateData(table, id, updates) {
  const data = mockData[table];
  const index = data.findIndex(r => r.id === id);
  if (index !== -1) {
    data[index] = { ...data[index], ...updates };
    return data[index];
  }
  return null;
}

// Add custom work type
export function addWorkType(workType) {
  if (!mockData.workTypes.includes(workType.toLowerCase())) {
    mockData.workTypes.push(workType.toLowerCase());
  }
  return mockData.workTypes;
}

// Get work types
export function getWorkTypes() {
  return mockData.workTypes;
}

