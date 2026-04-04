import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const ClientPortal = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const workspaceId = searchParams.get('workspace');
  const isTestMode = searchParams.get('test') === 'true';

  useEffect(() => {
    // Auto-login as test client if in test mode
    if (isTestMode) {
      // Store auth credentials in the format AuthContext expects
      localStorage.setItem('authToken', 'test-client-token');
      localStorage.setItem('userRole', 'client');
      localStorage.setItem('clientEmail', 'client@lawfirm.com');

      // Redirect to the original client dashboard
      navigate('/dashboard');
    }
  }, [isTestMode, navigate]);

  // If not test mode, show simple login that redirects to main interface
  if (!isTestMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Client Portal</h1>
          <p className="text-gray-600 mb-4">Please use the main login to access your client portal</p>
          <button
            onClick={() => navigate('/login')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Loading/redirecting message
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Redirecting to Client Portal...</h1>
        <p className="text-gray-600">Taking you to your client dashboard</p>
      </div>
    </div>
  );
};

export default ClientPortal;
