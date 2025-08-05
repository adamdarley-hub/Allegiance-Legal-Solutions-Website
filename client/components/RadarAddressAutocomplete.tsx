import { useState, useEffect, useRef } from "react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Card, CardContent } from "./ui/card";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import { Alert, AlertDescription } from "./ui/alert";
import {
  MapPin,
  Search,
  AlertCircle,
  CheckCircle,
  Navigation,
  Clock,
  MapIcon,
} from "lucide-react";
import { cn } from "../lib/utils";
import { radarService, type RadarPlace, type ParsedAddress } from "../services/radarService";
import { zipCodeService } from "../services/zipCodeService";

interface AddressData {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  state?: string;
  county?: string;
  zipCode?: string;
  country?: string;
  formattedAddress: string;
  placeId?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

interface RadarAddressAutocompleteProps {
  onAddressSelect: (addressData: AddressData) => void;
  placeholder?: string;
  defaultValue?: string;
  className?: string;
  label?: string;
  required?: boolean;
  allowManualEntry?: boolean;
  showCoordinates?: boolean;
  enableGeolocation?: boolean;
}

const RadarAddressAutocomplete: React.FC<RadarAddressAutocompleteProps> = ({
  onAddressSelect,
  placeholder = "Enter address...",
  defaultValue = "",
  className,
  label,
  required = false,
  allowManualEntry = true,
  showCoordinates = false,
  enableGeolocation = false,
}) => {
  const [inputValue, setInputValue] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isManualMode, setIsManualMode] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [selectedAddress, setSelectedAddress] = useState<AddressData | null>(null);
  const [validationStatus, setValidationStatus] = useState<'none' | 'validating' | 'valid' | 'invalid'>('none');
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // Check API availability on mount
  useEffect(() => {
    checkApiStatus();
  }, []);

  const checkApiStatus = async () => {
    try {
      const status = await radarService.getStatus();
      setApiAvailable(status.available);
      if (!status.available && allowManualEntry) {
        setIsManualMode(true);
      }
    } catch (error) {
      console.warn('Failed to check Radar API status:', error);
      setApiAvailable(false);
      if (allowManualEntry) {
        setIsManualMode(true);
      }
    }
  };

  // Non-blocking search function that runs completely in background
  const debouncedSearch = (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoading(false);
      return;
    }

    // Show loading but never block input
    setIsLoading(true);

    // Create a timeout to prevent hanging on slow/failed API calls
    const timeoutId = setTimeout(() => {
      setIsLoading(false);
      console.warn('Radar API timeout - continuing without suggestions');
    }, 3000);

    // Run API call completely asynchronously
    radarService.autocomplete(query, {
      country: 'US',
      layers: ['address'],
      limit: 5,
    }).then(results => {
      clearTimeout(timeoutId);
      // Only update if this search is still relevant
      if (inputValue.includes(query) || query.includes(inputValue)) {
        setSuggestions(results || []);
        setShowSuggestions((results || []).length > 0);
        setSelectedIndex(-1);
      }
      setIsLoading(false);
    }).catch(error => {
      clearTimeout(timeoutId);
      console.warn('Radar API failed - creating fallback suggestion:', error);

      // Create a fallback suggestion that users can still select
      const fallbackSuggestion = {
        description: query.trim(),
        place_id: `fallback_${Date.now()}`,
        structured_formatting: {
          main_text: query.trim(),
          secondary_text: 'Enter manually (API unavailable)'
        }
      };

      setSuggestions([fallbackSuggestion]);
      setShowSuggestions(true);
      setIsLoading(false);

      // Auto-enable manual mode for better UX
      if (allowManualEntry && !isManualMode) {
        setIsManualMode(true);
      }
    });
  };

  // Handle input change - completely non-blocking
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // Update input value immediately - never block this
    setInputValue(value);
    setValidationStatus('none');
    setSelectedAddress(null);

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Schedule background API call without blocking input
    if (!isManualMode && apiAvailable && value.length >= 2) {
      debounceRef.current = setTimeout(() => {
        debouncedSearch(value);
      }, 500); // Longer debounce to reduce API calls while maintaining responsiveness
    } else if (value.length < 2) {
      // Clear suggestions for short queries immediately
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoading(false);
    }
  };

  // Handle input focus - show suggestions if we have them
  const handleInputFocus = () => {
    if (suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  // Smart address parser for fallback when API fails
  const parseAddressString = (addressString: string): AddressData => {
    // Parse common address formats: "10512 Cooper Hill Dr, Austin, TX 78758 US"
    const addressRegex = /^(.+?),\s*([^,]+),?\s*([A-Z]{2})\s*(\d{5}(?:-\d{4})?)?/i;
    const match = addressString.match(addressRegex);

    if (match) {
      const [, street, city, state, zipCode] = match;
      return {
        streetNumber: street.split(' ')[0] || '',
        streetName: street.split(' ').slice(1).join(' ') || '',
        city: city.trim(),
        state: state.trim().toUpperCase(),
        zipCode: zipCode?.trim() || '',
        country: 'US',
        formattedAddress: addressString,
        // Try to get county from zip if available
        county: ''
      };
    }

    // Fallback to basic parsing
    return {
      formattedAddress: addressString,
      streetNumber: '',
      streetName: addressString,
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    };
  };

  // Handle suggestion selection
  const handleSuggestionSelect = async (suggestion: any) => {
    console.log('handleSuggestionSelect called with:', suggestion);
    setInputValue(suggestion.description);
    setShowSuggestions(false);
    setIsLoading(true);
    setValidationStatus('validating');

    try {
      // Use geocoding API to get detailed address information
      const results = await radarService.geocode(suggestion.description);

      if (results.length > 0) {
        const place = results[0].place;
        const parsed = radarService.parseAddressComponents(place);

        // Enhance with county lookup if missing
        let county = parsed.county;
        if (!county && parsed.zipCode) {
          try {
            const zipInfo = await zipCodeService.getZipCodeInfo(parsed.zipCode);
            if (zipInfo) {
              county = zipInfo.county;
            }
          } catch (error) {
            console.warn('County lookup failed:', error);
          }
        }

        const addressData: AddressData = {
          streetNumber: parsed.streetNumber,
          streetName: parsed.streetName,
          city: parsed.city,
          state: parsed.state,
          county: county,
          zipCode: parsed.zipCode,
          country: parsed.country,
          formattedAddress: parsed.formattedAddress,
          placeId: place.place_id,
          coordinates: {
            lat: place.geometry.location.lat,
            lng: place.geometry.location.lng,
          },
        };

        console.log('Address data from Radar geocoding:', addressData);
        setSelectedAddress(addressData);
        setValidationStatus('valid');
        onAddressSelect(addressData);
      } else {
        throw new Error('No geocoding results found');
      }
    } catch (error) {
      console.warn('Radar geocoding failed, using smart parsing fallback:', error);

      // Use smart address parsing as fallback
      const parsedAddress = parseAddressString(suggestion.description);

      // Try to enhance with county lookup if we have a zip
      if (parsedAddress.zipCode) {
        try {
          const zipInfo = await zipCodeService.getZipCodeInfo(parsedAddress.zipCode);
          if (zipInfo) {
            parsedAddress.county = zipInfo.county;
          }
        } catch (error) {
          console.warn('County lookup failed:', error);
        }
      }

      console.log('Using fallback parsed address data:', parsedAddress);
      setSelectedAddress(parsedAddress);
      setValidationStatus('valid');
      onAddressSelect(parsedAddress);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle manual address entry
  const handleManualSubmit = async () => {
    if (!inputValue.trim()) return;

    setIsLoading(true);
    setValidationStatus('validating');

    try {
      // Try to validate/geocode the manual address
      const validation = await radarService.validateAddress(inputValue);
      
      if (validation.isValid) {
        // Get detailed information
        const results = await radarService.geocode(inputValue);
        
        if (results.length > 0) {
          const place = results[0].place;
          const parsed = radarService.parseAddressComponents(place);
          
          // Enhance with county lookup if missing
          let county = parsed.county;
          if (!county && parsed.zipCode) {
            try {
              const zipInfo = await zipCodeService.getZipCodeInfo(parsed.zipCode);
              if (zipInfo) {
                county = zipInfo.county;
              }
            } catch (error) {
              console.warn('County lookup failed:', error);
            }
          }

          const addressData: AddressData = {
            streetNumber: parsed.streetNumber,
            streetName: parsed.streetName,
            city: parsed.city,
            state: parsed.state,
            county: county,
            zipCode: parsed.zipCode,
            country: parsed.country,
            formattedAddress: parsed.formattedAddress,
            placeId: place.place_id,
            coordinates: {
              lat: place.geometry.location.lat,
              lng: place.geometry.location.lng,
            },
          };

          setSelectedAddress(addressData);
          setValidationStatus('valid');
          onAddressSelect(addressData);
          return;
        }
      }

      // If validation fails, still allow manual entry but mark as unvalidated
      const manualAddressData: AddressData = {
        formattedAddress: inputValue.trim(),
      };

      setSelectedAddress(manualAddressData);
      setValidationStatus('invalid');
      onAddressSelect(manualAddressData);
      
    } catch (error) {
      console.error('Manual address validation failed:', error);
      
      // Fallback to basic manual entry
      const manualAddressData: AddressData = {
        formattedAddress: inputValue.trim(),
      };

      setSelectedAddress(manualAddressData);
      setValidationStatus('invalid');
      onAddressSelect(manualAddressData);
    } finally {
      setIsLoading(false);
    }
  };

  // Get current location
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser.');
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const place = await radarService.reverseGeocode(latitude, longitude);
          
          if (place) {
            setInputValue(place.formatted_address);
            const parsed = radarService.parseAddressComponents(place);
            
            const addressData: AddressData = {
              streetNumber: parsed.streetNumber,
              streetName: parsed.streetName,
              city: parsed.city,
              state: parsed.state,
              county: parsed.county,
              zipCode: parsed.zipCode,
              country: parsed.country,
              formattedAddress: parsed.formattedAddress,
              placeId: place.place_id,
              coordinates: { lat: latitude, lng: longitude },
            };

            setSelectedAddress(addressData);
            setValidationStatus('valid');
            onAddressSelect(addressData);
          }
        } catch (error) {
          console.error('Reverse geocoding failed:', error);
          alert('Failed to get address for current location.');
        } finally {
          setIsLoading(false);
        }
      },
      (error) => {
        setIsLoading(false);
        console.error('Geolocation error:', error);
        alert('Failed to get current location. Please enter address manually.');
      }
    );
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'Enter' && isManualMode) {
        e.preventDefault();
        handleManualSubmit();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSuggestionSelect(suggestions[selectedIndex]);
        } else if (isManualMode) {
          handleManualSubmit();
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Minimal click outside handling - only close suggestions, never lose input focus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;

      // Only close suggestions if clicking far outside - never affect input focus
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(target) &&
        !inputRef.current?.contains(target) &&
        target.tagName !== 'INPUT' &&
        target.tagName !== 'BUTTON'
      ) {
        setShowSuggestions(false);
        // Never call blur or affect focus - just close suggestions
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const getValidationIcon = () => {
    switch (validationStatus) {
      case 'validating':
        return <Clock className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'valid':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'invalid':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return null;
    }
  };

  return (
    <div className={cn("space-y-2 radar-address-container", className)}>
      {label && (
        <Label htmlFor="address-input" className="text-sm font-medium">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </Label>
      )}

      <div className="relative">
        <div className="flex space-x-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              ref={inputRef}
              id="address-input"
              type="text"
              placeholder={placeholder}
              value={inputValue}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              onBlur={(e) => {
                // Only blur if user explicitly clicks far outside the component
                const relatedTarget = e.relatedTarget as Element;

                // Keep input focused in most cases - only blur for very specific scenarios
                if (
                  !relatedTarget ||
                  suggestionsRef.current?.contains(relatedTarget) ||
                  relatedTarget.closest('.radar-address-container') ||
                  relatedTarget.closest('input') ||
                  relatedTarget.closest('button') ||
                  relatedTarget.closest('.client-search-container')
                ) {
                  // Prevent blur and keep field active
                  e.preventDefault();
                  if (inputRef.current) {
                    inputRef.current.focus();
                  }
                  return;
                }

                // Only close suggestions if truly clicking outside
                setShowSuggestions(false);
              }}
              onKeyDown={handleKeyDown}
              className={cn(
                "pl-10 pr-10",
                validationStatus === 'valid' && "border-green-500",
                validationStatus === 'invalid' && "border-yellow-500"
              )}
              autoComplete="off"
            />
            
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              {isLoading ? (
                <Search className="h-4 w-4 text-blue-400 animate-spin" />
              ) : (
                getValidationIcon()
              )}
            </div>
          </div>

          {enableGeolocation && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleGetCurrentLocation}
              disabled={isLoading}
              title="Use current location"
            >
              <Navigation className="h-4 w-4" />
            </Button>
          )}

          {allowManualEntry && !apiAvailable && (
            <Button
              type="button"
              variant="outline"
              onClick={handleManualSubmit}
              disabled={isLoading || !inputValue.trim()}
            >
              Validate
            </Button>
          )}
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <Card 
            ref={suggestionsRef}
            className="absolute z-50 w-full mt-1 shadow-lg border-gray-200"
          >
            <CardContent className="p-0">
              {suggestions.map((suggestion, index) => (
                <div
                  key={suggestion.place_id || `suggestion-${index}`}
                  className={cn(
                    "px-4 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-b-0",
                    selectedIndex === index && "bg-blue-50"
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleSuggestionSelect(suggestion);
                  }}
                  onMouseDown={(e) => {
                    // Prevent the input from losing focus when clicking suggestion
                    e.preventDefault();
                  }}
                >
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {suggestion.structured_formatting.main_text}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {suggestion.structured_formatting.secondary_text}
                      </p>
                      {/* Full address preview */}
                      <p className="text-xs text-blue-600 mt-1 truncate font-medium">
                        {suggestion.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Status indicators */}
      {!apiAvailable && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Address suggestions temporarily unavailable. Manual entry enabled.
          </AlertDescription>
        </Alert>
      )}

      {selectedAddress && showCoordinates && selectedAddress.coordinates && (
        <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
          <strong>Coordinates:</strong> {selectedAddress.coordinates.lat.toFixed(6)}, {selectedAddress.coordinates.lng.toFixed(6)}
        </div>
      )}

      {/* Address preview */}
      {selectedAddress && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Badge key="status" variant={validationStatus === 'valid' ? 'default' : 'secondary'}>
              {validationStatus === 'valid' ? 'Verified Address' : 'Manual Entry'}
            </Badge>
            {selectedAddress.county && (
              <Badge key="county" variant="outline">
                {selectedAddress.county} County
              </Badge>
            )}
          </div>
        </div>
      )}

      {isManualMode && allowManualEntry && (
        <p className="text-xs text-gray-500">
          <MapIcon className="inline h-3 w-3 mr-1" />
          Manual address entry mode. Press Enter or click Validate to confirm.
        </p>
      )}
    </div>
  );
};

export default RadarAddressAutocomplete;
