import { useState, useEffect } from 'react';
import { isOnline } from '../utils/api';

function OfflineIndicator() {
  const [online, setOnline] = useState(isOnline());

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-white text-center py-2 z-50">
      <span className="text-sm font-medium">You are offline. Data will be saved locally and synced when connection is restored.</span>
    </div>
  );
}

export default OfflineIndicator;

