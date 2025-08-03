import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { MapPin, Search, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import zipCodeService, { ZipCodeData } from '../services/zipCodeService';

// Declare Google Maps types
declare global {
  interface Window {
    google: any;
    initGooglePlaces: () => void;
  }
}

export interface AddressData {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  stateAbbr: string;
  zipCode: string;
  county: string;
  formattedAddress?: string;
  placeId?: string;
}

interface AddressAutocompleteProps {
  onAddressChange: (address: AddressData) => void;
  initialAddress?: Partial<AddressData>;
  required?: boolean;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  onAddressChange,
  initialAddress,
  required = false,
  label = "Address",
  placeholder = "Start typing an address...",
  disabled = false
}) => {
  const [searchTerm, setSearchTerm] = useState(initialAddress?.formattedAddress || '');
  const [predictions, setPredictions] = useState<any[]>([]);
  const [showPredictions, setShowPredictions] = useState(false);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [isLoadingCounty, setIsLoadingCounty] = useState(false);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const [googleMapsError, setGoogleMapsError] = useState<string | null>(null);
  const [manualEntry, setManualEntry] = useState(false);
  const [validationStatus, setValidationStatus] = useState<'valid' | 'invalid' | null>(null);
  
  const [addressData, setAddressData] = useState<AddressData>({
    addressLine1: initialAddress?.addressLine1 || '',
    addressLine2: initialAddress?.addressLine2 || '',
    city: initialAddress?.city || '',
    state: initialAddress?.state || '',
    stateAbbr: initialAddress?.stateAbbr || '',
    zipCode: initialAddress?.zipCode || '',
    county: initialAddress?.county || '',
    formattedAddress: initialAddress?.formattedAddress || '',
    placeId: initialAddress?.placeId || ''
  });

  const autocompleteService = useRef<any>(null);
  const placesService = useRef<any>(null);
  const searchTimeout = useRef<NodeJS.Timeout>();
  const inputRef = useRef<HTMLInputElement>(null);

  // Load Google Maps API
  useEffect(() => {
    const loadGoogleMaps = () => {
      // Check if API key is available
      const apiKey = import.meta.env.VITE_GOOGLE_PLACES_API_KEY;

      if (!apiKey || apiKey === 'your_google_places_api_key_here') {
        setGoogleMapsError('Google Places API key not configured. Please add VITE_GOOGLE_PLACES_API_KEY to your .env file.');
        setManualEntry(true); // Default to manual entry
        return;
      }

      if (window.google) {
        setGoogleMapsLoaded(true);
        initializeServices();
        return;
      }

      // Create a callback function for when Google Maps loads
      window.initGooglePlaces = () => {
        setGoogleMapsLoaded(true);
        setGoogleMapsError(null);
        initializeServices();
      };

      // Create error handler for API loading issues
      window.gm_authFailure = () => {
        setGoogleMapsError('Google Maps API authentication failed. Please check your API key and permissions.');
        setManualEntry(true);
      };

      // Load Google Maps script if not already loaded
      if (!document.querySelector('script[src*="maps.googleapis.com"]')) {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGooglePlaces`;
        script.async = true;
        script.defer = true;
        script.onerror = () => {
          setGoogleMapsError('Failed to load Google Maps API. Please check your internet connection and API key.');
          setManualEntry(true);
        };
        document.head.appendChild(script);
      }
    };

    loadGoogleMaps();
  }, []);

  const initializeServices = () => {
    if (window.google && window.google.maps && window.google.maps.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
      // Create a dummy map for PlacesService (required by Google API)
      const map = new window.google.maps.Map(document.createElement('div'));
      placesService.current = new window.google.maps.places.PlacesService(map);
    }
  };

  // Handle search input changes
  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setManualEntry(false);

    if (!value.trim() || !googleMapsLoaded || !autocompleteService.current) {
      setPredictions([]);
      setShowPredictions(false);
      return;
    }

    // Clear previous timeout
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    // Debounce search
    searchTimeout.current = setTimeout(() => {
      const request = {
        input: value,
        types: ['address'],
        componentRestrictions: { country: 'us' }
      };

      setIsLoadingPlaces(true);
      autocompleteService.current.getPlacePredictions(request, (predictions: any, status: any) => {
        setIsLoadingPlaces(false);
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
          setPredictions(predictions);
          setShowPredictions(true);
        } else {
          setPredictions([]);
          setShowPredictions(false);
        }
      });
    }, 300);
  }, [googleMapsLoaded]);

  // Handle place selection from predictions
  const handlePlaceSelect = useCallback(async (placeId: string, description: string) => {
    if (!placesService.current) return;

    setSearchTerm(description);
    setShowPredictions(false);
    setIsLoadingPlaces(true);

    const request = {
      placeId: placeId,
      fields: ['address_components', 'formatted_address', 'place_id']
    };

    placesService.current.getDetails(request, async (place: any, status: any) => {
      setIsLoadingPlaces(false);
      
      if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
        const addressComponents = place.address_components;
        const newAddress = parseGooglePlaceResult(addressComponents, place.formatted_address, place.place_id);
        
        // Look up county using ZIP code
        await lookupCountyFromZip(newAddress);
      }
    });
  }, []);

  // Parse Google Places result into our address format
  const parseGooglePlaceResult = (components: any[], formattedAddress: string, placeId: string): AddressData => {
    const addressData: AddressData = {
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      stateAbbr: '',
      zipCode: '',
      county: '',
      formattedAddress,
      placeId
    };

    components.forEach((component: any) => {
      const types = component.types;
      const value = component.long_name;
      const shortValue = component.short_name;

      if (types.includes('street_number')) {
        addressData.addressLine1 = value + ' ';
      } else if (types.includes('route')) {
        addressData.addressLine1 += value;
      } else if (types.includes('subpremise')) {
        addressData.addressLine2 = value;
      } else if (types.includes('locality')) {
        addressData.city = value;
      } else if (types.includes('administrative_area_level_1')) {
        addressData.state = value;
        addressData.stateAbbr = shortValue;
      } else if (types.includes('postal_code')) {
        addressData.zipCode = value;
      }
    });

    return addressData;
  };

  // Look up county from ZIP code using our existing service
  const lookupCountyFromZip = async (address: AddressData) => {
    if (!address.zipCode) {
      setAddressData(address);
      onAddressChange(address);
      return;
    }

    setIsLoadingCounty(true);
    try {
      const zipData = await zipCodeService.getZipCodeInfo(address.zipCode);
      if (zipData) {
        address.county = zipData.county;
        setValidationStatus('valid');
      } else {
        setValidationStatus('invalid');
      }
    } catch (error) {
      console.error('County lookup failed:', error);
      setValidationStatus('invalid');
    } finally {
      setIsLoadingCounty(false);
    }

    setAddressData(address);
    onAddressChange(address);
  };

  // Handle manual entry toggle
  const toggleManualEntry = () => {
    setManualEntry(!manualEntry);
    setShowPredictions(false);
    if (!manualEntry) {
      // Switching to manual entry
      setSearchTerm('');
    }
  };

  // Handle manual field changes
  const handleManualFieldChange = (field: keyof AddressData, value: string) => {
    const newAddress = { ...addressData, [field]: value };
    setAddressData(newAddress);
    
    // If ZIP code changed, look up county
    if (field === 'zipCode' && value.length === 5) {
      lookupCountyFromZip(newAddress);
    } else {
      onAddressChange(newAddress);
    }
  };

  // Handle manual address parsing (when user pastes full address)
  const handleManualAddressParse = async () => {
    if (!searchTerm.trim()) return;

    // Try to extract ZIP code from the search term
    const zipMatch = searchTerm.match(/\b\d{5}(-\d{4})?\b/);
    if (zipMatch) {
      const zipCode = zipMatch[0].substring(0, 5);
      const newAddress = { ...addressData, zipCode };
      await lookupCountyFromZip(newAddress);
    }
  };

  return (
    <div className="space-y-4">
      {/* API Error Message */}
      {googleMapsError && (
        <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <span className="text-sm text-orange-800 font-medium">Google Maps API Issue</span>
          </div>
          <p className="text-sm text-orange-700 mt-1">{googleMapsError}</p>
          <p className="text-xs text-orange-600 mt-2">
            Manual entry mode is enabled. You can still enter addresses manually.
          </p>
        </div>
      )}

      {/* Main Address Search */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label htmlFor="address-search">
            {label} {required && <span className="text-red-500">*</span>}
          </Label>
          {!googleMapsError && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleManualEntry}
              disabled={disabled}
            >
              {manualEntry ? 'Use Autocomplete' : 'Manual Entry'}
            </Button>
          )}
        </div>

        {!manualEntry && !googleMapsError ? (
          <div className="relative">
            <Input
              ref={inputRef}
              id="address-search"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              onBlur={handleManualAddressParse}
              placeholder={googleMapsLoaded ? placeholder : "Loading Google Maps..."}
              disabled={disabled || !googleMapsLoaded}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            
            {(isLoadingPlaces || isLoadingCounty) && (
              <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-blue-500" />
            )}

            {/* Autocomplete Predictions */}
            {showPredictions && predictions.length > 0 && (
              <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-y-auto border shadow-lg">
                <CardContent className="p-2">
                  <div className="space-y-1">
                    {predictions.map((prediction) => (
                      <button
                        key={prediction.place_id}
                        onClick={() => handlePlaceSelect(prediction.place_id, prediction.description)}
                        className="w-full text-left p-3 rounded-md hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          <div>
                            <div className="font-medium">{prediction.structured_formatting.main_text}</div>
                            <div className="text-sm text-gray-600">{prediction.structured_formatting.secondary_text}</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {!googleMapsLoaded && !googleMapsError && (
              <p className="text-sm text-gray-500 mt-1">Loading Google Maps API...</p>
            )}
          </div>
        ) : (
          /* Manual Entry Fields */
          <div className="space-y-4">
            {googleMapsError && (
              <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                📍 <strong>Manual Address Entry</strong><br/>
                Enter your address details below. The system will automatically look up the county when you enter a valid ZIP code.
              </div>
            )}
            <div>
              <Label htmlFor="addressLine1">Street Address</Label>
              <Input
                id="addressLine1"
                value={addressData.addressLine1}
                onChange={(e) => handleManualFieldChange('addressLine1', e.target.value)}
                placeholder="1234 Main Street"
                disabled={disabled}
              />
            </div>

            <div>
              <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
              <Input
                id="addressLine2"
                value={addressData.addressLine2}
                onChange={(e) => handleManualFieldChange('addressLine2', e.target.value)}
                placeholder="Apt, Suite, Unit, etc."
                disabled={disabled}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={addressData.city}
                  onChange={(e) => handleManualFieldChange('city', e.target.value)}
                  placeholder="Austin"
                  disabled={disabled}
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={addressData.stateAbbr}
                  onChange={(e) => handleManualFieldChange('stateAbbr', e.target.value)}
                  placeholder="TX"
                  maxLength={2}
                  disabled={disabled}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="zipCode">ZIP Code</Label>
                <div className="relative">
                  <Input
                    id="zipCode"
                    value={addressData.zipCode}
                    onChange={(e) => handleManualFieldChange('zipCode', e.target.value)}
                    placeholder="78701"
                    maxLength={5}
                    disabled={disabled}
                  />
                  {isLoadingCounty && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-blue-500" />
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="county">County</Label>
                <div className="relative">
                  <Input
                    id="county"
                    value={addressData.county}
                    onChange={(e) => handleManualFieldChange('county', e.target.value)}
                    placeholder="Travis County"
                    disabled={disabled}
                    className="pr-8"
                  />
                  {validationStatus === 'valid' && (
                    <CheckCircle className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-green-500" />
                  )}
                  {validationStatus === 'invalid' && (
                    <AlertCircle className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-orange-500" />
                  )}
                </div>
                {validationStatus === 'valid' && (
                  <p className="text-xs text-green-600 mt-1">✓ County auto-filled from ZIP code</p>
                )}
                {validationStatus === 'invalid' && (
                  <p className="text-xs text-orange-600 mt-1">⚠ ZIP code not found - please verify county</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selected Address Display */}
      {addressData.formattedAddress && !manualEntry && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">Selected Address</span>
                </div>
                <div className="text-sm space-y-1">
                  <p><strong>Street:</strong> {addressData.addressLine1}</p>
                  {addressData.addressLine2 && <p><strong>Line 2:</strong> {addressData.addressLine2}</p>}
                  <p><strong>City:</strong> {addressData.city}</p>
                  <p><strong>State:</strong> {addressData.stateAbbr}</p>
                  <p><strong>ZIP:</strong> {addressData.zipCode}</p>
                  <p><strong>County:</strong> {addressData.county || 'Loading...'}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setAddressData({
                    addressLine1: '', addressLine2: '', city: '', state: '', stateAbbr: '', 
                    zipCode: '', county: '', formattedAddress: '', placeId: ''
                  });
                  setValidationStatus(null);
                  onAddressChange({
                    addressLine1: '', addressLine2: '', city: '', state: '', stateAbbr: '', 
                    zipCode: '', county: '', formattedAddress: '', placeId: ''
                  });
                }}
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AddressAutocomplete;
