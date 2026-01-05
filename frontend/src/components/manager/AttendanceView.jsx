import { useState, useEffect } from 'react';
import { attendanceAPI } from '../../utils/api';

function AttendanceView({ projectId }) {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      loadAttendance();
    }
  }, [projectId]);

  const loadAttendance = async () => {
    try {
      setLoading(true);
      const data = await attendanceAPI.get(projectId);
      setAttendance(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (error) {
      console.error('Error loading attendance:', error);
      // Don't crash - just show empty state
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-gray-500">Loading attendance...</div>;
  }

  return (
    <div className="space-y-3">
      {attendance.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="mt-2 text-sm text-gray-500">No attendance records</p>
          <p className="mt-1 text-xs text-gray-400">Attendance records will appear here</p>
        </div>
      ) : (
        attendance.map((record) => (
          <div key={record.id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium text-gray-900">{record.date}</p>
                  <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">Marked</span>
                </div>
                <p className="text-sm text-gray-600">Time: {record.time}</p>
                <p className="text-sm text-gray-600">Labour Count: {record.labourCount}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Location: {record.latitude?.toFixed(4)}, {record.longitude?.toFixed(4)}
                </p>
              </div>
              <span className="text-xs text-gray-500 ml-4">
                {new Date(record.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default AttendanceView;

