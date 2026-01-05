import { useState, useEffect } from 'react';
import { projectAPI, attendanceAPI, dprAPI, materialAPI } from '../utils/api';
import OfflineIndicator from '../components/OfflineIndicator';

function BuilderDashboard({ user, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectStats, setProjectStats] = useState({});

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadProjectStats();
    }
  }, [selectedProject]);

  const loadProjects = async () => {
    try {
      const data = await projectAPI.getAll({ builderId: user.id });
      setProjects(data);
      if (data.length > 0 && !selectedProject) {
        setSelectedProject(data[0]);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadProjectStats = async () => {
    if (!selectedProject) return;

    try {
      const [attendance, dprs, materials] = await Promise.all([
        attendanceAPI.get(selectedProject.id),
        dprAPI.get(selectedProject.id),
        materialAPI.get(selectedProject.id),
      ]);

      // Calculate statistics
      const today = new Date().toISOString().split('T')[0];
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      });

      const attendanceLast7Days = attendance.filter(a => last7Days.includes(a.date)).length;
      const dprsLast7Days = dprs.filter(d => last7Days.includes(d.date)).length;
      const todayAttendance = attendance.find(a => a.date === today);
      const todayDPR = dprs.find(d => d.date === today);

      const approvedMaterials = materials.filter(m => m.status === 'approved').length;
      const totalMaterialValue = materials
        .filter(m => m.status === 'approved')
        .reduce((sum, m) => sum + (m.quantity || 0), 0);

      setProjectStats({
        totalAttendance: attendance.length,
        attendanceLast7Days,
        attendanceConsistency: attendanceLast7Days / 7,
        totalDPRs: dprs.length,
        dprsLast7Days,
        dprConsistency: dprsLast7Days / 7,
        todayAttendance: !!todayAttendance,
        todayDPR: !!todayDPR,
        totalMaterialRequests: materials.length,
        approvedMaterials,
        totalMaterialValue,
        materials,
      });
    } catch (error) {
      console.error('Error loading project stats:', error);
    }
  };

  const getConsistencyColor = (value) => {
    if (value >= 0.8) return 'text-green-600';
    if (value >= 0.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <OfflineIndicator />

      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-gray-900">NIRMAAN</h1>
              <p className="text-sm text-gray-600">{user.name} - Builder / Owner</p>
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

        {selectedProject && (
          <div className="space-y-6">
            {/* Project Info */}
            <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">{selectedProject.name}</h2>
              <p className="text-sm text-gray-600">{selectedProject.location}</p>
              <span className={`inline-block mt-2 px-3 py-1 rounded text-xs font-medium ${
                selectedProject.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                {selectedProject.status}
              </span>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Total Attendance</h3>
                <p className="text-3xl font-bold text-gray-900">{projectStats.totalAttendance || 0}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Last 7 days: {projectStats.attendanceLast7Days || 0}
                </p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Attendance Consistency</h3>
                <p className={`text-3xl font-bold ${getConsistencyColor(projectStats.attendanceConsistency || 0)}`}>
                  {((projectStats.attendanceConsistency || 0) * 100).toFixed(0)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Last 7 days</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Total DPRs</h3>
                <p className="text-3xl font-bold text-gray-900">{projectStats.totalDPRs || 0}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Last 7 days: {projectStats.dprsLast7Days || 0}
                </p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-2">DPR Consistency</h3>
                <p className={`text-3xl font-bold ${getConsistencyColor(projectStats.dprConsistency || 0)}`}>
                  {((projectStats.dprConsistency || 0) * 100).toFixed(0)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Last 7 days</p>
              </div>
            </div>

            {/* Today's Status */}
            <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-4 rounded-lg ${
                  projectStats.todayAttendance ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
                }`}>
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      projectStats.todayAttendance ? 'bg-green-500' : 'bg-yellow-500'
                    }`}>
                      {projectStats.todayAttendance ? (
                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">Attendance</p>
                      <p className="text-xs text-gray-600">
                        {projectStats.todayAttendance ? 'Marked' : 'Not marked'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className={`p-4 rounded-lg ${
                  projectStats.todayDPR ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
                }`}>
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      projectStats.todayDPR ? 'bg-green-500' : 'bg-yellow-500'
                    }`}>
                      {projectStats.todayDPR ? (
                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">DPR</p>
                      <p className="text-xs text-gray-600">
                        {projectStats.todayDPR ? 'Submitted' : 'Not submitted'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Material Usage Summary */}
            <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Material Usage Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-600">Total Requests</p>
                  <p className="text-2xl font-bold text-gray-900">{projectStats.totalMaterialRequests || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-green-600">{projectStats.approvedMaterials || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Quantity</p>
                  <p className="text-2xl font-bold text-gray-900">{projectStats.totalMaterialValue || 0}</p>
                </div>
              </div>
              {projectStats.materials && projectStats.materials.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-sm font-medium text-gray-700">Recent Material Requests</h4>
                  <div className="space-y-2">
                    {projectStats.materials.slice(0, 5).map((material) => (
                      <div key={material.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{material.materialName}</p>
                          <p className="text-xs text-gray-600">Quantity: {material.quantity}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          material.status === 'approved' ? 'bg-green-100 text-green-800' :
                          material.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {material.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BuilderDashboard;

