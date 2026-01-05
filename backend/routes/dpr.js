import express from 'express';
import multer from 'multer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getData, addData, findData, filterData, addWorkType, getWorkTypes, updateData } from '../db/init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for PDF uploads
const uploadsDir = path.join(__dirname, '../uploads');
// Ensure uploads directory exists
fs.mkdir(uploadsDir, { recursive: true }).catch(console.error);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `dpr-${uniqueSuffix}.pdf`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper function to generate AI summary (non-blocking)
async function generateAISummary(dprData) {
  try {
    // Simulate AI summary generation
    // In production, this would call OpenAI API or similar
    const summary = `Summary: ${dprData.workType} work was performed on ${dprData.date}. ${dprData.workDescription.substring(0, 100)}... Progress notes: ${dprData.progressNotes || 'None'}`;
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return summary;
  } catch (error) {
    console.error('Error generating AI summary:', error);
    return null; // Return null if AI fails - DPR still saved
  }
}

// Get DPRs for a project
router.get('/project/:projectId', (req, res) => {
  try {
    const { projectId } = req.params;
    const dprs = filterData('dprs', d => d.projectId === parseInt(projectId));
    res.json(dprs);
  } catch (error) {
    console.error('Error fetching DPRs:', error);
    res.status(500).json({ error: 'Failed to fetch DPRs' });
  }
});

// Get DPR for a specific date
router.get('/project/:projectId/date/:date', (req, res) => {
  try {
    const { projectId, date } = req.params;
    const dpr = findData('dprs', d => 
      d.projectId === parseInt(projectId) && d.date === date
    );
    res.json(dpr || null);
  } catch (error) {
    console.error('Error fetching DPR:', error);
    res.status(500).json({ error: 'Failed to fetch DPR' });
  }
});

// Get work types
router.get('/work-types', (req, res) => {
  try {
    res.json(getWorkTypes());
  } catch (error) {
    console.error('Error fetching work types:', error);
    res.status(500).json({ error: 'Failed to fetch work types' });
  }
});

// Submit DPR with PDF upload
router.post('/', upload.single('pdf'), async (req, res) => {
  try {
    // Check if PDF file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'PDF file is required' });
    }

    const { projectId, workType, customWorkType, latitude, longitude, engineerId, workDescription, progressNotes } = req.body;

    // Validation
    if (!projectId || !workType || !workDescription) {
      // Delete uploaded file if validation fails
      if (req.file) {
        fs.unlink(req.file.path).catch(console.error);
      }
      return res.status(400).json({ error: 'Missing required fields: projectId, workType, and workDescription are required' });
    }

    // Auto-generate date and time on backend
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().slice(0, 5);

    // Handle custom work type
    let finalWorkType = workType;
    if (workType === 'other' && customWorkType) {
      finalWorkType = customWorkType;
      // Add to work types list for future use
      addWorkType(customWorkType);
    }

    // Check if DPR already exists for this date and project
    const existing = findData('dprs', d => 
      d.projectId === parseInt(projectId) && d.date === date
    );

    if (existing) {
      // Delete uploaded file if DPR already exists
      if (req.file) {
        fs.unlink(req.file.path).catch(console.error);
      }
      return res.status(400).json({ error: 'DPR already submitted for this date' });
    }

    // Generate PDF URL (absolute path)
    const pdfUrl = `${req.protocol}://${req.get('host')}/api/dpr/files/${req.file.filename}`;

    const dprData = {
      projectId: parseInt(projectId),
      date, // Auto-generated
      time, // Auto-generated
      workType: finalWorkType,
      pdfUrl, // PDF file URL
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      engineerId: parseInt(engineerId) || 3,
      workDescription: workDescription || '',
      progressNotes: progressNotes || '',
      createdAt: new Date().toISOString(),
      status: 'submitted',
      aiSummary: null, // Will be populated asynchronously
    };

    const dpr = addData('dprs', dprData);

    // Generate AI summary asynchronously (non-blocking)
    generateAISummary(dprData).then(summary => {
      if (summary && dpr.id) {
        // Update DPR with AI summary
        updateData('dprs', dpr.id, { aiSummary: summary });
        console.log('AI Summary generated for DPR:', dpr.id);
      }
    }).catch(error => {
      console.error('Failed to generate AI summary (non-critical):', error);
      // DPR is still saved even if AI summary fails
    });

    res.status(201).json(dpr);
  } catch (error) {
    console.error('Error submitting DPR:', error);
    // Delete uploaded file on error
    if (req.file) {
      fs.unlink(req.file.path).catch(console.error);
    }
    res.status(500).json({ error: 'Failed to submit DPR. Please try again.' });
  }
});

// Serve PDF files
router.get('/files/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);
    
    // Security check: ensure filename doesn't contain path traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    res.sendFile(filePath, (err) => {
      if (err) {
        console.error('Error serving PDF file:', err);
        res.status(404).json({ error: 'PDF file not found' });
      }
    });
  } catch (error) {
    console.error('Error serving PDF:', error);
    res.status(500).json({ error: 'Failed to serve PDF file' });
  }
});

// Get all DPRs
router.get('/', (req, res) => {
  try {
    const { projectId, engineerId } = req.query;
    let dprs = getData('dprs');

    if (projectId) {
      dprs = dprs.filter(d => d.projectId === parseInt(projectId));
    }
    if (engineerId) {
      dprs = dprs.filter(d => d.engineerId === parseInt(engineerId));
    }

    res.json(dprs);
  } catch (error) {
    console.error('Error fetching DPRs:', error);
    res.status(500).json({ error: 'Failed to fetch DPRs' });
  }
});

export default router;
