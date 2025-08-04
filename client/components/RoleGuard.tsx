import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { validateSession, hasPermission, logAuditEvent, maskPII } from '../utils/soc2Security';

interface RoleGuardProps {
  requiredRole?: string | string[];
  requiredPermission?: string | string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
  logAccess?: boolean;
  resourceName?: string;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  requiredRole,
  requiredPermission,
  fallback,
  children,
  logAccess = false,
  resourceName = 'protected_content'
}) => {
  const [hasAccess, setHasAccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      const session = validateSession();
      
      if (!session) {
        setHasAccess(false);
        setIsLoading(false);
        return;
      }

      let roleCheck = true;
      let permissionCheck = true;

      // Check role requirements
      if (requiredRole) {
        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        roleCheck = roles.includes(session.role);
      }

      // Check permission requirements
      if (requiredPermission) {
        const permissions = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
        permissionCheck = permissions.some(perm => hasPermission(session.role, perm));
      }

      const hasValidAccess = roleCheck && permissionCheck;
      setHasAccess(hasValidAccess);

      // Log access attempts for audit
      if (logAccess) {
        await logAuditEvent({
          eventType: hasValidAccess ? 'authorized_access' : 'unauthorized_access',
          userId: session.userId,
          userRole: session.role,
          resource: resourceName,
          action: 'view_attempt',
          details: {
            requiredRole,
            requiredPermission,
            accessGranted: hasValidAccess
          }
        });
      }

      setIsLoading(false);
    };

    checkAccess();
  }, [requiredRole, requiredPermission, logAccess, resourceName]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-sm text-muted-foreground">Checking permissions...</span>
      </div>
    );
  }

  if (!hasAccess) {
    return fallback || (
      <Alert className="border-red-200 bg-red-50">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800">
          Access denied. You do not have the required permissions to view this content.
        </AlertDescription>
      </Alert>
    );
  }

  return <>{children}</>;
};

interface PIIGuardProps {
  data: string;
  type?: 'email' | 'phone' | 'ssn' | 'address';
  requiredPermission?: string;
  showToggle?: boolean;
  children?: (masked: string, revealed: string, isRevealed: boolean, toggle: () => void) => React.ReactNode;
}

export const PIIGuard: React.FC<PIIGuardProps> = ({
  data,
  type = 'email',
  requiredPermission = 'view_pii',
  showToggle = true,
  children
}) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const [canViewPII, setCanViewPII] = useState(false);

  useEffect(() => {
    const session = validateSession();
    if (session && hasPermission(session.role, requiredPermission)) {
      setCanViewPII(true);
    }
  }, [requiredPermission]);

  const handleToggle = async () => {
    const session = validateSession();
    if (!session || !canViewPII) return;

    const newState = !isRevealed;
    setIsRevealed(newState);

    // Log PII access for compliance
    await logAuditEvent({
      eventType: newState ? 'pii_revealed' : 'pii_masked',
      userId: session.userId,
      userRole: session.role,
      resource: 'pii_data',
      action: newState ? 'reveal' : 'mask',
      details: {
        dataType: type,
        dataLength: data.length
      }
    });
  };

  const maskedData = maskPII(data, type);
  const displayData = (canViewPII && isRevealed) ? data : maskedData;

  if (children) {
    return <>{children(maskedData, data, isRevealed && canViewPII, handleToggle)}</>;
  }

  return (
    <div className="flex items-center gap-2">
      <span className={`font-mono text-sm ${!canViewPII || !isRevealed ? 'text-muted-foreground' : ''}`}>
        {displayData}
      </span>
      
      {canViewPII && showToggle && (
        <button
          onClick={handleToggle}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
          title={isRevealed ? 'Hide sensitive data' : 'Show sensitive data'}
          aria-label={isRevealed ? 'Hide sensitive data' : 'Show sensitive data'}
        >
          {isRevealed ? (
            <EyeOff className="h-3 w-3 text-gray-500" />
          ) : (
            <Eye className="h-3 w-3 text-gray-500" />
          )}
        </button>
      )}
      
      {!canViewPII && (
        <Shield className="h-3 w-3 text-amber-500" title="Protected information" />
      )}
    </div>
  );
};

interface SecureDisplayProps {
  userRole: string;
  className?: string;
  children: React.ReactNode;
  fallbackComponent?: React.ReactNode;
  logAccess?: boolean;
}

export const SecureDisplay: React.FC<SecureDisplayProps> = ({
  userRole,
  className = '',
  children,
  fallbackComponent,
  logAccess = false
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const session = validateSession();
    
    if (session && session.role === userRole) {
      setIsVisible(true);
      
      if (logAccess) {
        logAuditEvent({
          eventType: 'role_based_content_view',
          userId: session.userId,
          userRole: session.role,
          resource: 'role_based_content',
          action: 'view',
          details: { targetRole: userRole }
        });
      }
    } else {
      setIsVisible(false);
      
      if (logAccess && session) {
        logAuditEvent({
          eventType: 'role_based_content_denied',
          userId: session.userId,
          userRole: session.role,
          resource: 'role_based_content',
          action: 'view_denied',
          details: { targetRole: userRole, actualRole: session.role }
        });
      }
    }
  }, [userRole, logAccess]);

  if (!isVisible) {
    return fallbackComponent ? <>{fallbackComponent}</> : null;
  }

  return <div className={className}>{children}</div>;
};

export default RoleGuard;
