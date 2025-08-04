import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { 
  Calendar, 
  User, 
  Clock, 
  Eye, 
  ChevronDown, 
  ChevronRight, 
  Shield, 
  History,
  AlertTriangle,
  CheckCircle,
  Trash2,
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { AuditMetadata, AuditDisplayProps, EntityType } from '../../shared/types/audit';
import { validateSession, hasPermission } from '../utils/soc2Security';

interface AuditInfoProps {
  audit: AuditMetadata;
  entityType: EntityType;
  entityId: string;
  showFullTrail?: boolean;
  adminView?: boolean;
  className?: string;
  compact?: boolean;
}

export const AuditInfo: React.FC<AuditInfoProps> = ({
  audit,
  entityType,
  entityId,
  showFullTrail = false,
  adminView = false,
  className = '',
  compact = false
}) => {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [showDetails, setShowDetails] = useState(false);

  // Check if user has permission to view audit information
  const session = validateSession();
  const canViewAudit = session && (adminView || hasPermission(session.role, 'view_audit_metadata'));
  
  if (!canViewAudit || !audit) {
    return null;
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'MMM dd, yyyy \'at\' h:mm a');
    } catch {
      return 'Invalid date';
    }
  };

  const formatRelativeTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'Unknown time';
    }
  };

  const getUserDisplay = (user: any) => {
    if (!user) return 'Unknown';
    return user.name || user.email || user.id || 'Unknown';
  };

  const getStatusBadge = () => {
    if (audit.isDeleted) {
      return (
        <Badge variant="destructive" className="ml-2">
          <Trash2 className="h-3 w-3 mr-1" />
          Deleted
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="ml-2">
        <CheckCircle className="h-3 w-3 mr-1" />
        Active
      </Badge>
    );
  };

  if (compact) {
    return (
      <div className={`text-xs text-muted-foreground ${className}`}>
        <div className="flex items-center justify-between">
          <span>
            Created {formatRelativeTime(audit.createdAt)} by {getUserDisplay(audit.createdBy)}
          </span>
          {audit.updatedAt !== audit.createdAt && (
            <span>
              • Updated {formatRelativeTime(audit.updatedAt)}
            </span>
          )}
          {getStatusBadge()}
        </div>
      </div>
    );
  }

  return (
    <Card className={`w-full ${className}`}>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <CardTitle className="text-sm font-medium">
                  Audit Information
                </CardTitle>
                {getStatusBadge()}
              </div>
              <div className="flex items-center space-x-2">
                {audit.version && (
                  <Badge variant="outline" className="text-xs">
                    v{audit.version}
                  </Badge>
                )}
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </div>
            </div>
            {!isExpanded && (
              <CardDescription className="text-xs">
                Created {formatRelativeTime(audit.createdAt)} by {getUserDisplay(audit.createdBy)}
                {audit.updatedAt !== audit.createdAt && (
                  <span> • Updated {formatRelativeTime(audit.updatedAt)}</span>
                )}
              </CardDescription>
            )}
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {/* Creation Information */}
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Created</p>
                  <p className="text-sm text-gray-600">
                    {formatDate(audit.createdAt)}
                  </p>
                  <p className="text-xs text-gray-500">
                    by {getUserDisplay(audit.createdBy)} ({audit.createdBy?.role || 'Unknown role'})
                  </p>
                </div>
                <div className="text-xs text-gray-400">
                  {formatRelativeTime(audit.createdAt)}
                </div>
              </div>

              {/* Update Information (if different from creation) */}
              {audit.updatedAt !== audit.createdAt && (
                <>
                  <Separator />
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <Clock className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Last Updated</p>
                      <p className="text-sm text-gray-600">
                        {formatDate(audit.updatedAt)}
                      </p>
                      <p className="text-xs text-gray-500">
                        by {getUserDisplay(audit.updatedBy)} ({audit.updatedBy?.role || 'Unknown role'})
                      </p>
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatRelativeTime(audit.updatedAt)}
                    </div>
                  </div>
                </>
              )}

              {/* Deletion Information (if deleted) */}
              {audit.isDeleted && audit.deletedBy && (
                <>
                  <Separator />
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-red-900">Deleted</p>
                      <p className="text-sm text-red-600">
                        {audit.deletedAt && formatDate(audit.deletedAt)}
                      </p>
                      <p className="text-xs text-red-500">
                        by {getUserDisplay(audit.deletedBy)} ({audit.deletedBy?.role || 'Unknown role'})
                      </p>
                    </div>
                    <div className="text-xs text-red-400">
                      {audit.deletedAt && formatRelativeTime(audit.deletedAt)}
                    </div>
                  </div>
                </>
              )}

              {/* Additional Details Toggle */}
              <Separator />
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDetails(!showDetails)}
                  className="text-xs"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  {showDetails ? 'Hide' : 'Show'} Details
                </Button>

                {/* Link to Full Audit Trail (Admin Only) */}
                {adminView && hasPermission(session?.role || '', 'audit_logs') && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/admin/audit-logs?entityType=${entityType}&entityId=${entityId}`}>
                      <History className="h-3 w-3 mr-1" />
                      Full Audit Trail
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </Link>
                  </Button>
                )}
              </div>

              {/* Detailed Information */}
              {showDetails && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <span className="font-medium">Entity Type:</span>
                      <span className="ml-1 capitalize">{entityType}</span>
                    </div>
                    <div>
                      <span className="font-medium">Entity ID:</span>
                      <span className="ml-1 font-mono">{entityId}</span>
                    </div>
                    {audit.version && (
                      <div>
                        <span className="font-medium">Version:</span>
                        <span className="ml-1">{audit.version}</span>
                      </div>
                    )}
                    {audit.auditTrailId && (
                      <div>
                        <span className="font-medium">Audit Trail ID:</span>
                        <span className="ml-1 font-mono text-xs">{audit.auditTrailId}</span>
                      </div>
                    )}
                  </div>

                  {/* User Details */}
                  <Separator className="my-2" />
                  <div className="space-y-1">
                    <div className="font-medium">Creator Details:</div>
                    <div className="pl-2 space-y-1">
                      <div>ID: <span className="font-mono">{audit.createdBy?.id || 'N/A'}</span></div>
                      <div>Name: {audit.createdBy?.name || 'N/A'}</div>
                      <div>Email: {audit.createdBy?.email || 'N/A'}</div>
                      <div>Role: <Badge variant="outline" className="text-xs">{audit.createdBy?.role || 'N/A'}</Badge></div>
                    </div>
                  </div>

                  {audit.updatedBy && audit.updatedBy.id !== audit.createdBy?.id && (
                    <div className="space-y-1">
                      <div className="font-medium">Last Updated By:</div>
                      <div className="pl-2 space-y-1">
                        <div>ID: <span className="font-mono">{audit.updatedBy.id}</span></div>
                        <div>Name: {audit.updatedBy.name}</div>
                        <div>Email: {audit.updatedBy.email}</div>
                        <div>Role: <Badge variant="outline" className="text-xs">{audit.updatedBy.role}</Badge></div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Actions (Admin Only) */}
              {adminView && hasPermission(session?.role || '', 'manage_entities') && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-500">
                      Administrative Actions
                    </div>
                    <div className="flex space-x-2">
                      {audit.isDeleted ? (
                        <Button variant="outline" size="sm" className="text-xs">
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Restore
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="text-xs text-red-600">
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

// Compact version for use in lists or tables
export const AuditInfoCompact: React.FC<AuditInfoProps> = (props) => {
  return <AuditInfo {...props} compact={true} />;
};

// Simple audit summary for quick display
export const AuditSummary: React.FC<{ audit: AuditMetadata; className?: string }> = ({ 
  audit, 
  className = '' 
}) => {
  const session = validateSession();
  const canView = session && hasPermission(session.role, 'view_audit_metadata');
  
  if (!canView || !audit) return null;

  return (
    <div className={`text-xs text-muted-foreground ${className}`}>
      <div className="flex items-center space-x-4">
        <span className="flex items-center">
          <Calendar className="h-3 w-3 mr-1" />
          Created {formatDistanceToNow(new Date(audit.createdAt), { addSuffix: true })}
        </span>
        {audit.updatedAt !== audit.createdAt && (
          <span className="flex items-center">
            <Clock className="h-3 w-3 mr-1" />
            Updated {formatDistanceToNow(new Date(audit.updatedAt), { addSuffix: true })}
          </span>
        )}
        {audit.isDeleted && (
          <Badge variant="destructive" className="text-xs">
            <Trash2 className="h-3 w-3 mr-1" />
            Deleted
          </Badge>
        )}
      </div>
    </div>
  );
};

export default AuditInfo;
