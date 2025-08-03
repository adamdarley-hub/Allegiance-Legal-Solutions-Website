import { useState, useEffect, useRef } from 'react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Search, MapPin, AlertCircle, CheckCircle } from 'lucide-react';
import zipCodeService, { ZipCodeData } from '../services/zipCodeService';

interface SearchableZipSelectorProps {
  onZipSelect: (zipData: ZipCodeData) => void;
  selectedZip?: ZipCodeData | null;
  placeholder?: string;
}

export const SearchableZipSelector: React.FC<SearchableZipSelectorProps> = ({
  onZipSelect,
  selectedZip,
  placeholder = "Search ZIP codes, cities, or counties..."
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<ZipCodeData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationStatus, setValidationStatus] = useState<'valid' | 'invalid' | null>(null);
  const searchTimeout = useRef<NodeJS.Timeout>();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Initialize ZIP code service
    zipCodeService.loadZipCodes();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      setShowResults(false);
      setValidationStatus(null);
      return;
    }

    // Clear previous timeout
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    // Debounce search
    searchTimeout.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const results = await zipCodeService.searchZipCodes(searchTerm, 20);
        setSearchResults(results);
        setShowResults(results.length > 0);

        // If the search term looks like a ZIP code, validate it
        if (/^\d{5}$/.test(searchTerm)) {
          setIsValidating(true);
          const zipData = await zipCodeService.getZipCodeInfo(searchTerm);
          setValidationStatus(zipData ? 'valid' : 'invalid');
          setIsValidating(false);
        } else {
          setValidationStatus(null);
        }
      } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
        setShowResults(false);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [searchTerm]);

  const handleZipSelect = (zipData: ZipCodeData) => {
    onZipSelect(zipData);
    setSearchTerm('');
    setShowResults(false);
    setValidationStatus(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleInputFocus = () => {
    if (searchResults.length > 0) {
      setShowResults(true);
    }
  };

  const handleInputBlur = () => {
    // Delay hiding results to allow for clicks
    setTimeout(() => {
      setShowResults(false);
    }, 200);
  };

  const getValidationIcon = () => {
    if (isValidating) {
      return <Search className="h-4 w-4 animate-spin text-gray-400" />;
    }
    if (validationStatus === 'valid') {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
    if (validationStatus === 'invalid') {
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    }
    return <Search className="h-4 w-4 text-gray-400" />;
  };

  return (
    <div className="space-y-2 relative">
      <Label htmlFor="zipSearch">Search ZIP Codes</Label>
      <div className="relative">
        <Input
          ref={inputRef}
          id="zipSearch"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          className="pl-10 pr-10"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          {getValidationIcon()}
        </div>
      </div>

      {/* Validation Message */}
      {validationStatus === 'invalid' && (
        <p className="text-sm text-red-500 flex items-center">
          <AlertCircle className="h-3 w-3 mr-1" />
          ZIP code not found. You can still add it as a custom entry.
        </p>
      )}

      {validationStatus === 'valid' && (
        <p className="text-sm text-green-600 flex items-center">
          <CheckCircle className="h-3 w-3 mr-1" />
          Valid ZIP code found
        </p>
      )}

      {/* Search Results Dropdown */}
      {showResults && searchResults.length > 0 && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-y-auto border shadow-lg">
          <CardContent className="p-2">
            <div className="space-y-1">
              {searchResults.map((zipData) => (
                <button
                  key={zipData.zipCode}
                  onClick={() => handleZipSelect(zipData)}
                  className="w-full text-left p-3 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{zipData.zipCode}</Badge>
                        <span className="font-medium">{zipData.city}</span>
                        <span className="text-sm text-gray-500">{zipData.stateAbbr}</span>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {zipData.county}
                      </div>
                    </div>
                    <MapPin className="h-4 w-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading indicator */}
      {isLoading && searchTerm && (
        <p className="text-sm text-gray-500">Searching ZIP codes...</p>
      )}

      {/* No results message */}
      {!isLoading && searchTerm && searchResults.length === 0 && showResults && (
        <p className="text-sm text-gray-500">No ZIP codes found matching "{searchTerm}"</p>
      )}

      {/* Selected ZIP Display */}
      {selectedZip && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <Badge>{selectedZip.zipCode}</Badge>
                  <span className="font-medium">{selectedZip.city}</span>
                  <span className="text-sm text-gray-600">{selectedZip.stateAbbr}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{selectedZip.county}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onZipSelect(null as any)}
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

export default SearchableZipSelector;
