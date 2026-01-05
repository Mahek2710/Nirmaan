import express from 'express';
import { getData, addData, findData, filterData, updateData } from '../db/init.js';

const router = express.Router();

// Get material requests for a project
router.get('/project/:projectId', (req, res) => {
  const { projectId } = req.params;
  const requests = filterData('materialRequests', r => r.projectId === parseInt(projectId));
  res.json(requests);
});

// Get all material requests (for managers)
router.get('/', (req, res) => {
  const { projectId, status } = req.query;
  let requests = getData('materialRequests');

  if (projectId) {
    requests = requests.filter(r => r.projectId === parseInt(projectId));
  }
  if (status) {
    requests = requests.filter(r => r.status === status);
  }

  res.json(requests);
});

// Submit material request
router.post('/', (req, res) => {
  try {
    const { projectId, materialName, quantity, unit, purpose, engineerId } = req.body;

    // Validation
    if (!projectId || !materialName || quantity === undefined || !purpose) {
      return res.status(400).json({ error: 'Missing required fields: projectId, materialName, quantity, and purpose are required' });
    }

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Invalid quantity. Must be a positive number' });
    }

    const request = addData('materialRequests', {
      projectId: parseInt(projectId),
      materialName: materialName.trim(), // Free text
      quantity: qty,
      unit: (unit || '').trim(), // Free text unit
      purpose: purpose.trim(), // Free text
      engineerId: parseInt(engineerId) || 3,
      status: 'pending',
      createdAt: new Date().toISOString(),
      approvedAt: null,
      approvedBy: null,
      remarks: null,
    });

    res.status(201).json(request);
  } catch (error) {
    console.error('Error submitting material request:', error);
    res.status(500).json({ error: 'Failed to submit material request. Please try again.' });
  }
});

// Approve or reject material request (Manager only)
router.patch('/:id/approve', (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks, managerId } = req.body;

    if (!status || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be approved or rejected' });
    }

    const request = findData('materialRequests', r => r.id === parseInt(id));
    if (!request) {
      return res.status(404).json({ error: 'Material request not found' });
    }

    const updated = updateData('materialRequests', parseInt(id), {
      status,
      remarks: remarks ? remarks.trim() : null,
      approvedBy: parseInt(managerId) || 2,
      approvedAt: new Date().toISOString(),
    });

    res.json(updated);
  } catch (error) {
    console.error('Error approving material request:', error);
    res.status(500).json({ error: 'Failed to update material request. Please try again.' });
  }
});

// Get single material request
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const request = findData('materialRequests', r => r.id === parseInt(id));
    if (!request) {
      return res.status(404).json({ error: 'Material request not found' });
    }
    res.json(request);
  } catch (error) {
    console.error('Error fetching material request:', error);
    res.status(500).json({ error: 'Failed to fetch material request' });
  }
});

export default router;

