import { useState, useEffect } from 'react';
import { attendanceAPI, isOnline } from '../../utils/api';
import { addToDB, getByIndex } from '../../utils/indexedDB';

function AttendanceForm({ project, engineerId }) {
  const [labourCount, setLabourCount] = useState('');
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [existingAttendance, setExistingAttendance] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Check if attendance already marked for today
    const checkExisting = async () => {
      try {
        setChecking(true);
        const today = new Date().toISOString().split('T')[0];
        if (isOnline()) {
          const existing = await attendanceAPI.getByDate(project.id, today);
          setExistingAttendance(existing);
        } else {
          // Check in IndexedDB
          const records = await getByIndex('attendance', 'date', today);
          const projectRecord = records.find(r => r.projectId === project.id);
          setExistingAttendance(projectRecord || null);
        }
      } catch (error) {
        console.error('Error checking existing attendance:', error);
        // Don't crash - just log the error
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
            setLocationError('Geolocation is not supported by your browser');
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
              setLocationError('Failed to get location. Please enable location services.');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!project?.id) {
      setStatus({ type: 'error', message: 'Invalid project' });
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      // Validate labour count
      const count = parseInt(labourCount);
      if (isNaN(count) || count < 0) {
        setStatus({ type: 'error', message: 'Please enter a valid labour count' });
        setLoading(false);
        return;
      }

      // Check current time window (7 AM to 10 AM)
      const now = new Date();
      const hour = now.getHours();
      if (hour < 7 || hour >= 10) {
        setStatus({ type: 'error', message: 'Attendance can only be marked between 7 AM and 10 AM' });
        setLoading(false);
        return;
      }

      // Location is required
      if (!location) {
        setStatus({ type: 'error', message: 'Location is required. Please enable location services and try again.' });
        setLoading(false);
        return;
      }

      // Date and time will be auto-generated on backend
      const attendanceData = {
        projectId: project.id,
        latitude: location.latitude,
        longitude: location.longitude,
        labourCount: count,
        engineerId: engineerId || 3,
      };

      if (isOnline()) {
        try {
          const result = await attendanceAPI.submit(attendanceData);
          setStatus({ type: 'success', message: 'Attendance marked successfully!' });
          setExistingAttendance(result);
          setLabourCount('');
        } catch (apiError) {
          console.error('API Error:', apiError);
          setStatus({ type: 'error', message: apiError.message || 'Failed to submit attendance. Please try again.' });
        }
      } else {
        // Save to IndexedDB
        try {
          await addToDB('attendance', attendanceData);
          setStatus({ type: 'success', message: 'Attendance saved offline. Will sync when connection is restored.' });
          setExistingAttendance(attendanceData);
          setLabourCount('');
        } catch (dbError) {
          console.error('IndexedDB Error:', dbError);
          setStatus({ type: 'error', message: 'Failed to save attendance offline. Please try again.' });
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
        <div className="text-center text-gray-500 dark:text-gray-400">Checking attendance status...</div>
      </div>
    );
  }

  if (existingAttendance) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-green-500 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-semibold text-green-800 dark:text-green-300">Attendance Already Marked</h3>
              <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                Attendance for {existingAttendance.date || 'today'} has been marked at {existingAttendance.time || 'N/A'}
              </p>
              {existingAttendance.labourCount && (
                <p className="text-sm text-green-700 dark:text-green-400 mt-1">Labour Count: {existingAttendance.labourCount}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Mark Attendance</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Record daily attendance for this project</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            <strong>Note:</strong> Date and time will be automatically recorded by the system.
          </p>
          <p className="text-xs text-blue-700 dark:text-blue-400 mt-1.5">
            Attendance can only be marked between 7:00 AM and 9:59 AM
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Total Labour Count <span className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            type="number"
            value={labourCount}
            onChange={(e) => setLabourCount(e.target.value)}
            min="0"
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 transition-colors"
            placeholder="Enter total number of labourers"
            required
            disabled={loading}
          />
        </div>

        {locationError ? (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-sm text-red-800 dark:text-red-300">{locationError}</p>
            <button
              type="button"
              onClick={() => {
                setLocationError(null);
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition(
                    (position) => {
                      setLocation({
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                      });
                    },
                    (error) => setLocationError('Failed to get location. Please enable location services.')
                  );
                }
              }}
              className="mt-3 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium transition-colors"
            >
              Retry Location
            </button>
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
          disabled={loading || !location || !labourCount}
          className="w-full bg-primary-600 dark:bg-primary-500 text-white py-3 px-4 rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm transition-colors"
        >
          {loading ? 'Saving attendance...' : 'Mark Attendance'}
        </button>
      </form>
    </div>
  );
}

export default AttendanceForm;
