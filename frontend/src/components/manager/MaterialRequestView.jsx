import { useState, useEffect } from 'react';
import { materialAPI } from '../../utils/api';

function MaterialRequestView({ projectId, user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      loadRequests();
    }
  }, [projectId]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await materialAPI.get(projectId);
      setRequests(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (error) {
      console.error('Error loading requests:', error);
      // Don't crash - just show empty state
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRequest = async (requestId, status, remarks) => {
    try {
      await materialAPI.approve(requestId, {
        status,
        remarks,
        managerId: user?.id || 2,
      });
      loadRequests();
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Failed to update request: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  if (loading) {
    return <div className="text-gray-500">Loading material requests...</div>;
  }

  return (
    <div className="space-y-3">
      {requests.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          <p className="mt-2 text-sm text-gray-500">No material requests</p>
          <p className="mt-1 text-xs text-gray-400">Material requests will appear here</p>
        </div>
      ) : (
        requests.map((request) => (
          <div key={request.id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900">{request.materialName}</h4>
                <p className="text-sm text-gray-600">Quantity: {request.quantity} {request.unit || ''}</p>
                <p className="text-sm text-gray-700 mt-1">{request.purpose}</p>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(request.status)}`}>
                {request.status}
              </span>
            </div>
            {request.remarks && (
              <p className="text-sm text-gray-600 italic mb-3">Remarks: {request.remarks}</p>
            )}
            {user?.role === 'manager' && request.status === 'pending' && (
              <div className="flex space-x-2 mt-3">
                <button
                  onClick={() => {
                    const remarks = prompt('Enter approval remarks (optional):');
                    if (remarks !== null) {
                      handleApproveRequest(request.id, 'approved', remarks);
                    }
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium shadow-sm"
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
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium shadow-sm"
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
  );
}

export default MaterialRequestView;

