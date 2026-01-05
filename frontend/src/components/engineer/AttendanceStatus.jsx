import { useState, useEffect } from 'react';
import { attendanceAPI, isOnline } from '../../utils/api';
import { getByIndex } from '../../utils/indexedDB';

function AttendanceStatus({ projectId }) {
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      checkAttendance();
      // Check every minute
      const interval = setInterval(checkAttendance, 60000);
      return () => clearInterval(interval);
    }
  }, [projectId]);

  const checkAttendance = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      if (isOnline()) {
        const existing = await attendanceAPI.getByDate(projectId, today);
        setAttendance(existing);
      } else {
        const records = await getByIndex('attendance', 'date', today);
        const projectRecord = records.find(r => r.projectId === projectId);
        setAttendance(projectRecord || null);
      }
    } catch (error) {
      console.error('Error checking attendance:', error);
      // Don't crash - just log the error
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null;
  }

  if (!attendance) {
    const today = new Date();
    const dateStr = today.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const hour = today.getHours();
    const canMark = hour >= 7 && hour < 10;

    return (
      <div className={`rounded-xl p-5 mb-6 border ${
        canMark 
          ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' 
          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
      }`}>
        <div className="flex items-start">
          <div className="flex-shrink-0">
            {canMark ? (
              <svg className="h-6 w-6 text-yellow-600 dark:text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="h-6 w-6 text-gray-400 dark:text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          <div className="ml-4 flex-1">
            <h3 className={`text-sm font-semibold ${
              canMark ? 'text-yellow-800 dark:text-yellow-300' : 'text-gray-800 dark:text-gray-200'
            }`}>
              Attendance not recorded for today ({dateStr})
            </h3>
            {canMark ? (
              <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1.5">
                You can mark attendance now (7 AM - 10 AM window)
              </p>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5">
                Attendance can only be marked between 7 AM and 10 AM
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default AttendanceStatus;

