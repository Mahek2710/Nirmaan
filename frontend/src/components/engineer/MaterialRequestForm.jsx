import { useState, useEffect } from 'react';
import { materialAPI, isOnline } from '../../utils/api';
import { addToDB, getByIndex } from '../../utils/indexedDB';

function MaterialRequestForm({ project, engineerId }) {
  const [materialName, setMaterialName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [purpose, setPurpose] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    loadRequests();
  }, [project.id]);

  const loadRequests = async () => {
    try {
      if (isOnline()) {
        const data = await materialAPI.get(project.id);
        setRequests(data);
      } else {
        // Load from IndexedDB
        const data = await getByIndex('materialRequests', 'projectId', project.id);
        setRequests(data);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!project?.id) {
      setStatus({ type: 'error', message: 'Invalid project' });
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      // Validate inputs
      const qty = parseFloat(quantity);
      if (isNaN(qty) || qty <= 0) {
        setStatus({ type: 'error', message: 'Please enter a valid quantity' });
        setLoading(false);
        return;
      }

      if (!materialName.trim() || !purpose.trim()) {
        setStatus({ type: 'error', message: 'Material name and purpose are required' });
        setLoading(false);
        return;
      }

      const requestData = {
        projectId: project.id,
        materialName: materialName.trim(),
        quantity: qty,
        unit: unit.trim(),
        purpose: purpose.trim(),
        engineerId: engineerId || 3,
      };

      if (isOnline()) {
        try {
          await materialAPI.submit(requestData);
          setStatus({ type: 'success', message: 'Material request submitted successfully' });
          setMaterialName('');
          setQuantity('');
          setUnit('');
          setPurpose('');
          loadRequests();
        } catch (apiError) {
          console.error('API Error:', apiError);
          setStatus({ type: 'error', message: apiError.message || 'Failed to submit request. Please try again.' });
        }
      } else {
        // Save to IndexedDB
        try {
          await addToDB('materialRequests', requestData);
          setStatus({ type: 'success', message: 'Request saved offline. Will sync when connection is restored.' });
          setMaterialName('');
          setQuantity('');
          setUnit('');
          setPurpose('');
          loadRequests();
        } catch (dbError) {
          console.error('IndexedDB Error:', dbError);
          setStatus({ type: 'error', message: 'Failed to save request offline. Please try again.' });
        }
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      setStatus({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
    } finally {
      setLoading(false);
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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Raise Material Request</h3>
          <p className="text-sm text-gray-600 mt-1">Request materials needed for this project</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Material Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="e.g., Cement, Steel, Bricks"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quantity <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min="0"
              step="0.01"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Enter quantity"
              required
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Unit
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="e.g., kg, bags, tons"
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Purpose / Remarks <span className="text-red-500">*</span>
          </label>
          <textarea
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="Explain the purpose of this material request..."
            required
            disabled={loading}
          />
        </div>

        {status && (
          <div className={`rounded-lg p-4 ${
            status.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            <p className={`text-sm ${
              status.type === 'success' ? 'text-green-800' : 'text-red-800'
            }`}>
              {status.message}
            </p>
          </div>
        )}

          <button
            type="submit"
            disabled={loading || !materialName.trim() || !quantity || !purpose.trim()}
            className="w-full bg-primary-600 text-white py-2.5 px-4 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm transition-colors"
          >
            {loading ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      </div>

      {/* Existing Requests */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">My Material Requests</h3>
        {requests.length === 0 ? (
          <p className="text-gray-500 text-sm">No requests submitted yet</p>
        ) : (
          <div className="space-y-3">
            {requests.map((request) => (
              <div key={request.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">{request.materialName}</h4>
                    <p className="text-sm text-gray-600">Quantity: {request.quantity} {request.unit || ''}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(request.status)}`}>
                    {request.status}
                  </span>
                </div>
                <p className="text-sm text-gray-700 mb-2">{request.purpose}</p>
                {request.remarks && (
                  <p className="text-sm text-gray-600 italic">Manager Remarks: {request.remarks}</p>
                )}
                <p className="text-xs text-gray-500 mt-2">
                  Submitted: {new Date(request.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MaterialRequestForm;

