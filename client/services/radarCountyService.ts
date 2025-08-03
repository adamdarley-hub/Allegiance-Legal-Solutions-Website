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

  // Discover all ZIP codes in a county using Nominatim (free, no API key required)
  async discoverZipCodesInCounty(county: string, state: string): Promise<RadarCountyData[]> {
    try {
      console.log(`Starting ZIP code discovery for ${county}, ${state}...`);

      const response = await fetch(`/api/nominatim/county-zip-discovery?county=${encodeURIComponent(county)}&state=${encodeURIComponent(state)}`);
      const data = await response.json();

      if (data.success) {
        console.log(`Successfully discovered ${data.zipCodes.length} ZIP codes`);

        // Cache the results
        data.zipCodes.forEach((zipData: RadarCountyData) => {
          this.cache.set(zipData.zipCode, zipData);
        });

        return data.zipCodes;
      } else {
        console.error('County ZIP discovery failed:', data.error);
        throw new Error(data.error || 'Failed to discover ZIP codes');
      }
    } catch (error) {
      console.error('Failed to discover ZIP codes for county:', error);
      throw error;
    }
  }

  // Get cache size
  getCacheSize(): number {
    return this.cache.size;
  }
}

const radarCountyService = new RadarCountyService();
export default radarCountyService;
