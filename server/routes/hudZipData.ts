import { RequestHandler } from "express";
import { trackApiUsage } from "./apiBilling";

// HUD ZIP Code Crosswalk API endpoint
// This provides official government data mapping ZIP codes to counties
const HUD_API_BASE = 'https://www.huduser.gov/hudapi/public/usps';

interface HudZipCodeData {
  zip: string;
  county: string;
  city: string;
  state: string;
  res_ratio: number;
  bus_ratio: number;
  oth_ratio: number;
  tot_ratio: number;
}

interface CachedCountyData {
  county: string;
  state: string;
  zipCodes: Array<{
    zipCode: string;
    city: string;
    residential: number;
    business: number;
  }>;
  lastUpdated: number;
}

// Cache for county ZIP code data (24 hour expiry)
const countyZipCache = new Map<string, CachedCountyData>();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Get ZIP codes for a county using HUD USPS Crosswalk data
export const hudCountyZipLookup: RequestHandler = async (req, res) => {
  try {
    const { county, state } = req.query;

    if (!county || !state || typeof county !== 'string' || typeof state !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'County and state parameters are required'
      });
    }

    const cacheKey = `${county.toLowerCase()}-${state.toLowerCase()}`;
    const now = Date.now();

    // Check cache first
    const cached = countyZipCache.get(cacheKey);
    if (cached && (now - cached.lastUpdated) < CACHE_DURATION) {
      console.log(`Returning cached data for ${county}, ${state}`);
      return res.json({
        success: true,
        county: cached.county,
        state: cached.state,
        zipCodes: cached.zipCodes,
        source: 'HUD USPS Crosswalk (cached)',
        cached: true
      });
    }

    console.log(`Fetching ZIP codes for ${county}, ${state} from HUD API...`);

    // Fetch current quarter data from HUD API
    // Format: ST for state code, COUNTY for county name
    const stateCode = state.length === 2 ? state.toUpperCase() : getStateCode(state);
    const hudUrl = `${HUD_API_BASE}?type=5&query=${stateCode}`;

    const response = await fetch(hudUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'ServeManager-Process-Server-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`HUD API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.data || !Array.isArray(data.data.results)) {
      throw new Error('Invalid response format from HUD API');
    }

    // Filter results for the specific county
    const countyResults = data.data.results.filter((item: HudZipCodeData) => 
      item.county && item.county.toLowerCase().includes(county.toLowerCase())
    );

    if (countyResults.length === 0) {
      return res.json({
        success: false,
        error: `No ZIP codes found for ${county}, ${state}. Please check the county name.`,
        zipCodes: []
      });
    }

    // Process and deduplicate ZIP codes
    const zipCodeMap = new Map();
    
    countyResults.forEach((item: HudZipCodeData) => {
      const zip = item.zip;
      if (zip && zip.length === 5) {
        if (!zipCodeMap.has(zip)) {
          zipCodeMap.set(zip, {
            zipCode: zip,
            city: item.city || 'Unknown',
            county: item.county,
            state: item.state,
            residential: item.res_ratio || 0,
            business: item.bus_ratio || 0
          });
        }
      }
    });

    const zipCodes = Array.from(zipCodeMap.values())
      .sort((a, b) => a.zipCode.localeCompare(b.zipCode));

    // Cache the results
    const cacheData: CachedCountyData = {
      county: countyResults[0].county,
      state: countyResults[0].state,
      zipCodes: zipCodes,
      lastUpdated: now
    };
    countyZipCache.set(cacheKey, cacheData);

    // Track API usage
    trackApiUsage('hud', 'county_zip_lookup', {
      county: county,
      state: state,
      zipCodesFound: zipCodes.length
    });

    console.log(`Found ${zipCodes.length} ZIP codes for ${county}, ${state}`);

    res.json({
      success: true,
      county: cacheData.county,
      state: cacheData.state,
      zipCodes: zipCodes,
      source: 'HUD USPS Crosswalk',
      cached: false
    });

  } catch (error) {
    console.error('HUD county ZIP lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch ZIP codes from HUD database',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// ZIP code to county lookup using HUD data
export const hudZipToCounty: RequestHandler = async (req, res) => {
  try {
    const { zipCode } = req.query;

    if (!zipCode || typeof zipCode !== 'string' || zipCode.length !== 5) {
      return res.status(400).json({
        success: false,
        error: 'Valid 5-digit ZIP code is required'
      });
    }

    console.log(`Looking up county for ZIP code ${zipCode} using HUD data...`);

    const hudUrl = `${HUD_API_BASE}?type=1&query=${zipCode}`;

    const response = await fetch(hudUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'ServeManager-Process-Server-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`HUD API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.data || !Array.isArray(data.data.results) || data.data.results.length === 0) {
      return res.json({
        success: false,
        error: `ZIP code ${zipCode} not found in HUD database`
      });
    }

    const result = data.data.results[0];

    // Track API usage
    trackApiUsage('hud', 'zip_to_county', {
      zipCode: zipCode
    });

    res.json({
      success: true,
      zipCode: zipCode,
      city: result.city,
      county: result.county,
      state: result.state,
      coordinates: null, // HUD data doesn't include coordinates
      source: 'HUD USPS Crosswalk'
    });

  } catch (error) {
    console.error('HUD ZIP to county lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to lookup county using HUD database',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Helper function to convert state names to codes
function getStateCode(stateName: string): string {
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
  
  return stateMap[stateName] || stateName.toUpperCase();
}

// Clear cache endpoint for admin use
export const hudClearCache: RequestHandler = async (req, res) => {
  try {
    countyZipCache.clear();
    res.json({
      success: true,
      message: 'HUD ZIP code cache cleared'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
};
