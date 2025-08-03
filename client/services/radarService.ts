// Radar.io Location Services Integration
// Comprehensive location service including geocoding, autocomplete, geofencing, and tracking

interface RadarAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface RadarGeometry {
  location: {
    lat: number;
    lng: number;
  };
  viewport?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
}

interface RadarPlace {
  place_id: string;
  formatted_address: string;
  name?: string;
  types: string[];
  geometry: RadarGeometry;
  address_components: RadarAddressComponent[];
}

interface RadarAutocompleteResult {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  types: string[];
}

interface RadarGeocodingResult {
  place: RadarPlace;
  confidence: string;
}

interface RadarResponse<T> {
  meta: {
    code: number;
  };
  addresses?: T[];
  // For different endpoint types
  [key: string]: any;
}

// Address parsing utility
export interface ParsedAddress {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  state?: string;
  county?: string;
  zipCode?: string;
  country?: string;
  formattedAddress: string;
}

class RadarLocationService {
  private baseUrl = '/api/radar'; // Server-side proxy
  private retryCount = 3;
  private retryDelay = 1000;

  /**
   * Get autocomplete suggestions for address input
   */
  async autocomplete(
    query: string,
    options: {
      country?: string;
      layers?: string[];
      limit?: number;
    } = {}
  ): Promise<RadarAutocompleteResult[]> {
    if (!query || query.length < 2) {
      return [];
    }

    try {
      const params = new URLSearchParams({
        query: query.trim(),
        country: options.country || 'US',
        layers: options.layers?.join(',') || 'address,poi',
        limit: (options.limit || 5).toString(),
      });

      const response = await this.makeRequest(`/search/autocomplete?${params}`);
      
      if (response.success && response.addresses) {
        return response.addresses.map((address: any) => ({
          description: address.formattedAddress || `${address.addressLabel || address.placeLabel}`,
          place_id: address.placeId || address._id,
          structured_formatting: {
            main_text: address.addressLabel || address.placeLabel || '',
            secondary_text: address.administrativeArea || address.locality || '',
          },
          types: address.layer ? [address.layer] : ['address'],
        }));
      }

      return [];
    } catch (error) {
      console.warn('Radar autocomplete failed:', error);
      return [];
    }
  }

  /**
   * Get full place details including geocoding information
   */
  async getPlaceDetails(placeId: string): Promise<RadarPlace | null> {
    try {
      const response = await this.makeRequest(`/geocode/forward?query=${encodeURIComponent(placeId)}`);
      
      if (response.success && response.addresses && response.addresses.length > 0) {
        const address = response.addresses[0];
        return this.formatRadarToGoogleFormat(address);
      }

      return null;
    } catch (error) {
      console.error('Failed to get place details:', error);
      return null;
    }
  }

  /**
   * Geocode an address to get coordinates
   */
  async geocode(address: string): Promise<RadarGeocodingResult[]> {
    try {
      const response = await this.makeRequest(`/geocode/forward?query=${encodeURIComponent(address)}`);
      
      if (response.success && response.addresses) {
        return response.addresses.map((addr: any) => ({
          place: this.formatRadarToGoogleFormat(addr),
          confidence: addr.confidence || 'medium',
        }));
      }

      return [];
    } catch (error) {
      console.error('Geocoding failed:', error);
      return [];
    }
  }

  /**
   * Reverse geocode coordinates to get address
   */
  async reverseGeocode(lat: number, lng: number): Promise<RadarPlace | null> {
    try {
      const response = await this.makeRequest(`/geocode/reverse?coordinates=${lat},${lng}`);
      
      if (response.success && response.addresses && response.addresses.length > 0) {
        return this.formatRadarToGoogleFormat(response.addresses[0]);
      }

      return null;
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return null;
    }
  }

  /**
   * Parse address components into structured format
   */
  parseAddressComponents(place: RadarPlace): ParsedAddress {
    const components = place.address_components || [];
    const parsed: ParsedAddress = {
      formattedAddress: place.formatted_address,
    };

    components.forEach(component => {
      const types = component.types;
      
      if (types.includes('street_number')) {
        parsed.streetNumber = component.long_name;
      } else if (types.includes('route')) {
        parsed.streetName = component.long_name;
      } else if (types.includes('locality')) {
        parsed.city = component.long_name;
      } else if (types.includes('administrative_area_level_1')) {
        parsed.state = component.short_name;
      } else if (types.includes('administrative_area_level_2')) {
        parsed.county = component.long_name;
      } else if (types.includes('postal_code')) {
        parsed.zipCode = component.long_name;
      } else if (types.includes('country')) {
        parsed.country = component.long_name;
      }
    });

    return parsed;
  }

  /**
   * Get service status
   */
  async getStatus(): Promise<{ available: boolean; message: string }> {
    try {
      const response = await this.makeRequest('/status');
      return {
        available: response.success,
        message: response.message || 'Radar API is available',
      };
    } catch (error) {
      return {
        available: false,
        message: 'Radar API is not available',
      };
    }
  }

  /**
   * Advanced Features for Process Serving
   */

  /**
   * Create a geofence around a location (court, service address)
   */
  async createGeofence(
    name: string,
    center: { lat: number; lng: number },
    radius: number,
    metadata?: Record<string, any>
  ): Promise<string | null> {
    try {
      const response = await this.makeRequest('/geofences', {
        method: 'POST',
        body: JSON.stringify({
          description: name,
          type: 'circle',
          coordinates: [center.lng, center.lat],
          geometryRadius: radius,
          metadata: metadata || {},
        }),
      });

      return response.success ? response.geofence?._id : null;
    } catch (error) {
      console.error('Failed to create geofence:', error);
      return null;
    }
  }

  /**
   * Start tracking a process server
   */
  async startTracking(userId: string, metadata?: Record<string, any>): Promise<boolean> {
    try {
      const response = await this.makeRequest('/track', {
        method: 'POST',
        body: JSON.stringify({
          userId,
          metadata: metadata || {},
        }),
      });

      return response.success;
    } catch (error) {
      console.error('Failed to start tracking:', error);
      return false;
    }
  }

  /**
   * Get trip information for a process server
   */
  async getTrip(userId: string): Promise<any> {
    try {
      const response = await this.makeRequest(`/trips?userId=${userId}`);
      return response.success ? response.trip : null;
    } catch (error) {
      console.error('Failed to get trip:', error);
      return null;
    }
  }

  /**
   * Helper method to make requests with retry logic
   */
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    
    for (let attempt = 0; attempt < this.retryCount; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...options.headers,
          },
          ...options,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || `Request failed with status ${response.status}`);
        }

        return data;
      } catch (error) {
        console.warn(`Radar API attempt ${attempt + 1} failed:`, error);
        
        if (attempt < this.retryCount - 1) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
          continue;
        }
        
        throw error;
      }
    }
  }

  /**
   * Format Radar response to match Google Places format for compatibility
   */
  private formatRadarToGoogleFormat(radarAddress: any): RadarPlace {
    const components: RadarAddressComponent[] = [];
    
    // Map Radar fields to Google Places format
    if (radarAddress.number) {
      components.push({
        long_name: radarAddress.number,
        short_name: radarAddress.number,
        types: ['street_number']
      });
    }
    
    if (radarAddress.street) {
      components.push({
        long_name: radarAddress.street,
        short_name: radarAddress.street,
        types: ['route']
      });
    }
    
    if (radarAddress.city) {
      components.push({
        long_name: radarAddress.city,
        short_name: radarAddress.city,
        types: ['locality']
      });
    }
    
    if (radarAddress.county) {
      components.push({
        long_name: radarAddress.county,
        short_name: radarAddress.county,
        types: ['administrative_area_level_2']
      });
    }
    
    if (radarAddress.state) {
      components.push({
        long_name: radarAddress.state,
        short_name: radarAddress.stateCode || radarAddress.state,
        types: ['administrative_area_level_1']
      });
    }
    
    if (radarAddress.postalCode) {
      components.push({
        long_name: radarAddress.postalCode,
        short_name: radarAddress.postalCode,
        types: ['postal_code']
      });
    }
    
    if (radarAddress.country) {
      components.push({
        long_name: radarAddress.country,
        short_name: radarAddress.countryCode || radarAddress.country,
        types: ['country']
      });
    }

    return {
      place_id: radarAddress.placeId || radarAddress._id || '',
      formatted_address: radarAddress.formattedAddress || `${radarAddress.addressLabel || ''}`,
      name: radarAddress.placeLabel,
      types: radarAddress.layer ? [radarAddress.layer] : ['address'],
      geometry: {
        location: {
          lat: radarAddress.latitude || radarAddress.geometry?.coordinates[1] || 0,
          lng: radarAddress.longitude || radarAddress.geometry?.coordinates[0] || 0,
        },
      },
      address_components: components,
    };
  }

  /**
   * Validate address using Radar's validation API
   */
  async validateAddress(address: string): Promise<{
    isValid: boolean;
    confidence: string;
    suggestions?: string[];
  }> {
    try {
      const results = await this.geocode(address);
      
      if (results.length === 0) {
        return { isValid: false, confidence: 'none' };
      }

      const best = results[0];
      return {
        isValid: best.confidence === 'exact' || best.confidence === 'high',
        confidence: best.confidence,
        suggestions: results.slice(1).map(r => r.place.formatted_address),
      };
    } catch (error) {
      console.error('Address validation failed:', error);
      return { isValid: false, confidence: 'error' };
    }
  }

  /**
   * Get distance and travel time between two addresses
   */
  async getRoute(origin: string, destination: string): Promise<{
    distance: number;
    duration: number;
    route?: any;
  } | null> {
    try {
      const response = await this.makeRequest(
        `/route/matrix?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&mode=car`
      );

      if (response.success && response.origins && response.origins[0]?.destinations?.[0]) {
        const result = response.origins[0].destinations[0];
        return {
          distance: result.distance?.value || 0,
          duration: result.duration?.value || 0,
          route: result,
        };
      }

      return null;
    } catch (error) {
      console.error('Route calculation failed:', error);
      return null;
    }
  }
}

// Export singleton instance
export const radarService = new RadarLocationService();

// Export types for use in components
export type {
  RadarPlace,
  RadarAutocompleteResult,
  ParsedAddress,
  RadarGeocodingResult,
};
