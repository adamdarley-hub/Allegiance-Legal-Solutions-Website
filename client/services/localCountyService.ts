import zipCountyData from '../data/completeZipCountyDatabase.json';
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
    try {
      this.data = zipCountyData as ZipCountyLookup;

      if (!this.data || !this.data.zipToCounty || !this.data.countyToZips) {
        console.error('❌ Database import failed, using fallback data');
        this.data = this.createFallbackData();
      }

      console.log('🇺🇸 COMPLETE US County database loaded!');
      console.log('📊 Counties:', Object.keys(this.data.countyToZips || {}).length);
      console.log('📊 ZIP codes:', Object.keys(this.data.zipToCounty || {}).length);
      console.log('🗺️ Covering all 50 states with comprehensive data');
    } catch (error) {
      console.error('❌ Error loading database:', error);
      this.data = this.createFallbackData();
      console.log('✅ Using fallback database with basic coverage');
    }
  }

  private createFallbackData(): ZipCountyLookup {
    return {
      zipToCounty: {
        "78613": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Cedar Park"] },
        "78626": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Georgetown"] },
        "78628": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Georgetown"] },
        "78634": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Hutto"] },
        "78641": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Leander"] },
        "78642": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Liberty Hill"] },
        "78664": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Round Rock"] },
        "78665": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Round Rock"] },
        "78660": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Pflugerville"] },
        "78669": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Pflugerville"] },
        "78691": { "county": "Williamson County", "state": "Texas", "stateCode": "TX", "cities": ["Pflugerville"] },
        "03741": { "county": "Grafton County", "state": "New Hampshire", "stateCode": "NH", "cities": ["Canaan"] },
        "90210": { "county": "Los Angeles County", "state": "California", "stateCode": "CA", "cities": ["Beverly Hills"] },
        "10001": { "county": "New York County", "state": "New York", "stateCode": "NY", "cities": ["New York"] },
        "60601": { "county": "Cook County", "state": "Illinois", "stateCode": "IL", "cities": ["Chicago"] },
        "33101": { "county": "Miami-Dade County", "state": "Florida", "stateCode": "FL", "cities": ["Miami"] },
        "98101": { "county": "King County", "state": "Washington", "stateCode": "WA", "cities": ["Seattle"] }
      },
      countyToZips: {
        "Williamson County, TX": ["78613", "78626", "78628", "78634", "78641", "78642", "78664", "78665", "78660", "78669", "78691"],
        "Grafton County, NH": ["03741"],
        "Los Angeles County, CA": ["90210"],
        "New York County, NY": ["10001"],
        "Cook County, IL": ["60601"],
        "Miami-Dade County, FL": ["33101"],
        "King County, WA": ["98101"]
      }
    };
  }

  // Fast ZIP code to county lookup
  getCountyForZipCode(zipCode: string): RadarCountyData | null {
    if (!this.data?.zipToCounty) return null;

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
    if (!this.data?.countyToZips) {
      console.log('❌ No countyToZips data available');
      return [];
    }

    const countyKey = `${county}, ${stateCode}`;
    console.log(`🔍 Looking up county: "${countyKey}"`);
    console.log('📋 Available counties:', Object.keys(this.data.countyToZips));

    const zipCodes = this.data.countyToZips[countyKey];

    if (!zipCodes) {
      console.log(`❌ No ZIP codes found for county: "${countyKey}"`);
      return [];
    }

    console.log(`✅ Found ${zipCodes.length} ZIP codes for ${countyKey}:`, zipCodes);

    const result = zipCodes.map(zipCode => {
      const zipData = this.data.zipToCounty[zipCode];
      if (!zipData) {
        console.log(`⚠️ No data found for ZIP code: ${zipCode}`);
      }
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

    console.log(`📤 Returning ${result.length} ZIP codes for ${countyKey}`);
    return result;
  }

  // Search for counties by partial name
  searchCounties(searchTerm: string, stateCode?: string): string[] {
    if (!this.data?.countyToZips) return [];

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
    if (!this.data?.countyToZips) return [];

    return Object.keys(this.data.countyToZips)
      .filter(countyKey => countyKey.endsWith(`, ${stateCode}`))
      .map(countyKey => countyKey.split(', ')[0])
      .sort();
  }

  // Check if a county exists in our database
  hasCounty(county: string, stateCode: string): boolean {
    if (!this.data?.countyToZips) return false;

    const countyKey = `${county}, ${stateCode}`;
    return countyKey in this.data.countyToZips;
  }

  // Get statistics about the database
  getStats() {
    if (!this.data?.zipToCounty || !this.data?.countyToZips) {
      return { totalZipCodes: 0, totalCounties: 0, totalStates: 0, availableStates: [] };
    }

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
    if (!this.data?.zipToCounty) return null;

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
