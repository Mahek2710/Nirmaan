import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectAPI, aqiAPI } from '../utils/api';
import AttendanceForm from '../components/engineer/AttendanceForm';
import AttendanceStatus from '../components/engineer/AttendanceStatus';
import DPRForm from '../components/engineer/DPRForm';
import MaterialRequestForm from '../components/engineer/MaterialRequestForm';
import AttendanceView from '../components/manager/AttendanceView';
import DPRView from '../components/manager/DPRView';
import MaterialRequestView from '../components/manager/MaterialRequestView';
import AQIDisplay from '../components/AQIDisplay';
import OfflineIndicator from '../components/OfflineIndicator';
import ThemeToggle from '../components/ThemeToggle';
import { getCurrentUser } from '../utils/auth';

function ProjectDetails({ user, onLogout }) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [aqiData, setAqiData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dprRefreshKey, setDprRefreshKey] = useState(0);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  useEffect(() => {
    if (project) {
      loadAQI();
    }
  }, [project]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const data = await projectAPI.get(projectId);
      setProject(data);
    } catch (error) {
      console.error('Error loading project:', error);
      setProject(null);
    } finally {
      setLoading(false);
    }
  };

  const loadAQI = async () => {
    try {
      const data = await aqiAPI.getByProject(projectId);
      setAqiData(data);
    } catch (error) {
      console.error('Error loading AQI:', error);
      // Don't crash - just don't show AQI
      setAqiData(null);
    }
  };

  const handleRefreshAQI = async () => {
    try {
      const data = await aqiAPI.refresh(projectId);
      setAqiData(data);
    } catch (error) {
      console.error('Error refreshing AQI:', error);
      // Show error but don't crash
      alert('Failed to refresh AQI. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-600 dark:text-gray-300">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">Project not found</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-primary-600 dark:bg-primary-500 text-white rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 font-medium transition-colors"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const isEngineer = user.role === 'engineer';
  const isManager = user.role === 'manager';
  const isBuilder = user.role === 'builder';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <OfflineIndicator />
      
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">{project.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <button
                onClick={onLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="pt-24 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Tabs */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="border-b border-gray-200 dark:border-gray-700">
                  <nav className="flex -mb-px">
                    {isEngineer ? (
                      <>
                        {['attendance', 'dpr', 'material'].map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                              activeTab === tab
                                ? 'border-primary-600 dark:border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                          >
                            {tab === 'attendance' && 'Attendance'}
                            {tab === 'dpr' && 'Daily Progress Report'}
                            {tab === 'material' && 'Material Request'}
                          </button>
                        ))}
                      </>
                    ) : (
                      <>
                        {['overview', 'attendance', 'dpr', 'material'].map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                              activeTab === tab
                                ? 'border-primary-600 dark:border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                          >
                            {tab === 'overview' && 'Overview'}
                            {tab === 'attendance' && 'Attendance'}
                            {tab === 'dpr' && 'Daily Progress Reports'}
                            {tab === 'material' && 'Material Requests'}
                          </button>
                        ))}
                      </>
                    )}
                  </nav>
                </div>

                <div className="p-6">
                  {isEngineer && (
                    <>
                      {activeTab === 'attendance' && (
                        <div className="space-y-6">
                          <AttendanceStatus projectId={project.id} />
                          <AttendanceForm project={project} engineerId={user.id} />
                        </div>
                      )}
                      {activeTab === 'dpr' && (
                        <DPRForm 
                          project={project} 
                          engineerId={user.id} 
                          onSubmitted={() => setDprRefreshKey(prev => prev + 1)}
                        />
                      )}
                      {activeTab === 'material' && (
                        <MaterialRequestForm project={project} engineerId={user.id} />
                      )}
                    </>
                  )}

                  {(isManager || isBuilder) && (
                    <>
                      {activeTab === 'overview' && (
                        <div className="space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
                              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Project Status</h3>
                              <p className="text-2xl font-bold text-gray-900 dark:text-white capitalize">{project.status}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
                              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Location</h3>
                              <p className="text-sm text-gray-900 dark:text-gray-100">{project.location}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
                              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">GPS Coordinates</h3>
                              <p className="text-sm text-gray-900 dark:text-gray-100 font-mono">
                                {project.latitude?.toFixed(4)}, {project.longitude?.toFixed(4)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {activeTab === 'attendance' && (
                        <AttendanceView projectId={project.id} />
                      )}
                      {activeTab === 'dpr' && (
                        <DPRView projectId={project.id} />
                      )}
                      {activeTab === 'material' && (
                        <MaterialRequestView projectId={project.id} user={user} />
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - AQI & Summary */}
            <div className="space-y-6">
              {/* AQI Display */}
              {aqiData && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Air Quality</h2>
                    <button
                      onClick={handleRefreshAQI}
                      className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium transition-colors"
                    >
                      Refresh
                    </button>
                  </div>
                  <AQIDisplay data={aqiData} />
                </div>
              )}

              {/* Project Summary Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Summary</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Status</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                      project.status === 'active' 
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' 
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                    }`}>
                      {project.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Location</p>
                    <p className="text-sm text-gray-900 dark:text-gray-100">{project.location}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectDetails;

