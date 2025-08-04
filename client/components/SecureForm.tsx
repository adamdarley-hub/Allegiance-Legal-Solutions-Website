import React, { useState, useEffect, useCallback } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, AlertTriangle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { 
  sanitizeInput, 
  validateField, 
  validationRules, 
  secureSubmit, 
  logAuditEvent, 
  validateSession,
  hasPermission 
} from '../utils/soc2Security';

interface SecureFieldProps {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'phone' | 'password' | 'textarea';
  required?: boolean;
  validation?: Array<(val: any) => boolean>;
  sensitive?: boolean;
  placeholder?: string;
  maxLength?: number;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  'aria-describedby'?: string;
}

export const SecureField: React.FC<SecureFieldProps> = ({
  name,
  label,
  type = 'text',
  required = false,
  validation = [],
  sensitive = false,
  placeholder,
  maxLength,
  value = '',
  onChange,
  disabled = false,
  className = '',
  'aria-describedby': ariaDescribedBy
}) => {
  const [fieldValue, setFieldValue] = useState(value);
  const [error, setError] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTouched, setIsTouched] = useState(false);

  // Validate field on change
  const handleChange = useCallback((newValue: string) => {
    const sanitizedValue = sanitizeInput(newValue);
    setFieldValue(sanitizedValue);
    
    if (onChange) {
      onChange(sanitizedValue);
    }
    
    // Validate if field has been touched
    if (isTouched && validation.length > 0) {
      const validationResult = validateField(sanitizedValue, validation, label);
      setError(validationResult.isValid ? '' : validationResult.error || '');
    }
  }, [validation, label, isTouched, onChange]);

  const handleBlur = useCallback(() => {
    setIsTouched(true);
    
    // Run validation on blur
    if (validation.length > 0) {
      const validationResult = validateField(fieldValue, validation, label);
      setError(validationResult.isValid ? '' : validationResult.error || '');
    }
    
    // Log sensitive field access for audit
    if (sensitive) {
      const session = validateSession();
      if (session) {
        logAuditEvent({
          eventType: 'sensitive_field_access',
          userId: session.userId,
          userRole: session.role,
          resource: 'form_field',
          action: 'blur',
          details: { fieldName: name, fieldType: type }
        });
      }
    }
  }, [fieldValue, validation, label, sensitive, name, type]);

  const fieldId = `secure-${name}`;
  const errorId = `${fieldId}-error`;
  const hasError = error && isTouched;

  const commonProps = {
    id: fieldId,
    name,
    value: fieldValue,
    placeholder: placeholder || `Enter ${label.toLowerCase()}`,
    maxLength,
    disabled,
    required,
    'aria-invalid': hasError,
    'aria-describedby': hasError ? errorId : ariaDescribedBy,
    'data-sensitive': sensitive,
    'data-field-type': type,
    className: `${className} ${hasError ? 'border-red-500' : ''} ${sensitive ? 'bg-yellow-50' : ''}`,
    onBlur: handleBlur,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => 
      handleChange(e.target.value)
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={fieldId} className="flex items-center gap-2">
        {label}
        {required && <span className="text-red-500" aria-label="required">*</span>}
        {sensitive && (
          <Shield className="h-3 w-3 text-amber-500" title="Sensitive information" />
        )}
      </Label>
      
      <div className="relative">
        {type === 'textarea' ? (
          <Textarea
            {...commonProps}
            rows={4}
          />
        ) : (
          <Input
            {...commonProps}
            type={type === 'password' && showPassword ? 'text' : type}
          />
        )}
        
        {type === 'password' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        )}
      </div>
      
      {hasError && (
        <div id={errorId} className="flex items-center gap-2 text-sm text-red-600" role="alert">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}
      
      {sensitive && (
        <div className="text-xs text-amber-600 flex items-center gap-1">
          <Shield className="h-3 w-3" />
          Sensitive information - access logged for compliance
        </div>
      )}
    </div>
  );
};

interface SecureFormProps {
  title: string;
  endpoint: string;
  eventType: string;
  requiredPermission?: string;
  onSuccess?: (result: any) => void;
  onError?: (error: Error) => void;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}

export const SecureForm: React.FC<SecureFormProps> = ({
  title,
  endpoint,
  eventType,
  requiredPermission,
  onSuccess,
  onError,
  children,
  submitLabel = 'Submit',
  className = ''
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [hasPermissionAccess, setHasPermissionAccess] = useState(true);

  useEffect(() => {
    // Check permissions if required
    if (requiredPermission) {
      const session = validateSession();
      if (!session || !hasPermission(session.role, requiredPermission)) {
        setHasPermissionAccess(false);
        logAuditEvent({
          eventType: 'unauthorized_access_attempt',
          userId: session?.userId || 'anonymous',
          userRole: session?.role || 'none',
          resource: 'form',
          action: 'access_denied',
          details: { requiredPermission, formTitle: title }
        });
      }
    }
  }, [requiredPermission, title]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!hasPermissionAccess) {
      setSubmitError('You do not have permission to perform this action.');
      return;
    }

    const session = validateSession();
    if (!session) {
      setSubmitError('Your session has expired. Please log in again.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      // Collect form data
      const formData = new FormData(e.currentTarget);
      const data: Record<string, any> = {};
      
      for (const [key, value] of formData.entries()) {
        data[key] = value;
      }

      // Submit securely
      const result = await secureSubmit(endpoint, data, eventType);
      
      if (onSuccess) {
        onSuccess(result);
      }
    } catch (error) {
      const errorMessage = (error as Error).message;
      setSubmitError(errorMessage);
      
      if (onError) {
        onError(error as Error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hasPermissionAccess) {
    return (
      <Alert className="border-red-200 bg-red-50">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800">
          Access Denied: You do not have permission to access this form.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${className}`} noValidate>
      <div className="flex items-center gap-2 pb-4 border-b">
        <Shield className="h-5 w-5 text-green-600" />
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
          SOC 2 Secure
        </div>
      </div>
      
      {children}
      
      {submitError && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {submitError}
          </AlertDescription>
        </Alert>
      )}
      
      <div className="flex items-center justify-between pt-4 border-t">
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <CheckCircle className="h-3 w-3 text-green-500" />
          All data encrypted and audit-logged
        </div>
        
        <Button 
          type="submit" 
          disabled={isSubmitting}
          className="min-w-[120px]"
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Submitting...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
};

export default SecureForm;
