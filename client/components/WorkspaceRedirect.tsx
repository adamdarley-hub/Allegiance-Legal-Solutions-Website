import { Navigate, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';

interface WorkspaceRedirectProps {
  children: ReactNode;
}

const WorkspaceRedirect: React.FC<WorkspaceRedirectProps> = ({ children }) => {
  const location = useLocation();
  
  // Check if user has workspace data (indicating they're a workspace user)
  const workspaceId = localStorage.getItem('workspaceId');
  const userRole = localStorage.getItem('userRole');
  
  // If user is a workspace owner and on a client route, redirect to workspace equivalent
  if (workspaceId && userRole === 'workspace_owner' && !location.pathname.startsWith('/workspace') && !location.pathname.startsWith('/admin')) {
    const workspacePath = `/workspace${location.pathname}`;
    return <Navigate to={workspacePath} replace />;
  }

  return <>{children}</>;
};

export default WorkspaceRedirect;
