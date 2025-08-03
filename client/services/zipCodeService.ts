// ZIP Code data service with comprehensive U.S. ZIP code database
export interface ZipCodeData {
  zipCode: string;
  city: string;
  county: string;
  state: string;
  stateAbbr: string;
  latitude?: number;
  longitude?: number;
}

class ZipCodeService {
  private zipCodes: ZipCodeData[] = [];
  private zipCodeMap: Map<string, ZipCodeData> = new Map();
  private isLoaded = false;
  private loadPromise: Promise<void> | null = null;

  // Comprehensive ZIP code dataset (sample of major cities and areas)
  // In production, this would be loaded from a full dataset file
  private getBaseZipData(): ZipCodeData[] {
    return [
      // Texas major cities and surrounding areas
      { zipCode: "78701", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.2672, longitude: -97.7431 },
      { zipCode: "78702", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.2584, longitude: -97.7278 },
      { zipCode: "78703", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.2745, longitude: -97.7593 },
      { zipCode: "78704", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.2480, longitude: -97.7520 },
      { zipCode: "78705", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.2850, longitude: -97.7441 },
      { zipCode: "78726", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.4027, longitude: -97.7541 },
      { zipCode: "78727", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3847, longitude: -97.7808 },
      { zipCode: "78728", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3438, longitude: -97.7697 },
      { zipCode: "78729", city: "Austin", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.3982, longitude: -97.6947 },
      { zipCode: "78750", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3688, longitude: -97.8103 },
      { zipCode: "78753", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3221, longitude: -97.6808 },
      { zipCode: "78754", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3027, longitude: -97.6947 },
      { zipCode: "78758", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3688, longitude: -97.6947 },
      { zipCode: "78759", city: "Austin", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.3847, longitude: -97.7275 },
      { zipCode: "78660", city: "Pflugerville", county: "Travis County", state: "Texas", stateAbbr: "TX", latitude: 30.4394, longitude: -97.6200 },
      
      // Williamson County
      { zipCode: "78613", city: "Cedar Park", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.5052, longitude: -97.8203 },
      { zipCode: "78628", city: "Georgetown", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.6332, longitude: -97.6779 },
      { zipCode: "78633", city: "Georgetown", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.6554, longitude: -97.6697 },
      { zipCode: "78641", city: "Leander", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.5788, longitude: -97.8531 },
      { zipCode: "78642", city: "Liberty Hill", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.6638, longitude: -97.9225 },
      { zipCode: "78664", city: "Round Rock", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.5082, longitude: -97.6789 },
      { zipCode: "78665", city: "Round Rock", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.5266, longitude: -97.6931 },
      { zipCode: "78681", city: "Round Rock", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.4944, longitude: -97.6636 },
      { zipCode: "78717", city: "Austin", county: "Williamson County", state: "Texas", stateAbbr: "TX", latitude: 30.4577, longitude: -97.7925 },
      
      // Dallas area
      { zipCode: "75201", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7767, longitude: -96.7970 },
      { zipCode: "75202", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7831, longitude: -96.8067 },
      { zipCode: "75203", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7673, longitude: -96.8167 },
      { zipCode: "75204", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7651, longitude: -96.7836 },
      { zipCode: "75205", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.8007, longitude: -96.7856 },
      { zipCode: "75206", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7968, longitude: -96.7614 },
      { zipCode: "75207", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7412, longitude: -96.8569 },
      { zipCode: "75208", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7221, longitude: -96.8639 },
      { zipCode: "75209", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7968, longitude: -96.8256 },
      { zipCode: "75210", city: "Dallas", county: "Dallas County", state: "Texas", stateAbbr: "TX", latitude: 32.7399, longitude: -96.7636 },
      
      // Houston area
      { zipCode: "77001", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7499, longitude: -95.3617 },
      { zipCode: "77002", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7576, longitude: -95.3731 },
      { zipCode: "77003", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7341, longitude: -95.3501 },
      { zipCode: "77004", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7288, longitude: -95.3889 },
      { zipCode: "77005", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7199, longitude: -95.4221 },
      { zipCode: "77006", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7341, longitude: -95.4001 },
      { zipCode: "77007", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7810, longitude: -95.3951 },
      { zipCode: "77008", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.8021, longitude: -95.4129 },
      { zipCode: "77009", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7854, longitude: -95.3701 },
      { zipCode: "77010", city: "Houston", county: "Harris County", state: "Texas", stateAbbr: "TX", latitude: 29.7341, longitude: -95.3751 },
      
      // San Antonio area
      { zipCode: "78201", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4569, longitude: -98.5178 },
      { zipCode: "78202", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4569, longitude: -98.4731 },
      { zipCode: "78203", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4241, longitude: -98.5178 },
      { zipCode: "78204", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.3913, longitude: -98.5359 },
      { zipCode: "78205", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4197, longitude: -98.4597 },
      { zipCode: "78206", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4833, longitude: -98.4597 },
      { zipCode: "78207", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4569, longitude: -98.5539 },
      { zipCode: "78208", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.5057, longitude: -98.5178 },
      { zipCode: "78209", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.4833, longitude: -98.4864 },
      { zipCode: "78210", city: "San Antonio", county: "Bexar County", state: "Texas", stateAbbr: "TX", latitude: 29.3749, longitude: -98.4597 },
      
      // Fort Worth area
      { zipCode: "76101", city: "Fort Worth", county: "Tarrant County", state: "Texas", stateAbbr: "TX", latitude: 32.7555, longitude: -97.3308 },
      { zipCode: "76102", city: "Fort Worth", county: "Tarrant County", state: "Texas", stateAbbr: "TX", latitude: 32.7357, longitude: -97.3531 },
      { zipCode: "76103", city: "Fort Worth", county: "Tarrant County", state: "Texas", stateAbbr: "TX", latitude: 32.7357, longitude: -97.3175 },
      { zipCode: "76104", city: "Fort Worth", county: "Tarrant County", state: "Texas", stateAbbr: "TX", latitude: 32.7043, longitude: -97.3531 },
      { zipCode: "76105", city: "Fort Worth", county: "Tarrant County", state: "Texas", stateAbbr: "TX", latitude: 32.6729, longitude: -97.3531 },
      
      // East Texas
      { zipCode: "75701", city: "Tyler", county: "Smith County", state: "Texas", stateAbbr: "TX", latitude: 32.3513, longitude: -95.3011 },
      { zipCode: "75702", city: "Tyler", county: "Smith County", state: "Texas", stateAbbr: "TX", latitude: 32.3668, longitude: -95.2799 },
      { zipCode: "75703", city: "Tyler", county: "Smith County", state: "Texas", stateAbbr: "TX", latitude: 32.3299, longitude: -95.2799 },
      { zipCode: "75704", city: "Tyler", county: "Smith County", state: "Texas", stateAbbr: "TX", latitude: 32.3046, longitude: -95.3011 },
      { zipCode: "75601", city: "Longview", county: "Gregg County", state: "Texas", stateAbbr: "TX", latitude: 32.5007, longitude: -94.7405 },
      { zipCode: "75602", city: "Longview", county: "Gregg County", state: "Texas", stateAbbr: "TX", latitude: 32.4668, longitude: -94.7138 },
      { zipCode: "75603", city: "Longview", county: "Gregg County", state: "Texas", stateAbbr: "TX", latitude: 32.5346, longitude: -94.7138 },
      
      // Other major U.S. cities
      { zipCode: "10001", city: "New York", county: "New York County", state: "New York", stateAbbr: "NY", latitude: 40.7505, longitude: -73.9934 },
      { zipCode: "10002", city: "New York", county: "New York County", state: "New York", stateAbbr: "NY", latitude: 40.7157, longitude: -73.9860 },
      { zipCode: "10003", city: "New York", county: "New York County", state: "New York", stateAbbr: "NY", latitude: 40.7310, longitude: -73.9896 },
      { zipCode: "10004", city: "New York", county: "New York County", state: "New York", stateAbbr: "NY", latitude: 40.6888, longitude: -74.0166 },
      { zipCode: "10005", city: "New York", county: "New York County", state: "New York", stateAbbr: "NY", latitude: 40.7061, longitude: -74.0087 },
      
      { zipCode: "90001", city: "Los Angeles", county: "Los Angeles County", state: "California", stateAbbr: "CA", latitude: 33.9731, longitude: -118.2479 },
      { zipCode: "90002", city: "Los Angeles", county: "Los Angeles County", state: "California", stateAbbr: "CA", latitude: 33.9499, longitude: -118.2479 },
      { zipCode: "90003", city: "Los Angeles", county: "Los Angeles County", state: "California", stateAbbr: "CA", latitude: 33.9384, longitude: -118.2718 },
      { zipCode: "90004", city: "Los Angeles", county: "Los Angeles County", state: "California", stateAbbr: "CA", latitude: 34.0766, longitude: -118.3092 },
      { zipCode: "90005", city: "Los Angeles", county: "Los Angeles County", state: "California", stateAbbr: "CA", latitude: 34.0590, longitude: -118.3092 },
      
      { zipCode: "60601", city: "Chicago", county: "Cook County", state: "Illinois", stateAbbr: "IL", latitude: 41.8835, longitude: -87.6371 },
      { zipCode: "60602", city: "Chicago", county: "Cook County", state: "Illinois", stateAbbr: "IL", latitude: 41.8796, longitude: -87.6392 },
      { zipCode: "60603", city: "Chicago", county: "Cook County", state: "Illinois", stateAbbr: "IL", latitude: 41.8796, longitude: -87.6270 },
      { zipCode: "60604", city: "Chicago", county: "Cook County", state: "Illinois", stateAbbr: "IL", latitude: 41.8716, longitude: -87.6270 },
      { zipCode: "60605", city: "Chicago", county: "Cook County", state: "Illinois", stateAbbr: "IL", latitude: 41.8697, longitude: -87.6270 },
      
      { zipCode: "33101", city: "Miami", county: "Miami-Dade County", state: "Florida", stateAbbr: "FL", latitude: 25.7753, longitude: -80.2089 },
      { zipCode: "33102", city: "Miami", county: "Miami-Dade County", state: "Florida", stateAbbr: "FL", latitude: 25.7892, longitude: -80.2264 },
      { zipCode: "33109", city: "Miami Beach", county: "Miami-Dade County", state: "Florida", stateAbbr: "FL", latitude: 25.7823, longitude: -80.1304 },
      { zipCode: "33125", city: "Miami", county: "Miami-Dade County", state: "Florida", stateAbbr: "FL", latitude: 25.7753, longitude: -80.2392 },
      { zipCode: "33126", city: "Miami", county: "Miami-Dade County", state: "Florida", stateAbbr: "FL", latitude: 25.7344, longitude: -80.3131 },
      
      { zipCode: "85001", city: "Phoenix", county: "Maricopa County", state: "Arizona", stateAbbr: "AZ", latitude: 33.4734, longitude: -112.0960 },
      { zipCode: "85002", city: "Phoenix", county: "Maricopa County", state: "Arizona", stateAbbr: "AZ", latitude: 33.4734, longitude: -112.0584 },
      { zipCode: "85003", city: "Phoenix", county: "Maricopa County", state: "Arizona", stateAbbr: "AZ", latitude: 33.4734, longitude: -112.1346 },
      { zipCode: "85004", city: "Phoenix", county: "Maricopa County", state: "Arizona", stateAbbr: "AZ", latitude: 33.4484, longitude: -112.0741 },
      { zipCode: "85005", city: "Phoenix", county: "Maricopa County", state: "Arizona", stateAbbr: "AZ", latitude: 33.4245, longitude: -112.0741 },
      
      { zipCode: "98101", city: "Seattle", county: "King County", state: "Washington", stateAbbr: "WA", latitude: 47.6097, longitude: -122.3331 },
      { zipCode: "98102", city: "Seattle", county: "King County", state: "Washington", stateAbbr: "WA", latitude: 47.6205, longitude: -122.3237 },
      { zipCode: "98103", city: "Seattle", county: "King County", state: "Washington", stateAbbr: "WA", latitude: 47.6906, longitude: -122.3411 },
      { zipCode: "98104", city: "Seattle", county: "King County", state: "Washington", stateAbbr: "WA", latitude: 47.6021, longitude: -122.3281 },
      { zipCode: "98105", city: "Seattle", county: "King County", state: "Washington", stateAbbr: "WA", latitude: 47.6634, longitude: -122.3020 },
    ];
  }

  async loadZipCodes(): Promise<void> {
    if (this.isLoaded) return;
    
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this.performLoad();
    return this.loadPromise;
  }

  private async performLoad(): Promise<void> {
    try {
      // In a real implementation, you would load from a comprehensive dataset
      // For now, we'll use the base data and simulate loading from an API/file
      const zipData = this.getBaseZipData();
      
      this.zipCodes = zipData;
      this.zipCodeMap.clear();
      
      zipData.forEach(zip => {
        this.zipCodeMap.set(zip.zipCode, zip);
      });
      
      this.isLoaded = true;
      console.log(`Loaded ${this.zipCodes.length} ZIP codes`);
    } catch (error) {
      console.error('Failed to load ZIP codes:', error);
      throw error;
    }
  }

  async searchZipCodes(query: string, limit: number = 50): Promise<ZipCodeData[]> {
    await this.loadZipCodes();
    
    if (!query.trim()) {
      return this.zipCodes.slice(0, limit);
    }

    const lowerQuery = query.toLowerCase();
    
    return this.zipCodes
      .filter(zip => 
        zip.zipCode.includes(query) ||
        zip.city.toLowerCase().includes(lowerQuery) ||
        zip.county.toLowerCase().includes(lowerQuery) ||
        zip.state.toLowerCase().includes(lowerQuery) ||
        zip.stateAbbr.toLowerCase().includes(lowerQuery)
      )
      .slice(0, limit);
  }

  async validateZipCode(zipCode: string): Promise<ZipCodeData | null> {
    await this.loadZipCodes();
    return this.zipCodeMap.get(zipCode) || null;
  }

  async getZipCodeInfo(zipCode: string): Promise<ZipCodeData | null> {
    await this.loadZipCodes();
    
    // First check local data
    const localData = this.zipCodeMap.get(zipCode);
    if (localData) {
      return localData;
    }

    // Fallback to API if not found locally
    try {
      const response = await fetch(`https://api.zippopotam.us/us/${zipCode}`);
      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      if (data && data.places && data.places.length > 0) {
        const place = data.places[0];
        const zipData: ZipCodeData = {
          zipCode: zipCode,
          city: place['place name'] || '',
          county: `${place['admin name2'] || ''} County`.trim(),
          state: place['admin name1'] || '',
          stateAbbr: place['state abbreviation'] || '',
          latitude: parseFloat(place.latitude) || undefined,
          longitude: parseFloat(place.longitude) || undefined,
        };

        // Cache the result
        this.zipCodeMap.set(zipCode, zipData);
        this.zipCodes.push(zipData);

        return zipData;
      }
    } catch (error) {
      console.warn('Failed to fetch ZIP code from API:', error);
    }

    return null;
  }

  getAllZipCodes(): ZipCodeData[] {
    return [...this.zipCodes];
  }

  getZipCodesByState(stateAbbr: string): ZipCodeData[] {
    return this.zipCodes.filter(zip => zip.stateAbbr === stateAbbr);
  }

  getZipCodesByCounty(county: string): ZipCodeData[] {
    return this.zipCodes.filter(zip => 
      zip.county.toLowerCase().includes(county.toLowerCase())
    );
  }
}

export const zipCodeService = new ZipCodeService();
export default zipCodeService;
