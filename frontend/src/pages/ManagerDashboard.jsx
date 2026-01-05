import { useState, useEffect } from 'react';
import { projectAPI, attendanceAPI, dprAPI, materialAPI } from '../utils/api';
import OfflineIndicator from '../components/OfflineIndicator';

function ManagerDashboard({ user, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [attendance, setAttendance] = useState([]);
  const [dprs, setDprs] = useState([]);
  const [materialRequests, setMaterialRequests] = useState([]);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadProjectData();
    }
  }, [selectedProject]);

  const loadProjects = async () => {
    try {
      const data = await projectAPI.getAll({ managerId: user.id });
      setProjects(data);
      if (data.length > 0 && !selectedProject) {
        setSelectedProject(data[0]);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadProjectData = async () => {
    if (!selectedProject) return;

    try {
      const [attendanceData, dprsData, requestsData] = await Promise.all([
        attendanceAPI.get(selectedProject.id),
        dprAPI.get(selectedProject.id),
        materialAPI.get(selectedProject.id),
      ]);

      setAttendance(attendanceData);
      setDprs(dprsData);
      setMaterialRequests(requestsData);
    } catch (error) {
      console.error('Error loading project data:', error);
    }
  };

  const handleApproveRequest = async (requestId, status, remarks) => {
    try {
      await materialAPI.approve(requestId, {
        status,
        remarks,
        managerId: user.id,
      });
      loadProjectData();
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Failed to update request: ' + error.message);
    }
  };

  const getAlerts = () => {
    if (!selectedProject) return [];

    const alerts = [];
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance.find(a => a.date === today);
    const todayDPR = dprs.find(d => d.date === today);
    const pendingRequests = materialRequests.filter(r => r.status === 'pending');

    if (!todayAttendance) {
      alerts.push({ type: 'warning', message: 'Attendance not marked for today' });
    }
    if (!todayDPR) {
      alerts.push({ type: 'warning', message: 'DPR not submitted for today' });
    }
    if (pendingRequests.length > 0) {
      alerts.push({ type: 'info', message: `${pendingRequests.length} material request(s) pending approval` });
    }

    return alerts;
  };

  if (projects.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <OfflineIndicator />
        <div className="p-4">
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <p className="text-gray-600">No projects assigned</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <OfflineIndicator />

      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-gray-900">NIRMAAN</h1>
              <p className="text-sm text-gray-600">{user.name} - Project Manager</p>
            </div>
            <button
              onClick={onLogout}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Project Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Project
          </label>
          <select
            value={selectedProject?.id || ''}
            onChange={(e) => {
              const project = projects.find(p => p.id === parseInt(e.target.value));
              setSelectedProject(project);
            }}
            className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        {/* Alerts */}
        {getAlerts().length > 0 && (
          <div className="mb-6 space-y-2">
            {getAlerts().map((alert, index) => (
              <div
                key={index}
                className={`rounded-lg p-4 ${
                  alert.type === 'warning' ? 'bg-yellow-50 border border-yellow-200' :
                  alert.type === 'info' ? 'bg-blue-50 border border-blue-200' :
                  'bg-gray-50 border border-gray-200'
                }`}
              >
                <p className={`text-sm ${
                  alert.type === 'warning' ? 'text-yellow-800' :
                  alert.type === 'info' ? 'text-blue-800' :
                  'text-gray-800'
                }`}>
                  {alert.message}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              {['overview', 'attendance', 'dpr', 'material'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-4 text-sm font-medium border-b-2 ${
                    activeTab === tab
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab === 'overview' && 'Overview'}
                  {tab === 'attendance' && 'Attendance'}
                  {tab === 'dpr' && 'Daily Progress Reports'}
                  {tab === 'material' && 'Material Requests'}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Attendance Records</h3>
                  <p className="text-2xl font-bold text-gray-900">{attendance.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">DPR Submissions</h3>
                  <p className="text-2xl font-bold text-gray-900">{dprs.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Pending Requests</h3>
                  <p className="text-2xl font-bold text-gray-900">
                    {materialRequests.filter(r => r.status === 'pending').length}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="space-y-3">
                {attendance.length === 0 ? (
                  <p className="text-gray-500">No attendance records</p>
                ) : (
                  attendance.map((record) => (
                    <div key={record.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">{record.date}</p>
                          <p className="text-sm text-gray-600">Time: {record.time}</p>
                          <p className="text-sm text-gray-600">Labour Count: {record.labourCount}</p>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(record.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'dpr' && (
              <div className="space-y-3">
                {dprs.length === 0 ? (
                  <p className="text-gray-500">No DPR submissions</p>
                ) : (
                  dprs.map((dpr) => (
                    <div key={dpr.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-gray-900">{dpr.date}</p>
                          <p className="text-sm text-gray-600 capitalize">Work Type: {dpr.workType}</p>
                          {dpr.remarks && (
                            <p className="text-sm text-gray-600 mt-1">Remarks: {dpr.remarks}</p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(dpr.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {dpr.photoUrl && (
                        <img src={dpr.photoUrl} alt="DPR" className="mt-2 max-w-xs rounded-lg border border-gray-300" />
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'material' && (
              <div className="space-y-3">
                {materialRequests.length === 0 ? (
                  <p className="text-gray-500">No material requests</p>
                ) : (
                  materialRequests.map((request) => (
                    <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900">{request.materialName}</h4>
                          <p className="text-sm text-gray-600">Quantity: {request.quantity}</p>
                          <p className="text-sm text-gray-700 mt-1">{request.purpose}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          request.status === 'approved' ? 'bg-green-100 text-green-800' :
                          request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {request.status}
                        </span>
                      </div>
                      {request.remarks && (
                        <p className="text-sm text-gray-600 italic mb-3">Remarks: {request.remarks}</p>
                      )}
                      {request.status === 'pending' && (
                        <div className="flex space-x-2 mt-3">
                          <button
                            onClick={() => {
                              const remarks = prompt('Enter approval remarks (optional):');
                              if (remarks !== null) {
                                handleApproveRequest(request.id, 'approved', remarks);
                              }
                            }}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const remarks = prompt('Enter rejection remarks:');
                              if (remarks) {
                                handleApproveRequest(request.id, 'rejected', remarks);
                              }
                            }}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        Submitted: {new Date(request.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerDashboard;

