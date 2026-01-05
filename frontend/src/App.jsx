import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import RoleSelector from './components/RoleSelector';
import ProjectList from './pages/ProjectList';
import ProjectDetails from './pages/ProjectDetails';
import { getCurrentUser } from './utils/auth';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  const handleLogin = (selectedUser) => {
    setUser(selectedUser);
    localStorage.setItem('currentUser', JSON.stringify(selectedUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  const handleCreateProject = () => {
    // TODO: Implement project creation modal/page
    alert('Project creation feature coming soon');
  };

  if (loading) {
    return (
      <ThemeProvider>
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
          <div className="text-gray-600 dark:text-gray-300">Loading...</div>
        </div>
      </ThemeProvider>
    );
  }

  if (!user) {
    return (
      <ThemeProvider>
        <RoleSelector onLogin={handleLogin} />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <Routes>
        <Route
          path="/"
          element={<ProjectList user={user} onLogout={handleLogout} onCreateProject={handleCreateProject} />}
        />
        <Route
          path="/project/:projectId"
          element={<ProjectDetails user={user} onLogout={handleLogout} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;

