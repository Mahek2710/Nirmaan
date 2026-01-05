function RoleSelector({ onLogin }) {
  const roles = [
    { id: 1, name: 'Rajesh Kumar', role: 'builder', description: 'View all projects and high-level metrics' },
    { id: 2, name: 'Priya Sharma', role: 'manager', description: 'Manage projects and approve requests' },
    { id: 3, name: 'Amit Singh', role: 'engineer', description: 'Field operations and daily reporting' },
  ];

  const handleSelect = async (user) => {
    try {
      // In production, this would call the actual login API
      // For now, we'll use the mock user data
      onLogin(user);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4 transition-colors duration-200">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">NIRMAAN</h1>
          <p className="text-gray-600 dark:text-gray-400">Construction Field Management Platform</p>
        </div>

        <div className="space-y-3">
          {roles.map((user) => (
            <button
              key={user.id}
              onClick={() => handleSelect(user)}
              className="w-full p-5 border-2 border-gray-200 dark:border-gray-700 rounded-xl hover:border-primary-500 dark:hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-left group"
            >
              <div className="font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{user.name}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400 capitalize mt-1">{user.role}</div>
              <div className="text-xs text-gray-400 dark:text-gray-500 mt-2">{user.description}</div>
            </button>
          ))}
        </div>

        <div className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
          Select a role to continue (Mock Authentication)
        </div>
      </div>
    </div>
  );
}

export default RoleSelector;

