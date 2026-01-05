import { useState, useEffect } from 'react';
import { projectAPI, aqiAPI } from '../utils/api';
import AttendanceForm from '../components/engineer/AttendanceForm';
import DPRForm from '../components/engineer/DPRForm';
import MaterialRequestForm from '../components/engineer/MaterialRequestForm';
import AQIDisplay from '../components/AQIDisplay';
import OfflineIndicator from '../components/OfflineIndicator';
import { initDB } from '../utils/indexedDB';
import { setupOfflineSync } from '../utils/offlineSync';

function EngineerDashboard({ user, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState('attendance');
  const [aqiData, setAqiData] = useState(null);

  useEffect(() => {
    // Initialize IndexedDB
    initDB().then(() => {
      setupOfflineSync();
    });

    // Load projects
    projectAPI.getAll({ engineerId: user.id })
      .then(setProjects)
      .catch(console.error);

    // Get user's location for AQI
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          aqiAPI.get(latitude, longitude)
            .then(setAqiData)
            .catch(console.error);
        },
        (error) => console.error('Geolocation error:', error)
      );
    }
  }, [user.id]);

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

  if (!selectedProject) {
    setSelectedProject(projects[0]);
    return null;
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
              <p className="text-sm text-gray-600">{user.name} - Site Engineer</p>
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
            value={selectedProject.id}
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

        {/* AQI Display */}
        {aqiData && (
          <div className="mb-6">
            <AQIDisplay data={aqiData} />
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              {['attendance', 'dpr', 'material'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-4 text-sm font-medium border-b-2 ${
                    activeTab === tab
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab === 'attendance' && 'Attendance'}
                  {tab === 'dpr' && 'Daily Progress Report'}
                  {tab === 'material' && 'Material Request'}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'attendance' && (
              <AttendanceForm project={selectedProject} engineerId={user.id} />
            )}
            {activeTab === 'dpr' && (
              <DPRForm project={selectedProject} engineerId={user.id} />
            )}
            {activeTab === 'material' && (
              <MaterialRequestForm project={selectedProject} engineerId={user.id} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EngineerDashboard;

