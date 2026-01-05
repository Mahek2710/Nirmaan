import express from 'express';
import { getData, filterData, findData, addData } from '../db/init.js';

const router = express.Router();

// Get all projects
router.get('/', (req, res) => {
  const { builderId, managerId, engineerId } = req.query;
  let projects = getData('projects');

  if (builderId) {
    projects = projects.filter(p => p.builderId === parseInt(builderId));
  }
  if (managerId) {
    projects = projects.filter(p => p.managerId === parseInt(managerId));
  }
  if (engineerId) {
    projects = projects.filter(p => p.engineerId === parseInt(engineerId));
  }

  res.json(projects);
});

// Get single project
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const project = findData('projects', p => p.id === parseInt(id));
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json(project);
});

// Create new project
router.post('/', (req, res) => {
  try {
    const { name, location, latitude, longitude, builderId, managerId, engineerId } = req.body;

    if (!name || !location || !latitude || !longitude) {
      return res.status(400).json({ error: 'Missing required fields: name, location, latitude, and longitude are required' });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ error: 'Invalid GPS coordinates' });
    }

    const project = addData('projects', {
      name: name.trim(),
      location: location.trim(),
      latitude: lat,
      longitude: lon,
      builderId: parseInt(builderId) || 1,
      managerId: parseInt(managerId) || 2,
      engineerId: parseInt(engineerId) || 3,
      status: 'active',
      createdAt: new Date().toISOString(),
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project. Please try again.' });
  }
});

export default router;

