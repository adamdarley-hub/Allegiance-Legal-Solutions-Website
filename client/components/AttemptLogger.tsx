import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import {
  Camera,
  MapPin,
  Clock,
  Save,
  X,
  Upload,
  Image as ImageIcon,
  Mic,
  MicOff,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Info,
  User,
  Navigation,
  Smartphone,
  Monitor,
  Trash2,
  Edit,
  ZoomIn,
  Download,
  Copy,
  MapIcon,
  Navigation,
  Target
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  ServeAttempt, 
  AttemptOutcome, 
  AttemptType, 
  ContactRelationship,
  AttemptLocation,
  AttemptPhoto,
  AttemptContact,
  ATTEMPT_OUTCOME_LABELS,
  ATTEMPT_TYPE_LABELS,
  CONTACT_RELATIONSHIP_LABELS,
  isSuccessfulOutcome,
  requiresFollowUpOutcome
} from '../../shared/types/attempts';

interface AttemptLoggerProps {
  jobId: string;
  jobNumber?: string;
  serviceAddress?: string;
  onAttemptLogged?: (attempt: ServeAttempt) => void;
  onCancel?: () => void;
  mode?: 'mobile' | 'desktop';
  existingAttempt?: ServeAttempt; // For editing
}

interface LocationState {
  requesting: boolean;
  granted: boolean;
  error?: string;
  location?: AttemptLocation;
}

interface PhotoState {
  file: File;
  preview: string;
  uploading: boolean;
  uploaded: boolean;
  url?: string;
  caption?: string;
}

interface VoiceRecordingState {
  isRecording: boolean;
  mediaRecorder?: MediaRecorder;
  audioBlob?: Blob;
  audioUrl?: string;
  duration: number;
  error?: string;
}

const AttemptLogger: React.FC<AttemptLoggerProps> = ({
  jobId,
  jobNumber,
  serviceAddress,
  onAttemptLogged,
  onCancel,
  mode = 'desktop',
  existingAttempt
}) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form data
  const [outcome, setOutcome] = useState<AttemptOutcome | ''>('');
  const [outcomeOther, setOutcomeOther] = useState('');
  const [attemptType, setAttemptType] = useState<AttemptType>('personal');
  const [attemptTypeOther, setAttemptTypeOther] = useState('');
  const [notes, setNotes] = useState('');
  
  // Contact information
  const [contact, setContact] = useState<Partial<AttemptContact>>({
    relationship: 'unknown'
  });
  
  // Location state
  const [locationState, setLocationState] = useState<LocationState>({
    requesting: false,
    granted: false
  });
  
  // Photo state
  const [photos, setPhotos] = useState<PhotoState[]>([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  
  // Voice recording state
  const [voiceRecording, setVoiceRecording] = useState<VoiceRecordingState>({
    isRecording: false,
    duration: 0
  });
  
  // Progressive disclosure state
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showContactDetails, setShowContactDetails] = useState(false);

  const isMobile = mode === 'mobile' || window.innerWidth < 768;
  const isEditing = !!existingAttempt;

  // Initialize form with existing attempt data
  useEffect(() => {
    if (existingAttempt) {
      setOutcome(existingAttempt.outcome);
      setOutcomeOther(existingAttempt.outcomeOther || '');
      setAttemptType(existingAttempt.attemptType);
      setAttemptTypeOther(existingAttempt.attemptTypeOther || '');
      setNotes(existingAttempt.notes);
      if (existingAttempt.contact) {
        setContact(existingAttempt.contact);
      }
      // Note: Photos and location would need special handling for editing
    }
  }, [existingAttempt]);

  // Get current location
  const requestLocation = useCallback(async () => {
    setLocationState(prev => ({ ...prev, requesting: true, error: undefined }));
    
    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this device');
      }
      
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 60000
          }
        );
      });
      
      const location: AttemptLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        capturedAt: new Date().toISOString(),
        method: 'gps'
      };
      
      // Try to reverse geocode with Radar.io
      try {
        const response = await fetch(`/api/radar/geocode/reverse?lat=${location.latitude}&lng=${location.longitude}`);
        if (response.ok) {
          const data = await response.json();
          if (data.address) {
            location.address = data.address.formattedAddress;
            location.city = data.address.city;
            location.state = data.address.stateCode;
            location.zipCode = data.address.postalCode;
            location.county = data.address.county;
            location.method = 'radar';
          }
        }
      } catch (geocodeError) {
        console.warn('Reverse geocoding failed, using GPS coordinates only:', geocodeError);
      }
      
      setLocationState({
        requesting: false,
        granted: true,
        location
      });
      
      toast.success('Location captured successfully');
      
    } catch (error: any) {
      console.error('Location error:', error);
      setLocationState({
        requesting: false,
        granted: false,
        error: error.message
      });
      toast.error(`Failed to get location: ${error.message}`);
    }
  }, []);

  // Auto-request location on component mount
  useEffect(() => {
    if (!isEditing) {
      requestLocation();
    }
  }, [requestLocation, isEditing]);

  // Handle photo uploads
  const handlePhotoSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file`);
        return;
      }
      
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error(`${file.name} is too large. Maximum size is 10MB`);
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const newPhoto: PhotoState = {
          file,
          preview: e.target?.result as string,
          uploading: false,
          uploaded: false
        };
        
        setPhotos(prev => [...prev, newPhoto]);
      };
      reader.readAsDataURL(file);
    });
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  // Remove photo
  const removePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Update photo caption
  const updatePhotoCaption = useCallback((index: number, caption: string) => {
    setPhotos(prev => prev.map((photo, i) => 
      i === index ? { ...photo, caption } : photo
    ));
  }, []);

  // Voice recording functions
  const startVoiceRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaRecorder.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setVoiceRecording(prev => ({
          ...prev,
          isRecording: false,
          audioBlob,
          audioUrl,
          mediaRecorder: undefined
        }));
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setVoiceRecording(prev => ({
        ...prev,
        isRecording: true,
        mediaRecorder,
        duration: 0,
        error: undefined
      }));
      
      // Start duration timer
      const startTime = Date.now();
      const timer = setInterval(() => {
        setVoiceRecording(prev => {
          if (!prev.isRecording) {
            clearInterval(timer);
            return prev;
          }
          return { ...prev, duration: Math.floor((Date.now() - startTime) / 1000) };
        });
      }, 1000);
      
    } catch (error: any) {
      console.error('Voice recording error:', error);
      setVoiceRecording(prev => ({
        ...prev,
        error: error.message
      }));
      toast.error('Failed to start voice recording');
    }
  }, []);

  const stopVoiceRecording = useCallback(() => {
    if (voiceRecording.mediaRecorder && voiceRecording.isRecording) {
      voiceRecording.mediaRecorder.stop();
    }
  }, [voiceRecording.mediaRecorder, voiceRecording.isRecording]);

  const clearVoiceRecording = useCallback(() => {
    if (voiceRecording.audioUrl) {
      URL.revokeObjectURL(voiceRecording.audioUrl);
    }
    setVoiceRecording({
      isRecording: false,
      duration: 0
    });
  }, [voiceRecording.audioUrl]);

  // Form validation
  const validateForm = (): boolean => {
    if (!outcome) {
      toast.error('Please select an outcome');
      return false;
    }
    
    if (outcome === 'other' && !outcomeOther.trim()) {
      toast.error('Please specify the other outcome');
      return false;
    }
    
    if (!locationState.location && !isEditing) {
      toast.error('Location is required. Please enable location access and try again');
      return false;
    }
    
    if (attemptType === 'other' && !attemptTypeOther.trim()) {
      toast.error('Please specify the other attempt type');
      return false;
    }
    
    if (contact.relationship === 'other' && !contact.relationshipOther?.trim()) {
      toast.error('Please specify the other relationship');
      return false;
    }
    
    return true;
  };

  // Submit attempt
  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    try {
      // Upload photos first
      const uploadedPhotos: AttemptPhoto[] = [];
      
      for (const photo of photos) {
        if (!photo.uploaded) {
          const formData = new FormData();
          formData.append('file', photo.file);
          formData.append('jobId', jobId);
          formData.append('caption', photo.caption || '');
          
          const uploadResponse = await fetch('/api/attempts/upload-photo', {
            method: 'POST',
            body: formData
          });
          
          if (uploadResponse.ok) {
            const uploadData = await uploadResponse.json();
            uploadedPhotos.push(uploadData.photo);
          } else {
            throw new Error(`Failed to upload ${photo.file.name}`);
          }
        }
      }
      
      // Upload voice recording if present
      let voiceNotes = undefined;
      if (voiceRecording.audioBlob) {
        const voiceFormData = new FormData();
        voiceFormData.append('voice', voiceRecording.audioBlob, 'voice-note.wav');
        voiceFormData.append('duration', voiceRecording.duration.toString());
        voiceFormData.append('jobId', jobId);
        
        const voiceResponse = await fetch('/api/attempts/upload-voice', {
          method: 'POST',
          body: voiceFormData
        });
        
        if (voiceResponse.ok) {
          const voiceData = await voiceResponse.json();
          voiceNotes = [voiceData.voiceNote];
        }
      }
      
      // Create attempt object
      const attemptData: Partial<ServeAttempt> = {
        jobId,
        outcome: outcome as AttemptOutcome,
        outcomeOther: outcome === 'other' ? outcomeOther : undefined,
        attemptType,
        attemptTypeOther: attemptType === 'other' ? attemptTypeOther : undefined,
        notes: notes.trim(),
        photos: uploadedPhotos,
        voiceNotes,
        location: locationState.location,
        contact: showContactDetails && contact.name ? contact as AttemptContact : undefined,
        isSuccessful: isSuccessfulOutcome(outcome as AttemptOutcome),
        requiresFollowUp: requiresFollowUpOutcome(outcome as AttemptOutcome),
        deviceInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          isMobile,
          location: isMobile ? 'Mobile Device' : 'Desktop Computer'
        }
      };
      
      // Submit attempt
      const response = await fetch(
        isEditing ? `/api/attempts/${existingAttempt!.id}` : '/api/attempts',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(attemptData)
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        toast.success(`Attempt ${isEditing ? 'updated' : 'logged'} successfully`);
        
        if (onAttemptLogged) {
          onAttemptLogged(data.attempt);
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to ${isEditing ? 'update' : 'log'} attempt`);
      }
      
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.message || `Failed to ${isEditing ? 'update' : 'log'} attempt`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepIndicator = () => {
    if (!isMobile) return null;
    
    const totalSteps = 3;
    return (
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Step {currentStep} of {totalSteps}</span>
          <span className="text-xs text-muted-foreground">
            {currentStep === 1 && 'Basic Info'}
            {currentStep === 2 && 'Photos & Notes'}
            {currentStep === 3 && 'Review & Submit'}
          </span>
        </div>
        <Progress value={(currentStep / totalSteps) * 100} className="h-1" />
      </div>
    );
  };

  const renderLocationStatus = () => (
    <Card className={`mb-4 ${locationState.granted ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}`}>
      <CardContent className="pt-3">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            {locationState.requesting ? (
              <Navigation className="h-5 w-5 text-blue-500 animate-spin" />
            ) : locationState.granted ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">
                {locationState.requesting ? 'Capturing Location...' :
                 locationState.granted ? 'Location Captured' :
                 'Location Required'}
              </h4>
              {!locationState.requesting && !locationState.granted && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={requestLocation}
                  className="text-xs"
                >
                  <Target className="h-3 w-3 mr-1" />
                  Get Location
                </Button>
              )}
            </div>
            
            {locationState.location && (
              <div className="mt-1 text-xs text-muted-foreground">
                {locationState.location.address ? (
                  <span>{locationState.location.address}</span>
                ) : (
                  <span>
                    {locationState.location.latitude.toFixed(6)}, {locationState.location.longitude.toFixed(6)}
                    {locationState.location.accuracy && ` (±${Math.round(locationState.location.accuracy)}m)`}
                  </span>
                )}
              </div>
            )}
            
            {locationState.error && (
              <div className="mt-1 text-xs text-red-600">
                {locationState.error}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderBasicForm = () => (
    <div className="space-y-4">
      {/* Outcome */}
      <div>
        <Label htmlFor="outcome" className="flex items-center">
          <Target className="h-4 w-4 mr-2" />
          Outcome *
        </Label>
        <Select value={outcome} onValueChange={(value) => setOutcome(value as AttemptOutcome)}>
          <SelectTrigger>
            <SelectValue placeholder="What happened?" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ATTEMPT_OUTCOME_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{value === 'served' ? '✅' : value === 'no_answer' ? '🔇' : value === 'refused' ? '❌' : '📄'}</span>
                  <span>{label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {outcome === 'other' && (
          <Input
            placeholder="Specify other outcome..."
            value={outcomeOther}
            onChange={(e) => setOutcomeOther(e.target.value)}
            className="mt-2"
          />
        )}
      </div>

      {/* Attempt Type */}
      <div>
        <Label htmlFor="attemptType">Attempt Type</Label>
        <Select value={attemptType} onValueChange={(value) => setAttemptType(value as AttemptType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ATTEMPT_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {attemptType === 'other' && (
          <Input
            placeholder="Specify other attempt type..."
            value={attemptTypeOther}
            onChange={(e) => setAttemptTypeOther(e.target.value)}
            className="mt-2"
          />
        )}
      </div>

      {/* Contact Details Toggle */}
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="showContact"
          checked={showContactDetails}
          onChange={(e) => setShowContactDetails(e.target.checked)}
          className="rounded"
        />
        <Label htmlFor="showContact" className="text-sm">
          Add contact details
        </Label>
      </div>

      {/* Contact Details */}
      {showContactDetails && (
        <Card className="p-4 bg-gray-50">
          <div className="space-y-3">
            <div>
              <Label htmlFor="contactName">Person Contacted</Label>
              <Input
                id="contactName"
                placeholder="Name of person you spoke with"
                value={contact.name || ''}
                onChange={(e) => setContact(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="relationship">Relationship to Recipient</Label>
              <Select 
                value={contact.relationship} 
                onValueChange={(value) => setContact(prev => ({ ...prev, relationship: value as ContactRelationship }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CONTACT_RELATIONSHIP_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {contact.relationship === 'other' && (
                <Input
                  placeholder="Specify relationship..."
                  value={contact.relationshipOther || ''}
                  onChange={(e) => setContact(prev => ({ ...prev, relationshipOther: e.target.value }))}
                  className="mt-2"
                />
              )}
            </div>

            <div>
              <Label htmlFor="contactDescription">Description</Label>
              <Input
                id="contactDescription"
                placeholder="Brief description (optional)"
                value={contact.description || ''}
                onChange={(e) => setContact(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
          </div>
        </Card>
      )}
    </div>
  );

  const renderPhotosAndNotes = () => (
    <div className="space-y-4">
      {/* Photos */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="flex items-center">
            <Camera className="h-4 w-4 mr-2" />
            Photos
          </Label>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= 10}
          >
            <Upload className="h-4 w-4 mr-2" />
            Add Photos
          </Button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          capture="environment"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        
        {photos.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {photos.map((photo, index) => (
              <div key={index} className="relative group">
                <img
                  src={photo.preview}
                  alt={`Photo ${index + 1}`}
                  className="w-full h-24 object-cover rounded-lg border"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removePhoto(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute bottom-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => setSelectedPhotoIndex(index)}
                >
                  <ZoomIn className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}
        
        {photos.length === 0 && (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <Camera className="h-8 w-8 mx-auto text-gray-400 mb-2" />
            <p className="text-sm text-gray-600">No photos added</p>
            <p className="text-xs text-gray-400">Tap "Add Photos" to capture images</p>
          </div>
        )}
      </div>

      {/* Voice Notes */}
      <div>
        <Label className="flex items-center">
          <Mic className="h-4 w-4 mr-2" />
          Voice Notes
        </Label>
        
        <div className="mt-2 space-y-2">
          {!voiceRecording.audioUrl ? (
            <div className="flex items-center space-x-2">
              <Button
                variant={voiceRecording.isRecording ? "destructive" : "outline"}
                size="sm"
                onClick={voiceRecording.isRecording ? stopVoiceRecording : startVoiceRecording}
                disabled={voiceRecording.error !== undefined}
              >
                {voiceRecording.isRecording ? (
                  <>
                    <MicOff className="h-4 w-4 mr-2" />
                    Stop ({voiceRecording.duration}s)
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 mr-2" />
                    Start Recording
                  </>
                )}
              </Button>
              
              {voiceRecording.isRecording && (
                <div className="flex items-center space-x-2 text-red-600">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-sm">Recording...</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded-lg">
              <audio controls src={voiceRecording.audioUrl} className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                onClick={clearVoiceRecording}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
          
          {voiceRecording.error && (
            <p className="text-sm text-red-600">{voiceRecording.error}</p>
          )}
        </div>
      </div>

      {/* Notes */}
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Additional details about this attempt..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={isMobile ? 3 : 4}
          className="resize-none"
        />
      </div>
    </div>
  );

  const renderSummary = () => (
    <div className="space-y-4">
      <Card className="p-4 bg-gray-50">
        <h4 className="font-medium mb-3">Attempt Summary</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Outcome:</span>
            <span className="font-medium">
              {outcome ? ATTEMPT_OUTCOME_LABELS[outcome as AttemptOutcome] : 'Not selected'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Type:</span>
            <span>{ATTEMPT_TYPE_LABELS[attemptType]}</span>
          </div>
          <div className="flex justify-between">
            <span>Photos:</span>
            <span>{photos.length} attached</span>
          </div>
          <div className="flex justify-between">
            <span>Voice Notes:</span>
            <span>{voiceRecording.audioUrl ? 'Yes' : 'None'}</span>
          </div>
          <div className="flex justify-between">
            <span>Location:</span>
            <span>{locationState.granted ? 'Captured' : 'Missing'}</span>
          </div>
          {showContactDetails && contact.name && (
            <div className="flex justify-between">
              <span>Contact:</span>
              <span>{contact.name}</span>
            </div>
          )}
        </div>
      </Card>
      
      {notes && (
        <Card className="p-4">
          <h4 className="font-medium mb-2">Notes</h4>
          <p className="text-sm text-gray-700">{notes}</p>
        </Card>
      )}
    </div>
  );

  // Mobile multi-step interface
  if (isMobile) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-semibold">
                {isEditing ? 'Edit Attempt' : 'Log Serve Attempt'}
              </h1>
              <Button variant="ghost" size="sm" onClick={onCancel}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            {jobNumber && (
              <p className="text-sm text-muted-foreground">Job #{jobNumber}</p>
            )}
          </div>

          {renderStepIndicator()}
          {renderLocationStatus()}

          {/* Step Content */}
          <div className="bg-white rounded-lg p-4 mb-4">
            {currentStep === 1 && renderBasicForm()}
            {currentStep === 2 && renderPhotosAndNotes()}
            {currentStep === 3 && renderSummary()}
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => {
                if (currentStep === 1) {
                  onCancel?.();
                } else {
                  setCurrentStep(prev => prev - 1);
                }
              }}
              disabled={isSubmitting}
            >
              {currentStep === 1 ? 'Cancel' : 'Back'}
            </Button>
            
            <Button
              onClick={() => {
                if (currentStep === 3) {
                  handleSubmit();
                } else {
                  setCurrentStep(prev => prev + 1);
                }
              }}
              disabled={isSubmitting || (currentStep === 1 && !outcome)}
            >
              {isSubmitting ? (
                'Submitting...'
              ) : currentStep === 3 ? (
                isEditing ? 'Update Attempt' : 'Log Attempt'
              ) : (
                'Next'
              )}
            </Button>
          </div>
        </div>

        {/* Photo Preview Modal */}
        {selectedPhotoIndex !== null && (
          <Dialog open onOpenChange={() => setSelectedPhotoIndex(null)}>
            <DialogContent className="max-w-full max-h-full p-2">
              <img
                src={photos[selectedPhotoIndex].preview}
                alt={`Photo ${selectedPhotoIndex + 1}`}
                className="w-full h-auto max-h-[80vh] object-contain"
              />
              <div className="mt-2">
                <Input
                  placeholder="Add caption..."
                  value={photos[selectedPhotoIndex].caption || ''}
                  onChange={(e) => updatePhotoCaption(selectedPhotoIndex, e.target.value)}
                />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    );
  }

  // Desktop interface - single page
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {isEditing ? 'Edit Serve Attempt' : 'Log Serve Attempt'}
            </h1>
            {jobNumber && (
              <p className="text-muted-foreground">Job #{jobNumber}</p>
            )}
            {serviceAddress && (
              <p className="text-sm text-muted-foreground mt-1">
                <MapPin className="h-4 w-4 inline mr-1" />
                {serviceAddress}
              </p>
            )}
          </div>
          <Button variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          {renderLocationStatus()}
          
          <Card>
            <CardHeader>
              <CardTitle>Attempt Details</CardTitle>
            </CardHeader>
            <CardContent>
              {renderBasicForm()}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Photos & Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {renderPhotosAndNotes()}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {renderSummary()}
          
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || !outcome || !locationState.granted}
            className="w-full"
            size="lg"
          >
            {isSubmitting ? (
              'Submitting...'
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {isEditing ? 'Update Attempt' : 'Log Attempt'}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {selectedPhotoIndex !== null && (
        <Dialog open onOpenChange={() => setSelectedPhotoIndex(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Photo {selectedPhotoIndex + 1}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <img
                src={photos[selectedPhotoIndex].preview}
                alt={`Photo ${selectedPhotoIndex + 1}`}
                className="w-full h-auto max-h-96 object-contain rounded-lg"
              />
              <div>
                <Label htmlFor="photoCaption">Caption</Label>
                <Input
                  id="photoCaption"
                  placeholder="Add a caption for this photo..."
                  value={photos[selectedPhotoIndex].caption || ''}
                  onChange={(e) => updatePhotoCaption(selectedPhotoIndex, e.target.value)}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AttemptLogger;
