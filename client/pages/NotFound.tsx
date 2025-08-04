import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from '../components/ui/button';
import { Home, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const location = useLocation();

  // Detect if we're in workspace mode
  const isWorkspace = location.pathname.startsWith('/workspace');
  const dashboardRoute = isWorkspace ? '/workspace/dashboard' : '/dashboard';

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <div className="mb-6">
          <h1 className="text-6xl font-bold text-slate-300">404</h1>
          <h2 className="text-2xl font-semibold text-slate-900 mt-2">Page Not Found</h2>
          <p className="text-slate-600 mt-2 max-w-md">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>

        <div className="space-x-4">
          <Button asChild>
            <Link to={dashboardRoute}>
              <Home className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Link>
          </Button>
          <Button variant="outline" onClick={() => window.history.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
