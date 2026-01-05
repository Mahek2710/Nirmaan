import { useState, useEffect } from 'react';
import { dprAPI } from '../../utils/api';

function DPRView({ projectId }) {
  const [dprs, setDprs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDPRs();
  }, [projectId]);

  const loadDPRs = async () => {
    try {
      const data = await dprAPI.get(projectId);
      setDprs(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (error) {
      console.error('Error loading DPRs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-gray-500 dark:text-gray-400 text-sm">Loading DPRs...</div>;
  }

  return (
    <div className="space-y-4">
      {dprs.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">No DPR submissions</p>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">DPR submissions will appear here</p>
        </div>
      ) : (
        dprs.map((dpr) => (
          <div key={dpr.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <p className="font-semibold text-gray-900 dark:text-white">{dpr.date}</p>
                  <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 text-xs font-medium rounded-full">Submitted</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 capitalize mb-2">Work Type: <span className="font-medium text-gray-900 dark:text-white">{dpr.workType}</span></p>
                {dpr.workDescription && (
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{dpr.workDescription}</p>
                )}
                {dpr.progressNotes && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 italic">Notes: {dpr.progressNotes}</p>
                )}
                {dpr.aiSummary && (
                  <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-start">
                      <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1.5">AI Summary</p>
                        <p className="text-sm text-blue-700 dark:text-blue-400">{dpr.aiSummary}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-4 whitespace-nowrap">
                {new Date(dpr.createdAt).toLocaleTimeString()}
              </span>
            </div>
            {dpr.pdfUrl && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <a 
                  href={dpr.pdfUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  View PDF
                </a>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export default DPRView;
