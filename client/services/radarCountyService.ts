export interface RadarCountyData {
  zipCode: string;
  city: string | null;
  county: string | null;
  state: string | null;
  stateCode: string | null;
  country: string | null;
  countryCode: string | null;
  formattedAddress?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  error?: string;
}

import localCountyService from './localCountyService';

export interface CountyInfo {
  county: string;
  state: string;
  stateCode: string;
  zipCodes: {
    zipCode: string;
    city: string;
  }[];
}

class RadarCountyService {
  private cache: Map<string, RadarCountyData> = new Map();

  // Get county information for multiple ZIP codes
  async getCountyInfoForZipCodes(zipCodes: string[]): Promise<RadarCountyData[]> {
    // Filter out already cached results
    const uncachedZips = zipCodes.filter(zip => !this.cache.has(zip));
    const cachedResults = zipCodes
      .filter(zip => this.cache.has(zip))
      .map(zip => this.cache.get(zip)!);

    if (uncachedZips.length === 0) {
      return cachedResults;
    }

    try {
      const response = await fetch(`/api/radar/county-lookup?zipCodes=${uncachedZips.join(',')}`);
      const data = await response.json();

      if (data.success) {
        // Cache the results
        data.counties.forEach((county: RadarCountyData) => {
          this.cache.set(county.zipCode, county);
        });

        // Return all results (cached + new)
        return [...cachedResults, ...data.counties];
      } else {
        console.error('Radar county lookup failed:', data.error);
        return cachedResults;
      }
    } catch (error) {
      console.error('Failed to fetch county information:', error);
      return cachedResults;
    }
  }

  // Get county information for a single ZIP code
  async getCountyInfoForZipCode(zipCode: string): Promise<RadarCountyData | null> {
    const results = await this.getCountyInfoForZipCodes([zipCode]);
    return results.find(r => r.zipCode === zipCode) || null;
  }

  // Group ZIP codes by county
  async groupZipCodesByCounty(zipCodes: string[]): Promise<CountyInfo[]> {
    const countyData = await this.getCountyInfoForZipCodes(zipCodes);
    const countyMap = new Map<string, CountyInfo>();

    countyData.forEach(data => {
      if (data.county && data.state && data.stateCode && data.city && !data.error) {
        const countyKey = `${data.county}, ${data.stateCode}`;
        
        if (!countyMap.has(countyKey)) {
          countyMap.set(countyKey, {
            county: data.county,
            state: data.state,
            stateCode: data.stateCode,
            zipCodes: []
          });
        }

        const county = countyMap.get(countyKey)!;
        if (!county.zipCodes.some(zip => zip.zipCode === data.zipCode)) {
          county.zipCodes.push({
            zipCode: data.zipCode,
            city: data.city
          });
        }
      }
    });

    return Array.from(countyMap.values());
  }

  // Search for counties by state
  async searchCountiesByState(stateCode: string, sampleZipCodes: string[]): Promise<CountyInfo[]> {
    const countyData = await this.getCountyInfoForZipCodes(sampleZipCodes);
    const counties = countyData
      .filter(data => data.stateCode === stateCode && data.county && !data.error)
      .reduce((acc, data) => {
        const countyKey = `${data.county}, ${data.stateCode}`;
        if (!acc.has(countyKey)) {
          acc.set(countyKey, {
            county: data.county!,
            state: data.state!,
            stateCode: data.stateCode!,
            zipCodes: []
          });
        }
        return acc;
      }, new Map<string, CountyInfo>());

    return Array.from(counties.values());
  }

  // Get all ZIP codes for a county (requires external ZIP code list)
  async getZipCodesForCounty(county: string, stateCode: string, allZipCodes: string[]): Promise<string[]> {
    // Filter ZIP codes that might be in this county
    const potentialZips = allZipCodes.filter(zip => {
      // You could implement some heuristics here or just check all
      return true;
    });

    const countyData = await this.getCountyInfoForZipCodes(potentialZips);
    return countyData
      .filter(data => data.county === county && data.stateCode === stateCode && !data.error)
      .map(data => data.zipCode);
  }

  // Clear cache
  clearCache(): void {
    this.cache.clear();
  }

  // Discover all ZIP codes in a county using local database (instant and comprehensive)
  async discoverZipCodesInCounty(county: string, state: string): Promise<RadarCountyData[]> {
    try {
      console.log(`🚀 Fast local lookup: Finding ZIP codes for ${county}, ${state}...`);

      // Use local database first (instant lookup)
      const stateCode = state.length === 2 ? state : this.getStateCode(state);
      const zipCodes = localCountyService.getZipCodesForCounty(county, stateCode);

      if (zipCodes.length > 0) {
        console.log(`✅ Found ${zipCodes.length} ZIP codes in local database instantly!`);

        // Cache the results
        zipCodes.forEach((zipData: RadarCountyData) => {
          this.cache.set(zipData.zipCode, zipData);
        });

        return zipCodes;
      }

      // If not found in local database, return empty array (no API fallback)
      console.log(`⚠️ ${county}, ${state} not found in local database. Skipping API fallback.`);
      console.log(`💡 Available counties in database:`, localCountyService.getStats().availableStates);
      return [];

    } catch (error) {
      console.error('Failed to discover ZIP codes for county:', error);
      throw error;
    }
  }

  // Fallback: Discover all ZIP codes in a county using Nominatim (slower, less reliable)
  async discoverZipCodesInCountyFallback(county: string, state: string): Promise<RadarCountyData[]> {
    try {
      console.log(`⚠️ Fallback: API discovery for ${county}, ${state} (not in local database)`);

      const response = await fetch(`/api/nominatim/county-zip-discovery?county=${encodeURIComponent(county)}&state=${encodeURIComponent(state)}`);

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.zipCodes && data.zipCodes.length > 0) {
        console.log(`✅ API discovered ${data.zipCodes.length} ZIP codes`);

        // Cache the results
        data.zipCodes.forEach((zipData: RadarCountyData) => {
          this.cache.set(zipData.zipCode, zipData);
        });

        return data.zipCodes;
      } else {
        console.warn(`⚠️ No ZIP codes found via API for ${county}, ${state}`);
        return []; // Return empty array instead of throwing error
      }
    } catch (error) {
      console.error('API fallback failed:', error);
      return []; // Return empty array instead of throwing error
    }
  }

  // Fast discovery using local database: start with a ZIP code, find its county, then get all ZIPs
  async discoverZipCodesFromSampleZip(sampleZip: string, county: string, state: string): Promise<RadarCountyData[]> {
    try {
      console.log(`🚀 Lightning fast discovery: Finding ZIP codes in ${county}, ${state}...`);

      // Use local database for instant, comprehensive results
      const zipCodes = await this.discoverZipCodesInCounty(county, state);

      if (zipCodes.length > 0) {
        console.log(`⚡ Local database discovery complete: found ${zipCodes.length} ZIP codes instantly!`);
        return zipCodes;
      }

      // If not in local database, return empty array (no geocoding fallback)
      console.log(`⚠️ County not in local database, no ZIP codes found for ${county}, ${state}`);
      console.log(`💡 Try using a county from our supported list:`, localCountyService.getStats().availableStates);
      return [];

    } catch (error) {
      console.error('Local discovery failed, falling back to geocoding:', error);
      return await this.discoverZipCodesFromSampleZipFallback(sampleZip, county, state);
    }
  }

  // Fallback fast discovery using Nominatim geocoding (slower)
  async discoverZipCodesFromSampleZipFallback(sampleZip: string, county: string, state: string): Promise<RadarCountyData[]> {
    try {
      console.log(`⚠️ Fallback geocoding discovery for ${county}, ${state} starting from ${sampleZip}...`);

      // Strategy: Use the sample ZIP to get county coordinates, then do targeted sampling
      const response = await fetch(`/api/nominatim/zip-to-county?zipCode=${sampleZip}`);

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        console.warn(`⚠️ Could not geocode ZIP ${sampleZip}`);
        return [];
      }

      const centerLat = data.coordinates.latitude;
      const centerLon = data.coordinates.longitude;

      // Do targeted reverse geocoding around the known ZIP code location
      const discoveredZips = [
        {
          zipCode: sampleZip,
          city: data.city,
          county: data.county,
          state: data.state,
          stateCode: data.stateCode,
          country: data.country,
          countryCode: 'US',
          coordinates: data.coordinates
        }
      ];

      const processedZips = new Set([sampleZip]);

      // Sample in a larger radius to cover more of the county
      const radius = 0.25; // About 28km radius - better for large counties
      const points = 40; // More points for better coverage

      for (let i = 0; i < points; i++) {
        const angle = (i / points) * 2 * Math.PI;
        const lat = centerLat + (radius * Math.cos(angle));
        const lon = centerLon + (radius * Math.sin(angle));

        try {
          const reverseUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=18`;

          const reverseResponse = await fetch(reverseUrl, {
            headers: {
              'User-Agent': 'ServeManager-Process-Server-App/1.0'
            }
          });

          if (reverseResponse.ok) {
            const reverseData = await reverseResponse.json();

            if (reverseData && reverseData.address) {
              const address = reverseData.address;
              const zipCode = address.postcode;
              const city = address.city || address.town || address.village || address.hamlet;
              const addressCounty = address.county;
              const addressState = address.state;

              if (zipCode &&
                  addressCounty &&
                  addressState &&
                  addressCounty.toLowerCase().includes(county.toLowerCase()) &&
                  addressState.toLowerCase().includes(state.toLowerCase()) &&
                  !processedZips.has(zipCode)) {

                processedZips.add(zipCode);
                discoveredZips.push({
                  zipCode: zipCode,
                  city: city || 'Unknown',
                  county: addressCounty,
                  state: addressState,
                  stateCode: state.toUpperCase(),
                  country: 'US',
                  countryCode: 'US',
                  coordinates: {
                    latitude: lat,
                    longitude: lon
                  }
                });
              }
            }
          }

          // Shorter delay for faster results
          await new Promise(resolve => setTimeout(resolve, 600));

        } catch (error) {
          console.error(`Error sampling point at ${lat}, ${lon}:`, error);
        }
      }

      // Add grid-based sampling for better coverage
      const gridSize = 6; // 6x6 grid
      const gridRadius = radius * 0.8; // Slightly smaller than radial sampling

      for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
          const latOffset = ((i / (gridSize - 1)) - 0.5) * 2 * gridRadius;
          const lonOffset = ((j / (gridSize - 1)) - 0.5) * 2 * gridRadius;
          const lat = centerLat + latOffset;
          const lon = centerLon + lonOffset;

          try {
            const reverseUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=18`;

            const reverseResponse = await fetch(reverseUrl, {
              headers: {
                'User-Agent': 'ServeManager-Process-Server-App/1.0'
              }
            });

            if (reverseResponse.ok) {
              const reverseData = await reverseResponse.json();

              if (reverseData && reverseData.address) {
                const address = reverseData.address;
                const zipCode = address.postcode;
                const city = address.city || address.town || address.village || address.hamlet;
                const addressCounty = address.county;
                const addressState = address.state;

                if (zipCode &&
                    addressCounty &&
                    addressState &&
                    addressCounty.toLowerCase().includes(county.toLowerCase()) &&
                    addressState.toLowerCase().includes(state.toLowerCase()) &&
                    !processedZips.has(zipCode)) {

                  processedZips.add(zipCode);
                  discoveredZips.push({
                    zipCode: zipCode,
                    city: city || 'Unknown',
                    county: addressCounty,
                    state: addressState,
                    stateCode: state.toUpperCase(),
                    country: 'US',
                    countryCode: 'US',
                    coordinates: {
                      latitude: lat,
                      longitude: lon
                    }
                  });
                }
              }
            }

            // Shorter delay for grid sampling
            await new Promise(resolve => setTimeout(resolve, 500));

          } catch (error) {
            console.error(`Error sampling grid point at ${lat}, ${lon}:`, error);
          }
        }
      }

      // Cache all results
      discoveredZips.forEach(zip => {
        this.cache.set(zip.zipCode, zip);
      });

      const totalSamples = points + (gridSize * gridSize);
      const estimatedTime = (points * 0.6) + (gridSize * gridSize * 0.5);
      console.log(`Fast discovery complete: found ${discoveredZips.length} ZIP codes using ${totalSamples} sample points in ~${estimatedTime}s`);

      return discoveredZips.sort((a, b) => a.zipCode.localeCompare(b.zipCode));

    } catch (error) {
      console.error('Failed fast ZIP discovery:', error);
      throw error;
    }
  }

  // Get cache size
  getCacheSize(): number {
    return this.cache.size;
  }

  // Helper method to convert state names to codes
  private getStateCode(stateName: string): string {
    const stateMap: { [key: string]: string } = {
      'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA',
      'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'Florida': 'FL', 'Georgia': 'GA',
      'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
      'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
      'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO',
      'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
      'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH',
      'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
      'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT',
      'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY'
    };

    return stateMap[stateName] || stateName.substring(0, 2).toUpperCase();
  }
}

const radarCountyService = new RadarCountyService();
export default radarCountyService;
