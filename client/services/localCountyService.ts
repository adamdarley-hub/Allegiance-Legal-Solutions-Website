import zipCountyData from '../../data/completeZipCountyDatabase.json';
import { RadarCountyData } from './radarCountyService';

interface ZipCountyLookup {
  zipToCounty: {
    [zipCode: string]: {
      county: string;
      state: string;
      stateCode: string;
      cities: string[];
    };
  };
  countyToZips: {
    [countyKey: string]: string[];
  };
}

class LocalCountyService {
  private data: ZipCountyLookup;

  constructor() {
    this.data = zipCountyData as ZipCountyLookup;
    console.log('🇺🇸 COMPLETE US County database loaded!');
    console.log('📊 Counties:', Object.keys(this.data.countyToZips).length);
    console.log('📊 ZIP codes:', Object.keys(this.data.zipToCounty).length);
    console.log('🗺️ Covering all 50 states with comprehensive data');
  }

  // Fast ZIP code to county lookup
  getCountyForZipCode(zipCode: string): RadarCountyData | null {
    const result = this.data.zipToCounty[zipCode];
    if (!result) {
      return null;
    }

    return {
      zipCode: zipCode,
      city: result.cities[0] || 'Unknown',
      county: result.county,
      state: result.state,
      stateCode: result.stateCode,
      country: 'United States',
      countryCode: 'US',
      coordinates: undefined // Local data doesn't include coordinates
    };
  }

  // Get all ZIP codes for a county
  getZipCodesForCounty(county: string, stateCode: string): RadarCountyData[] {
    const countyKey = `${county}, ${stateCode}`;
    const zipCodes = this.data.countyToZips[countyKey];
    
    if (!zipCodes) {
      return [];
    }

    return zipCodes.map(zipCode => {
      const zipData = this.data.zipToCounty[zipCode];
      return {
        zipCode: zipCode,
        city: zipData?.cities[0] || 'Unknown',
        county: county,
        state: zipData?.state || stateCode,
        stateCode: stateCode,
        country: 'United States',
        countryCode: 'US',
        coordinates: undefined
      };
    }).sort((a, b) => a.zipCode.localeCompare(b.zipCode));
  }

  // Search for counties by partial name
  searchCounties(searchTerm: string, stateCode?: string): string[] {
    const counties = Object.keys(this.data.countyToZips);
    
    return counties
      .filter(countyKey => {
        const [county, state] = countyKey.split(', ');
        const matchesSearch = county.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesState = !stateCode || state === stateCode;
        return matchesSearch && matchesState;
      })
      .map(countyKey => countyKey.split(', ')[0])
      .sort();
  }

  // Get all counties for a state
  getCountiesForState(stateCode: string): string[] {
    return Object.keys(this.data.countyToZips)
      .filter(countyKey => countyKey.endsWith(`, ${stateCode}`))
      .map(countyKey => countyKey.split(', ')[0])
      .sort();
  }

  // Check if a county exists in our database
  hasCounty(county: string, stateCode: string): boolean {
    const countyKey = `${county}, ${stateCode}`;
    return countyKey in this.data.countyToZips;
  }

  // Get statistics about the database
  getStats() {
    const totalZipCodes = Object.keys(this.data.zipToCounty).length;
    const totalCounties = Object.keys(this.data.countyToZips).length;
    const states = new Set(Object.values(this.data.zipToCounty).map(z => z.stateCode));
    
    return {
      totalZipCodes,
      totalCounties,
      totalStates: states.size,
      availableStates: Array.from(states).sort()
    };
  }

  // Get detailed county information
  getCountyDetails(county: string, stateCode: string) {
    const zipCodes = this.getZipCodesForCounty(county, stateCode);
    if (zipCodes.length === 0) {
      return null;
    }

    const cities = new Set<string>();
    zipCodes.forEach(zip => {
      const zipData = this.data.zipToCounty[zip.zipCode];
      if (zipData?.cities) {
        zipData.cities.forEach(city => cities.add(city));
      }
    });

    return {
      county,
      state: zipCodes[0].state,
      stateCode,
      zipCodes: zipCodes.length,
      cities: Array.from(cities).sort(),
      zipCodeList: zipCodes.map(z => z.zipCode)
    };
  }
}

const localCountyService = new LocalCountyService();
export default localCountyService;
export { LocalCountyService };
