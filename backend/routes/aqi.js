import express from 'express';
import { findData } from '../db/init.js';

const router = express.Router();

// Cache for AQI data (key: projectId, value: { aqi, category, lastUpdated })
const aqiCache = new Map();

// Helper function to fetch AQI from OpenAQ API
async function fetchAQIFromAPI(latitude, longitude) {
  try {
    // Use OpenAQ API (free, no API key required for basic usage)
    // Using the locations endpoint with coordinates
    const radius = 10000; // 10km radius
    const url = `https://api.openaq.org/v2/locations?coordinates=${latitude},${longitude}&radius=${radius}&limit=1`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`OpenAQ API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const location = data.results[0];
      // Get the latest measurements
      if (location.parameters && location.parameters.length > 0) {
        // Find PM2.5 or PM10 value
        let pm25 = null;
        let pm10 = null;
        
        for (const param of location.parameters) {
          if (param.parameter === 'pm25' && param.lastValue !== null) {
            pm25 = param.lastValue;
          }
          if (param.parameter === 'pm10' && param.lastValue !== null) {
            pm10 = param.lastValue;
          }
        }

        // Calculate AQI from PM2.5 (US AQI scale)
        let aqi = null;
        if (pm25 !== null) {
          // US AQI calculation for PM2.5
          if (pm25 <= 12) {
            aqi = Math.round((50 / 12) * pm25);
          } else if (pm25 <= 35.4) {
            aqi = Math.round(((100 - 51) / (35.4 - 12)) * (pm25 - 12) + 51);
          } else if (pm25 <= 55.4) {
            aqi = Math.round(((150 - 101) / (55.4 - 35.4)) * (pm25 - 35.4) + 101);
          } else if (pm25 <= 150.4) {
            aqi = Math.round(((200 - 151) / (150.4 - 55.4)) * (pm25 - 55.4) + 151);
          } else if (pm25 <= 250.4) {
            aqi = Math.round(((300 - 201) / (250.4 - 150.4)) * (pm25 - 150.4) + 201);
          } else {
            aqi = Math.round(((400 - 301) / (350.4 - 250.4)) * (pm25 - 250.4) + 301);
          }
        } else if (pm10 !== null) {
          // Fallback to PM10 if PM2.5 not available
          if (pm10 <= 54) {
            aqi = Math.round((50 / 54) * pm10);
          } else if (pm10 <= 154) {
            aqi = Math.round(((100 - 51) / (154 - 54)) * (pm10 - 54) + 51);
          } else if (pm10 <= 254) {
            aqi = Math.round(((150 - 101) / (254 - 154)) * (pm10 - 154) + 101);
          } else {
            aqi = Math.round(((200 - 151) / (354 - 254)) * (pm10 - 254) + 151);
          }
        }

        if (aqi !== null) {
          let category = 'Good';
          if (aqi > 150) category = 'Unhealthy';
          else if (aqi > 100) category = 'Unhealthy for Sensitive Groups';
          else if (aqi > 50) category = 'Moderate';
          
          return { aqi, category };
        }
      }
    }

    // Fallback: return null if no data found
    return null;
  } catch (error) {
    console.error('Error fetching AQI from API:', error);
    return null;
  }
}

// Get AQI for a project (uses project's GPS coordinates)
router.get('/project/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const project = findData('projects', p => p.id === parseInt(projectId));
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (!project.latitude || !project.longitude) {
      return res.status(400).json({ error: 'Project coordinates not available' });
    }

    // Check cache (valid for 1 hour)
    const cached = aqiCache.get(parseInt(projectId));
    const now = new Date();
    if (cached) {
      const cacheAge = (now - new Date(cached.lastUpdated)) / 1000 / 60; // minutes
      if (cacheAge < 60) {
        return res.json(cached);
      }
    }

    // Fetch new AQI data using project coordinates
    const aqiResult = await fetchAQIFromAPI(project.latitude, project.longitude);
    
    let aqiData;
    if (aqiResult) {
      aqiData = {
        aqi: aqiResult.aqi,
        category: aqiResult.category,
        latitude: project.latitude,
        longitude: project.longitude,
        lastUpdated: now.toISOString(),
      };
    } else {
      // Fallback: use moderate values if API fails
      aqiData = {
        aqi: 75,
        category: 'Moderate',
        latitude: project.latitude,
        longitude: project.longitude,
        lastUpdated: now.toISOString(),
        note: 'AQI data unavailable, showing default value',
      };
    }

    // Update cache
    aqiCache.set(parseInt(projectId), aqiData);

    res.json(aqiData);
  } catch (error) {
    console.error('Error fetching AQI:', error);
    res.status(500).json({ error: 'Failed to fetch AQI data' });
  }
});

// Force refresh AQI for a project
router.post('/project/:projectId/refresh', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const project = findData('projects', p => p.id === parseInt(projectId));
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (!project.latitude || !project.longitude) {
      return res.status(400).json({ error: 'Project coordinates not available' });
    }

    // Clear cache and fetch new data
    aqiCache.delete(parseInt(projectId));

    // Fetch fresh AQI data
    const aqiResult = await fetchAQIFromAPI(project.latitude, project.longitude);
    
    let aqiData;
    if (aqiResult) {
      aqiData = {
        aqi: aqiResult.aqi,
        category: aqiResult.category,
        latitude: project.latitude,
        longitude: project.longitude,
        lastUpdated: new Date().toISOString(),
      };
    } else {
      // Fallback: use moderate values if API fails
      aqiData = {
        aqi: 75,
        category: 'Moderate',
        latitude: project.latitude,
        longitude: project.longitude,
        lastUpdated: new Date().toISOString(),
        note: 'AQI data unavailable, showing default value',
      };
    }

    aqiCache.set(parseInt(projectId), aqiData);

    res.json(aqiData);
  } catch (error) {
    console.error('Error refreshing AQI:', error);
    res.status(500).json({ error: 'Failed to refresh AQI data' });
  }
});

export default router;

