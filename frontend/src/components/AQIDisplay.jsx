function AQIDisplay({ data }) {
  const getAQIColor = (aqi) => {
    if (aqi <= 50) return 'bg-green-500 dark:bg-green-600';
    if (aqi <= 100) return 'bg-yellow-500 dark:bg-yellow-600';
    if (aqi <= 150) return 'bg-orange-500 dark:bg-orange-600';
    return 'bg-red-500 dark:bg-red-600';
  };

  const getAQIBgColor = (aqi) => {
    if (aqi <= 50) return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
    if (aqi <= 100) return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
    if (aqi <= 150) return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800';
    return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
  };

  const getAQITextColor = (aqi) => {
    if (aqi <= 50) return 'text-green-700 dark:text-green-400';
    if (aqi <= 100) return 'text-yellow-700 dark:text-yellow-400';
    if (aqi <= 150) return 'text-orange-700 dark:text-orange-400';
    return 'text-red-700 dark:text-red-400';
  };

  return (
    <div className={`rounded-lg p-5 border ${getAQIBgColor(data.aqi)}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Air Quality Index</h3>
          <div className="flex items-baseline space-x-3">
            <span className={`text-3xl font-bold ${getAQITextColor(data.aqi)}`}>
              {data.aqi}
            </span>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">
              {data.category}
            </span>
          </div>
        </div>
        <div className={`w-16 h-16 rounded-full ${getAQIColor(data.aqi)} flex items-center justify-center shadow-lg`}>
          <span className="text-white font-bold text-xl">{data.aqi}</span>
        </div>
      </div>
      <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-1">
        <p className="text-xs text-gray-600 dark:text-gray-400">
          Last updated: {new Date(data.lastUpdated).toLocaleString()}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-500 font-mono">
          {data.latitude.toFixed(4)}, {data.longitude.toFixed(4)}
        </p>
      </div>
    </div>
  );
}

export default AQIDisplay;

