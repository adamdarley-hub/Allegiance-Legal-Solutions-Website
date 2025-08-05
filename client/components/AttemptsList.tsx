import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Clock,
  MapPin,
  Camera,
  Mic,
  User,
  Edit,
  Trash2,
  MoreHorizontal,
  Filter,
  Calendar,
  Image as ImageIcon,
  Play,
  Download,
  Eye,
  CheckCircle,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Plus,
  Search,
  ZoomIn,
  Navigation,
  Phone,
  MessageSquare,
  FileText,
  Target,
  Users,
  Monitor
} from 'lucide-react';
import { toast } from 'sonner';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { 
  ServeAttempt, 
  AttemptOutcome, 
  AttemptType,
  AttemptFilters,
  AttemptSummary,
  ATTEMPT_OUTCOME_LABELS,
  ATTEMPT_TYPE_LABELS,
  CONTACT_RELATIONSHIP_LABELS,
  getOutcomeBadgeColor,
  getOutcomeIcon,
  isSuccessfulOutcome
} from '../../shared/types/attempts';
import AttemptLogger from './AttemptLogger';

interface AttemptsListProps {
  jobId: string;
  jobNumber?: string;
  serviceAddress?: string;
  attempts: ServeAttempt[];
  onRefresh?: () => void;
  onAttemptUpdated?: (attempt: ServeAttempt) => void;
  onAttemptDeleted?: (attemptId: string) => void;
  showAddButton?: boolean;
  mode?: 'mobile' | 'desktop';
  maxHeight?: string;
}

const AttemptsList: React.FC<AttemptsListProps> = ({
  jobId,
  jobNumber,
  serviceAddress,
  attempts = [],
  onRefresh,
  onAttemptUpdated,
  onAttemptDeleted,
  showAddButton = true,
  mode = 'desktop',
  maxHeight = '600px'
}) => {
  const { user } = useAuth();
  const [filters, setFilters] = useState<AttemptFilters>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [showLogger, setShowLogger] = useState(false);
  const [editingAttempt, setEditingAttempt] = useState<ServeAttempt | null>(null);
  const [selectedAttempt, setSelectedAttempt] = useState<ServeAttempt | null>(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'outcome' | 'type'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const isMobile = mode === 'mobile' || window.innerWidth < 768;

  // Filter and sort attempts
  const filteredAttempts = useMemo(() => {
    let filtered = [...attempts];

    // Apply filters
    if (filters.outcomes?.length) {
      filtered = filtered.filter(attempt => filters.outcomes!.includes(attempt.outcome));
    }

    if (filters.attemptTypes?.length) {
      filtered = filtered.filter(attempt => filters.attemptTypes!.includes(attempt.attemptType));
    }

    if (filters.hasPhotos !== undefined) {
      filtered = filtered.filter(attempt => 
        filters.hasPhotos ? attempt.photos.length > 0 : attempt.photos.length === 0
      );
    }

    if (filters.isSuccessful !== undefined) {
      filtered = filtered.filter(attempt => attempt.isSuccessful === filters.isSuccessful);
    }

    if (filters.requiresFollowUp !== undefined) {
      filtered = filtered.filter(attempt => attempt.requiresFollowUp === filters.requiresFollowUp);
    }

    if (filters.createdBy?.length) {
      filtered = filtered.filter(attempt => filters.createdBy!.includes(attempt.createdBy));
    }

    if (filters.dateRange?.from) {
      filtered = filtered.filter(attempt => 
        new Date(attempt.attemptedAt) >= new Date(filters.dateRange!.from!)
      );
    }

    if (filters.dateRange?.to) {
      filtered = filtered.filter(attempt => 
        new Date(attempt.attemptedAt) <= new Date(filters.dateRange!.to!)
      );
    }

    // Apply search
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(attempt =>
        attempt.notes.toLowerCase().includes(searchLower) ||
        attempt.contact?.name?.toLowerCase().includes(searchLower) ||
        attempt.outcomeOther?.toLowerCase().includes(searchLower) ||
        ATTEMPT_OUTCOME_LABELS[attempt.outcome].toLowerCase().includes(searchLower) ||
        attempt.createdByName.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime();
          break;
        case 'outcome':
          comparison = ATTEMPT_OUTCOME_LABELS[a.outcome].localeCompare(ATTEMPT_OUTCOME_LABELS[b.outcome]);
          break;
        case 'type':
          comparison = ATTEMPT_TYPE_LABELS[a.attemptType].localeCompare(ATTEMPT_TYPE_LABELS[b.attemptType]);
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [attempts, filters, searchTerm, sortBy, sortOrder]);

  // Calculate summary
  const summary: AttemptSummary = useMemo(() => {
    const totalAttempts = attempts.length;
    const successfulAttempts = attempts.filter(a => a.isSuccessful).length;
    const lastAttempt = attempts.sort((a, b) => 
      new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
    )[0];
    
    const outcomes = attempts.reduce((acc, attempt) => {
      acc[attempt.outcome] = (acc[attempt.outcome] || 0) + 1;
      return acc;
    }, {} as Record<AttemptOutcome, number>);

    const uniqueLocations = new Set(
      attempts.map(a => `${a.location.latitude},${a.location.longitude}`)
    ).size;

    return {
      totalAttempts,
      successfulAttempts,
      lastAttemptAt: lastAttempt?.attemptedAt,
      lastOutcome: lastAttempt?.outcome,
      outcomes,
      uniqueLocations,
      hasPhotos: attempts.some(a => a.photos.length > 0),
      requiresFollowUp: attempts.some(a => a.requiresFollowUp)
    };
  }, [attempts]);

  const formatRelativeTime = (dateString: string): string => {
    const date = parseISO(dateString);
    if (isToday(date)) {
      return `Today at ${format(date, 'h:mm a')}`;
    } else if (isYesterday(date)) {
      return `Yesterday at ${format(date, 'h:mm a')}`;
    } else {
      return format(date, 'MMM d, yyyy h:mm a');
    }
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    if (!confirm('Are you sure you want to delete this attempt? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/attempts/${attemptId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('Attempt deleted successfully');
        onAttemptDeleted?.(attemptId);
        onRefresh?.();
      } else {
        throw new Error('Failed to delete attempt');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete attempt');
    }
  };

  const renderQuickFilters = () => (
    <div className="flex items-center space-x-2 overflow-x-auto pb-2">
      <Button
        variant={!filters.isSuccessful && !filters.requiresFollowUp ? "default" : "outline"}
        size="sm"
        onClick={() => setFilters({})}
      >
        All ({attempts.length})
      </Button>
      <Button
        variant={filters.isSuccessful === true ? "default" : "outline"}
        size="sm"
        onClick={() => setFilters({ isSuccessful: true })}
      >
        <CheckCircle className="h-3 w-3 mr-1" />
        Served ({summary.successfulAttempts})
      </Button>
      <Button
        variant={filters.isSuccessful === false ? "default" : "outline"}
        size="sm"
        onClick={() => setFilters({ isSuccessful: false })}
      >
        <XCircle className="h-3 w-3 mr-1" />
        Not Served ({summary.totalAttempts - summary.successfulAttempts})
      </Button>
      <Button
        variant={filters.requiresFollowUp === true ? "default" : "outline"}
        size="sm"
        onClick={() => setFilters({ requiresFollowUp: true })}
      >
        <RefreshCw className="h-3 w-3 mr-1" />
        Follow-up ({attempts.filter(a => a.requiresFollowUp).length})
      </Button>
    </div>
  );

  const renderAdvancedFilters = () => (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Outcomes</Label>
            <Select
              value={filters.outcomes?.[0] || 'all'}
              onValueChange={(value) => {
                if (value === 'all') {
                  setFilters(prev => ({ ...prev, outcomes: undefined }));
                } else {
                  setFilters(prev => ({ ...prev, outcomes: [value as AttemptOutcome] }));
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All outcomes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                {Object.entries(ATTEMPT_OUTCOME_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {getOutcomeIcon(value as AttemptOutcome)} {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Attempt Types</Label>
            <Select
              value={filters.attemptTypes?.[0] || 'all'}
              onValueChange={(value) => {
                if (value === 'all') {
                  setFilters(prev => ({ ...prev, attemptTypes: undefined }));
                } else {
                  setFilters(prev => ({ ...prev, attemptTypes: [value as AttemptType] }));
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.entries(ATTEMPT_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Sort By</Label>
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="outcome">Outcome</SelectItem>
                <SelectItem value="type">Type</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Order</Label>
            <Select value={sortOrder} onValueChange={(value: any) => setSortOrder(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Newest First</SelectItem>
                <SelectItem value="asc">Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setFilters({});
                setSearchTerm('');
                setSortBy('date');
                setSortOrder('desc');
              }}
              className="w-full"
            >
              Clear All
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );

  const renderAttemptCard = (attempt: ServeAttempt, index: number) => (
    <Card key={attempt.id} className={`${isMobile ? 'mb-3' : 'mb-4'} ${attempt.isSuccessful ? 'border-green-200 bg-green-50' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-center space-x-2 mb-2">
              <Badge className={`${getOutcomeBadgeColor(attempt.outcome)} text-xs`}>
                {getOutcomeIcon(attempt.outcome)} {ATTEMPT_OUTCOME_LABELS[attempt.outcome]}
              </Badge>
              <Badge variant="outline" className="text-xs">
                #{attempt.attemptNumber}
              </Badge>
              {attempt.isSuccessful && (
                <Badge className="bg-green-100 text-green-800 text-xs">
                  ✅ Success
                </Badge>
              )}
            </div>

            {/* Time and Location */}
            <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                {formatRelativeTime(attempt.attemptedAt)}
              </div>
              <div className="flex items-center">
                <MapPin className="h-3 w-3 mr-1" />
                {attempt.location.address || 'GPS Location'}
              </div>
            </div>

            {/* Contact Info */}
            {attempt.contact?.name && (
              <div className="text-sm text-gray-600 mb-2">
                <User className="h-3 w-3 inline mr-1" />
                <span className="font-medium">{attempt.contact.name}</span>
                {attempt.contact.relationship && attempt.contact.relationship !== 'unknown' && (
                  <span className="ml-1">
                    ({CONTACT_RELATIONSHIP_LABELS[attempt.contact.relationship]})
                  </span>
                )}
              </div>
            )}

            {/* Media Indicators */}
            <div className="flex items-center space-x-4 mb-2">
              {attempt.photos.length > 0 && (
                <div className="flex items-center text-blue-600">
                  <Camera className="h-3 w-3 mr-1" />
                  <span className="text-xs">{attempt.photos.length} photo{attempt.photos.length > 1 ? 's' : ''}</span>
                </div>
              )}
              {attempt.voiceNotes?.length && (
                <div className="flex items-center text-purple-600">
                  <Mic className="h-3 w-3 mr-1" />
                  <span className="text-xs">Voice note</span>
                </div>
              )}
            </div>

            {/* Notes Preview */}
            {attempt.notes && (
              <p className="text-sm text-gray-700 line-clamp-2">
                {attempt.notes}
              </p>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between mt-3 pt-2 border-t">
              <div className="text-xs text-gray-500">
                By {attempt.createdByName}
                {attempt.deviceInfo?.isMobile && (
                  <span className="ml-1">
                    <Smartphone className="h-3 w-3 inline" />
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedAttempt(attempt)}
                  className="h-6 px-2 text-xs"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
                
                {(user?.id === attempt.createdBy || user?.role === 'admin') && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingAttempt(attempt)}>
                        <Edit className="h-3 w-3 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => handleDeleteAttempt(attempt.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-3 w-3 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderAttemptDetails = (attempt: ServeAttempt) => (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            Attempt #{attempt.attemptNumber}
          </h3>
          <p className="text-sm text-gray-600">
            {formatRelativeTime(attempt.attemptedAt)}
          </p>
        </div>
        <Badge className={getOutcomeBadgeColor(attempt.outcome)}>
          {getOutcomeIcon(attempt.outcome)} {ATTEMPT_OUTCOME_LABELS[attempt.outcome]}
        </Badge>
      </div>

      <Separator />

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-medium mb-2">Attempt Information</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Type:</span>
              <span>{ATTEMPT_TYPE_LABELS[attempt.attemptType]}</span>
            </div>
            <div className="flex justify-between">
              <span>Outcome:</span>
              <span>{ATTEMPT_OUTCOME_LABELS[attempt.outcome]}</span>
            </div>
            {attempt.outcomeOther && (
              <div className="flex justify-between">
                <span>Details:</span>
                <span>{attempt.outcomeOther}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Successful:</span>
              <span>{attempt.isSuccessful ? 'Yes' : 'No'}</span>
            </div>
            <div className="flex justify-between">
              <span>Follow-up:</span>
              <span>{attempt.requiresFollowUp ? 'Required' : 'Not needed'}</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-medium mb-2">Location</h4>
          <div className="space-y-2 text-sm">
            {attempt.location.address ? (
              <p>{attempt.location.address}</p>
            ) : (
              <p>
                {attempt.location.latitude.toFixed(6)}, {attempt.location.longitude.toFixed(6)}
                {attempt.location.accuracy && ` (±${Math.round(attempt.location.accuracy)}m)`}
              </p>
            )}
            <div className="flex justify-between">
              <span>Method:</span>
              <span className="capitalize">{attempt.location.method}</span>
            </div>
            <div className="flex justify-between">
              <span>Captured:</span>
              <span>{format(parseISO(attempt.location.capturedAt), 'h:mm a')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contact Information */}
      {attempt.contact && (
        <>
          <Separator />
          <div>
            <h4 className="font-medium mb-2">Contact Information</h4>
            <div className="space-y-2 text-sm">
              {attempt.contact.name && (
                <div className="flex justify-between">
                  <span>Name:</span>
                  <span>{attempt.contact.name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Relationship:</span>
                <span>
                  {CONTACT_RELATIONSHIP_LABELS[attempt.contact.relationship]}
                  {attempt.contact.relationshipOther && ` (${attempt.contact.relationshipOther})`}
                </span>
              </div>
              {attempt.contact.description && (
                <div className="flex justify-between">
                  <span>Description:</span>
                  <span>{attempt.contact.description}</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Notes */}
      {attempt.notes && (
        <>
          <Separator />
          <div>
            <h4 className="font-medium mb-2">Notes</h4>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {attempt.notes}
            </p>
          </div>
        </>
      )}

      {/* Photos */}
      {attempt.photos.length > 0 && (
        <>
          <Separator />
          <div>
            <h4 className="font-medium mb-2">Photos ({attempt.photos.length})</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {attempt.photos.map((photo, index) => (
                <div key={photo.id} className="relative group">
                  <img
                    src={photo.thumbnailUrl || photo.url}
                    alt={photo.caption || `Photo ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg border cursor-pointer"
                    onClick={() => setSelectedPhotoIndex(index)}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="absolute bottom-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => setSelectedPhotoIndex(index)}
                  >
                    <ZoomIn className="h-3 w-3" />
                  </Button>
                  {photo.caption && (
                    <p className="text-xs text-gray-600 mt-1 truncate">
                      {photo.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Voice Notes */}
      {attempt.voiceNotes?.length && (
        <>
          <Separator />
          <div>
            <h4 className="font-medium mb-2">Voice Notes</h4>
            <div className="space-y-2">
              {attempt.voiceNotes.map((voice, index) => (
                <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 rounded-lg">
                  <audio controls src={voice.url} className="flex-1" />
                  <div className="text-xs text-gray-500">
                    {Math.floor(voice.duration / 60)}:{(voice.duration % 60).toString().padStart(2, '0')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Metadata */}
      <Separator />
      <div>
        <h4 className="font-medium mb-2">Metadata</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Created by:</span>
              <span>{attempt.createdByName}</span>
            </div>
            <div className="flex justify-between">
              <span>Device:</span>
              <span>
                {attempt.deviceInfo?.isMobile ? (
                  <span className="flex items-center">
                    <Smartphone className="h-3 w-3 mr-1" />
                    Mobile
                  </span>
                ) : (
                  <span className="flex items-center">
                    <Monitor className="h-3 w-3 mr-1" />
                    Desktop
                  </span>
                )}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Created:</span>
              <span>{format(parseISO(attempt.createdAt), 'MMM d, yyyy h:mm a')}</span>
            </div>
            {attempt.updatedAt !== attempt.createdAt && (
              <div className="flex justify-between">
                <span>Updated:</span>
                <span>{format(parseISO(attempt.updatedAt), 'MMM d, yyyy h:mm a')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            Serve Attempts ({summary.totalAttempts})
          </h3>
          {summary.lastAttemptAt && (
            <p className="text-sm text-gray-600">
              Last attempt: {formatRelativeTime(summary.lastAttemptAt)}
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {onRefresh && (
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
          
          {showAddButton && (
            <Button
              onClick={() => setShowLogger(true)}
              size={isMobile ? "sm" : "default"}
            >
              <Plus className="h-4 w-4 mr-2" />
              Log Attempt
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {summary.totalAttempts > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-3">
            <div className="text-center">
              <div className="text-2xl font-bold">{summary.totalAttempts}</div>
              <div className="text-xs text-gray-600">Total</div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{summary.successfulAttempts}</div>
              <div className="text-xs text-gray-600">Served</div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-center">
              <div className="text-2xl font-bold">{summary.uniqueLocations}</div>
              <div className="text-xs text-gray-600">Locations</div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-center">
              <div className="text-2xl font-bold">
                {attempts.filter(a => a.photos.length > 0).length}
              </div>
              <div className="text-xs text-gray-600">With Photos</div>
            </div>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search attempts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={showFilters ? "bg-blue-50" : ""}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
        </div>

        {renderQuickFilters()}

        {showFilters && renderAdvancedFilters()}
      </div>

      {/* Attempts List */}
      <div 
        className="space-y-3" 
        style={{ maxHeight, overflowY: 'auto' }}
      >
        {filteredAttempts.length === 0 ? (
          <Card className="p-8 text-center">
            <Target className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h4 className="text-lg font-medium mb-2">
              {attempts.length === 0 ? 'No attempts logged yet' : 'No attempts match your filters'}
            </h4>
            <p className="text-gray-600 mb-4">
              {attempts.length === 0 
                ? 'Start by logging the first serve attempt for this job'
                : 'Try adjusting your search criteria or filters'
              }
            </p>
            {attempts.length === 0 && showAddButton && (
              <Button onClick={() => setShowLogger(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Log First Attempt
              </Button>
            )}
          </Card>
        ) : (
          filteredAttempts.map((attempt, index) => renderAttemptCard(attempt, index))
        )}
      </div>

      {/* Attempt Logger Dialog */}
      <Dialog open={showLogger} onOpenChange={setShowLogger}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Log New Attempt</DialogTitle>
          </DialogHeader>
          <AttemptLogger
            jobId={jobId}
            jobNumber={jobNumber}
            serviceAddress={serviceAddress}
            onAttemptLogged={(attempt) => {
              setShowLogger(false);
              onAttemptUpdated?.(attempt);
              onRefresh?.();
            }}
            onCancel={() => setShowLogger(false)}
            mode={isMobile ? 'mobile' : 'desktop'}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Attempt Dialog */}
      <Dialog open={!!editingAttempt} onOpenChange={() => setEditingAttempt(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Edit Attempt</DialogTitle>
          </DialogHeader>
          <AttemptLogger
            jobId={jobId}
            jobNumber={jobNumber}
            serviceAddress={serviceAddress}
            existingAttempt={editingAttempt || undefined}
            onAttemptLogged={(attempt) => {
              setEditingAttempt(null);
              onAttemptUpdated?.(attempt);
              onRefresh?.();
            }}
            onCancel={() => setEditingAttempt(null)}
            mode={isMobile ? 'mobile' : 'desktop'}
          />
        </DialogContent>
      </Dialog>

      {/* Attempt Details Dialog */}
      <Dialog open={!!selectedAttempt} onOpenChange={() => setSelectedAttempt(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Attempt Details</DialogTitle>
          </DialogHeader>
          {selectedAttempt && renderAttemptDetails(selectedAttempt)}
        </DialogContent>
      </Dialog>

      {/* Photo Preview Dialog */}
      {selectedAttempt && selectedPhotoIndex !== null && selectedAttempt.photos[selectedPhotoIndex] && (
        <Dialog open onOpenChange={() => setSelectedPhotoIndex(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                Photo {selectedPhotoIndex + 1} of {selectedAttempt.photos.length}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <img
                src={selectedAttempt.photos[selectedPhotoIndex].url}
                alt={selectedAttempt.photos[selectedPhotoIndex].caption || `Photo ${selectedPhotoIndex + 1}`}
                className="w-full h-auto max-h-[70vh] object-contain rounded-lg"
              />
              {selectedAttempt.photos[selectedPhotoIndex].caption && (
                <p className="text-center text-gray-700">
                  {selectedAttempt.photos[selectedPhotoIndex].caption}
                </p>
              )}
              <div className="flex justify-center space-x-2">
                {selectedPhotoIndex > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => setSelectedPhotoIndex(selectedPhotoIndex - 1)}
                  >
                    Previous
                  </Button>
                )}
                {selectedPhotoIndex < selectedAttempt.photos.length - 1 && (
                  <Button
                    variant="outline"
                    onClick={() => setSelectedPhotoIndex(selectedPhotoIndex + 1)}
                  >
                    Next
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AttemptsList;
