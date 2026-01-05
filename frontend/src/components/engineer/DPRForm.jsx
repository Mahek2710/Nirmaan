import { useState, useEffect } from 'react';
import { dprAPI, isOnline } from '../../utils/api';
import { addToDB, getByIndex } from '../../utils/indexedDB';
import DPRList from './DPRList';

function DPRForm({ project, engineerId, onSubmitted }) {
  const [workType, setWorkType] = useState('');
  const [customWorkType, setCustomWorkType] = useState('');
  const [workTypes, setWorkTypes] = useState([]);
  const [workDescription, setWorkDescription] = useState('');
  const [progressNotes, setProgressNotes] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfError, setPdfError] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [existingDPR, setExistingDPR] = useState(null);
  const [checking, setChecking] = useState(true);
  const [dprRefreshKey, setDprRefreshKey] = useState(0);

  useEffect(() => {
    // Load work types
    const loadWorkTypes = async () => {
      try {
        const types = await dprAPI.getWorkTypes();
        setWorkTypes(types);
      } catch (error) {
        console.error('Error loading work types:', error);
        // Fallback to default types
        setWorkTypes(['slab', 'brickwork', 'electrical', 'non-noisy']);
      }
    };
    loadWorkTypes();

    // Check if DPR already submitted for today
    const checkExisting = async () => {
      try {
        setChecking(true);
        const today = new Date().toISOString().split('T')[0];
        if (isOnline()) {
          const existing = await dprAPI.getByDate(project.id, today);
          setExistingDPR(existing);
        } else {
          // Check in IndexedDB
          const records = await getByIndex('dprs', 'date', today);
          const projectRecord = records.find(r => r.projectId === project.id);
          setExistingDPR(projectRecord || null);
        }
      } catch (error) {
        console.error('Error checking existing DPR:', error);
      } finally {
        setChecking(false);
      }
    };

    if (project?.id) {
      checkExisting();
    }
  }, [project?.id]);

  useEffect(() => {
    // Get current location with error handling and fallback to project coordinates
    let mounted = true;
    let timeoutId = null;
    
    const getLocation = () => {
      if (!navigator.geolocation) {
        if (mounted) {
          // Fallback to project coordinates if available
          if (project?.latitude && project?.longitude) {
            setLocation({
              latitude: project.latitude,
              longitude: project.longitude,
            });
            setLocationError('Using project location (geolocation not supported)');
          } else {
            setLocationError('Geolocation is not supported');
          }
        }
        return;
      }

      // Set a timeout for the geolocation request
      timeoutId = setTimeout(() => {
        if (mounted) {
          // Fallback to project coordinates on timeout
          if (project?.latitude && project?.longitude) {
            setLocation({
              latitude: project.latitude,
              longitude: project.longitude,
            });
            setLocationError('Using project location (geolocation timeout)');
          } else {
            setLocationError('Location request timed out. Please try again.');
          }
        }
      }, 30000); // 30 second timeout

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (mounted) {
            clearTimeout(timeoutId);
            setLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            setLocationError(null);
          }
        },
        (error) => {
          if (mounted) {
            clearTimeout(timeoutId);
            console.error('Geolocation error:', error);
            // Fallback to project coordinates on error
            if (project?.latitude && project?.longitude) {
              setLocation({
                latitude: project.latitude,
                longitude: project.longitude,
              });
              setLocationError('Using project location (geolocation failed)');
            } else {
              setLocationError('Failed to get location');
            }
          }
        },
        { timeout: 30000, enableHighAccuracy: false, maximumAge: 60000 }
      );
    };

    getLocation();

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [project?.latitude, project?.longitude]);

  const handlePdfChange = (e) => {
    const file = e.target.files[0];
    setPdfError(null);
    
    if (!file) {
      setPdfFile(null);
      return;
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      setPdfError('Only PDF files are allowed');
      setPdfFile(null);
      e.target.value = '';
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setPdfError('PDF file size must be less than 10MB');
      setPdfFile(null);
      e.target.value = '';
      return;
    }

    setPdfFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!project?.id) {
      setStatus({ type: 'error', message: 'Invalid project' });
      return;
    }

    setLoading(true);
    setStatus(null);
    setPdfError(null);

    try {
      if (!workType) {
        setStatus({ type: 'error', message: 'Work type is required' });
        setLoading(false);
        return;
      }

      if (workType === 'other' && !customWorkType) {
        setStatus({ type: 'error', message: 'Please specify custom work type' });
        setLoading(false);
        return;
      }

      if (!workDescription || workDescription.trim() === '') {
        setStatus({ type: 'error', message: 'Work description is required' });
        setLoading(false);
        return;
      }

      if (!pdfFile) {
        setStatus({ type: 'error', message: 'PDF file is required' });
        setLoading(false);
        return;
      }

      // Date, time, and GPS will be auto-generated on backend
      const dprData = {
        projectId: project.id,
        workType,
        customWorkType: workType === 'other' ? customWorkType : null,
        latitude: location?.latitude || null,
        longitude: location?.longitude || null,
        engineerId: engineerId || 3,
        workDescription: workDescription.trim(),
        progressNotes: progressNotes.trim(),
      };

      if (isOnline()) {
        try {
          // Create FormData for file upload
          const formData = new FormData();
          formData.append('pdf', pdfFile);
          Object.keys(dprData).forEach(key => {
            formData.append(key, dprData[key]);
          });

          const submitted = await dprAPI.submit(formData);
          setStatus({ type: 'success', message: 'DPR submitted successfully! PDF uploaded and AI summary is being generated.' });
          // Reload the submitted DPR to get the full data with date
          const today = new Date().toISOString().split('T')[0];
          const existing = await dprAPI.getByDate(project.id, today);
          setExistingDPR(existing);
          setWorkType('');
          setCustomWorkType('');
          setWorkDescription('');
          setProgressNotes('');
          setPdfFile(null);
          // Reset file input
          const fileInput = document.querySelector('input[type="file"]');
          if (fileInput) fileInput.value = '';
          // Refresh DPR list
          setDprRefreshKey(prev => prev + 1);
          // Notify parent to refresh DPR list
          if (onSubmitted) {
            setTimeout(() => onSubmitted(), 500);
          }
        } catch (apiError) {
          console.error('API Error:', apiError);
          setStatus({ type: 'error', message: apiError.message || 'Failed to submit DPR. Please try again.' });
        }
      } else {
        // Save to IndexedDB (without PDF for offline)
        try {
          await addToDB('dprs', { ...dprData, pdfFile: null, offlinePdf: true });
          setStatus({ type: 'success', message: 'DPR saved offline. PDF will be uploaded when connection is restored.' });
          setExistingDPR(dprData);
          setWorkType('');
          setCustomWorkType('');
          setWorkDescription('');
          setProgressNotes('');
          setPdfFile(null);
        } catch (dbError) {
          console.error('IndexedDB Error:', dbError);
          setStatus({ type: 'error', message: 'Failed to save DPR offline. Please try again.' });
        }
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      setStatus({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="text-center text-gray-500 dark:text-gray-400">Checking DPR status...</div>
      </div>
    );
  }

  if (existingDPR) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-green-500 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-semibold text-green-800 dark:text-green-300">DPR Already Submitted</h3>
                <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                  DPR for {existingDPR.date || 'today'} has been submitted
                </p>
                {existingDPR.workType && (
                  <p className="text-sm text-green-700 dark:text-green-400 mt-1">Work Type: {existingDPR.workType}</p>
                )}
                {existingDPR.pdfUrl && (
                  <a 
                    href={existingDPR.pdfUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 mt-2 inline-block font-medium transition-colors"
                  >
                    View PDF →
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
        <DPRList projectId={project.id} refreshKey={dprRefreshKey} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Submit Daily Progress Report</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Report daily work progress for this project</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>Note:</strong> Date, time, and GPS location will be automatically recorded. Please upload a PDF file for your DPR.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload PDF <span className="text-red-500">*</span>
            </label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handlePdfChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 dark:file:bg-primary-900/30 file:text-primary-700 dark:file:text-primary-400 hover:file:bg-primary-100 dark:hover:file:bg-primary-900/50 transition-colors"
              required
              disabled={loading}
            />
            {pdfError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{pdfError}</p>
            )}
            {pdfFile && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                Selected: {pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Work Type <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <select
              value={workType}
              onChange={(e) => setWorkType(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-colors"
              required
              disabled={loading}
            >
              <option value="">Select work type</option>
              {workTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
              <option value="other">Other</option>
            </select>
            {workType === 'other' && (
              <input
                type="text"
                value={customWorkType}
                onChange={(e) => setCustomWorkType(e.target.value)}
                placeholder="Enter custom work type"
                className="w-full mt-3 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-colors"
                required
                disabled={loading}
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Work Description <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <textarea
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-colors"
              placeholder="Describe the work performed today..."
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Progress Notes
            </label>
            <textarea
              value={progressNotes}
              onChange={(e) => setProgressNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-colors"
              placeholder="Additional progress notes (optional)..."
              disabled={loading}
            />
          </div>

          {locationError ? (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-300">Location: {locationError}</p>
            </div>
          ) : location ? (
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-medium">Location:</span> {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </p>
            </div>
          ) : (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-300">Getting location...</p>
            </div>
          )}

          {status && (
            <div className={`rounded-lg p-4 border ${
              status.type === 'success' 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            }`}>
              <p className={`text-sm ${
                status.type === 'success' 
                  ? 'text-green-800 dark:text-green-300' 
                  : 'text-red-800 dark:text-red-300'
              }`}>
                {status.message}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !workType || !workDescription.trim()}
            className="w-full bg-primary-600 dark:bg-primary-500 text-white py-3 px-4 rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm transition-colors"
          >
            {loading ? 'Generating PDF...' : 'Submit DPR'}
          </button>
        </form>
      </div>
      
      {/* DPR List - Show all submitted DPRs */}
      <DPRList projectId={project.id} refreshKey={dprRefreshKey} />
    </div>
  );
}

export default DPRForm;
