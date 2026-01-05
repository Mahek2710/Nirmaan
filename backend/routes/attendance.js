import express from 'express';
import { getData, addData, findData, filterData } from '../db/init.js';

const router = express.Router();

// Get attendance records for a project
router.get('/project/:projectId', (req, res) => {
  const { projectId } = req.params;
  const attendance = filterData('attendance', a => a.projectId === parseInt(projectId));
  res.json(attendance);
});

// Get attendance for a specific date
router.get('/project/:projectId/date/:date', (req, res) => {
  const { projectId, date } = req.params;
  const attendance = findData('attendance', a => 
    a.projectId === parseInt(projectId) && a.date === date
  );
  res.json(attendance || null);
});

// Submit attendance
router.post('/', (req, res) => {
  try {
    const { projectId, latitude, longitude, labourCount, engineerId } = req.body;

    // Validation
    if (!projectId || !latitude || !longitude || labourCount === undefined) {
      return res.status(400).json({ error: 'Missing required fields: projectId, latitude, longitude, and labourCount are required' });
    }

    // Validate numeric values
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const count = parseInt(labourCount);

    if (isNaN(lat) || isNaN(lon) || isNaN(count) || count < 0) {
      return res.status(400).json({ error: 'Invalid input values' });
    }

    // Auto-generate date and time on backend
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().slice(0, 5);
    const hour = now.getHours();

    // Check time window (7 AM to 10 AM)
    if (hour < 7 || hour >= 10) {
      return res.status(400).json({ error: 'Attendance can only be marked between 7 AM and 10 AM' });
    }

    // Check if attendance already exists for this date and project
    const existing = findData('attendance', a => 
      a.projectId === parseInt(projectId) && a.date === date
    );

    if (existing) {
      return res.status(400).json({ error: 'Attendance already marked for this date' });
    }

    const attendance = addData('attendance', {
      projectId: parseInt(projectId),
      date, // Auto-generated
      time, // Auto-generated
      latitude: lat,
      longitude: lon,
      labourCount: count,
      engineerId: parseInt(engineerId) || 3,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json(attendance);
  } catch (error) {
    console.error('Error submitting attendance:', error);
    res.status(500).json({ error: 'Failed to submit attendance. Please try again.' });
  }
});

// Get all attendance (for managers/builders)
router.get('/', (req, res) => {
  try {
    const { projectId, engineerId } = req.query;
    let attendance = getData('attendance');

    if (projectId) {
      attendance = attendance.filter(a => a.projectId === parseInt(projectId));
    }
    if (engineerId) {
      attendance = attendance.filter(a => a.engineerId === parseInt(engineerId));
    }

    res.json(attendance);
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records' });
  }
});

export default router;

