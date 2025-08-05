import { RequestHandler } from "express";
import { getRadarSecretKey, getRadarPublishableKey } from "../lib/apiConfig";
import { trackApiUsage } from "./apiBilling";

// Radar.io API proxy endpoints
// This allows the server to handle API calls with a centralized API key
// so clients don't need to configure their own Radar API keys

const RADAR_API_BASE = 'https://api.radar.io/v1';

// Helper function to convert Radar address format to Google Places address_components format
const convertRadarToGoogleComponents = (radarAddress: any) => {
  const components = [];

  // Street number
  if (radarAddress.number) {
    components.push({
      long_name: radarAddress.number,
      short_name: radarAddress.number,
      types: ['street_number']
    });
  }

  // Street name
  if (radarAddress.street) {
    components.push({
      long_name: radarAddress.street,
      short_name: radarAddress.street,
      types: ['route']
    });
  }

  // City
  if (radarAddress.city) {
    components.push({
      long_name: radarAddress.city,
      short_name: radarAddress.city,
      types: ['locality', 'political']
    });
  }

  // County
  if (radarAddress.county) {
    components.push({
      long_name: radarAddress.county,
      short_name: radarAddress.county,
      types: ['administrative_area_level_2', 'political']
    });
  }

  // State
  if (radarAddress.state) {
    components.push({
      long_name: radarAddress.state,
      short_name: radarAddress.stateCode || radarAddress.state,
      types: ['administrative_area_level_1', 'political']
    });
  }

  // Country
  if (radarAddress.country) {
    components.push({
      long_name: radarAddress.country,
      short_name: radarAddress.countryCode || radarAddress.country,
      types: ['country', 'political']
    });
  }

  // Postal code
  if (radarAddress.postalCode) {
    components.push({
      long_name: radarAddress.postalCode,
      short_name: radarAddress.postalCode,
      types: ['postal_code']
    });
  }

  return components;
};

// Helper function to get appropriate API key
const getApiKey = (useSecret = true) => {
  if (useSecret) {
    return getRadarSecretKey();
  }
  return getRadarPublishableKey();
};

// Search autocomplete endpoint - proxies Radar Search Autocomplete API
export const radarAutocomplete: RequestHandler = async (req, res) => {
  try {
    const { query, country = 'US', layers = 'address,poi', limit = 5 } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required'
      });
    }

    const apiKey = getApiKey(true); // Use secret key for server-side
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    // Debug logging for API key issues
    console.log('Radar API call debug:', {
      endpoint: 'autocomplete',
      hasApiKey: !!apiKey,
      keyPrefix: apiKey ? `${apiKey.substring(0, 15)}...` : 'none',
      envSecretKey: process.env.RADAR_SECRET_KEY ? `${process.env.RADAR_SECRET_KEY.substring(0, 15)}...` : 'none',
      envPublishableKey: process.env.RADAR_PUBLISHABLE_KEY ? `${process.env.RADAR_PUBLISHABLE_KEY.substring(0, 15)}...` : 'none',
      query: query
    });

    const params = new URLSearchParams({
      query: query,
      country: country as string,
      layers: layers as string,
      limit: limit.toString(),
    });

    const response = await fetch(
      `${RADAR_API_BASE}/search/autocomplete?${params}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Autocomplete API error:', {
        status: response.status,
        statusText: response.statusText,
        data: data,
        headers: Object.fromEntries(response.headers.entries())
      });

      // Special handling for 401 errors
      if (response.status === 401) {
        return res.status(401).json({
          success: false,
          error: 'Radar API authentication failed. Please check your API key in Admin Settings.',
          details: {
            message: data.meta?.message || 'Unauthorized',
            hint: 'Verify that your Radar secret key is correct and has the necessary permissions'
          }
        });
      }

      return res.status(response.status).json({
        success: false,
        error: data.message || 'Radar Autocomplete API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'autocomplete', {
      query: query,
      requestsCount: 1,
      responseSize: data.addresses?.length || 0
    });

    // Return the addresses in a consistent format
    res.json({
      success: true,
      addresses: data.addresses || [],
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar autocomplete error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch address suggestions'
    });
  }
};

// Forward geocoding endpoint - proxies Radar Geocoding API
export const radarGeocode: RequestHandler = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const params = new URLSearchParams({
      query: query,
    });

    const response = await fetch(
      `${RADAR_API_BASE}/geocode/forward?${params}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    // Debug logging to understand Radar's geocoding response format
    console.log('Radar geocoding response:', {
      status: response.status,
      addresses: data.addresses?.slice(0, 1), // Log only first address to avoid spam
      query: query
    });

    if (!response.ok) {
      console.error('Radar Geocoding API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Radar Geocoding API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'geocode', {
      query: query,
      requestsCount: 1,
      resultsCount: data.addresses?.length || 0
    });

    // Convert Radar format to Google Places format for compatibility
    if (data.addresses && data.addresses.length > 0) {
      const radarAddress = data.addresses[0]; // Take the first/best result

      // Convert to Google Places format
      const result = {
        formatted_address: radarAddress.formattedAddress,
        place_id: radarAddress.placeId || radarAddress._id,
        address_components: convertRadarToGoogleComponents(radarAddress)
      };

      res.json({
        success: true,
        result: result,
        meta: data.meta
      });
    } else {
      res.json({
        success: false,
        error: 'No geocoding results found',
        addresses: []
      });
    }

  } catch (error) {
    console.error('Radar geocoding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to geocode address'
    });
  }
};

// Reverse geocoding endpoint - proxies Radar Reverse Geocoding API
export const radarReverseGeocode: RequestHandler = async (req, res) => {
  try {
    const { coordinates } = req.query;

    if (!coordinates || typeof coordinates !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Coordinates parameter is required (lat,lng)'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const params = new URLSearchParams({
      coordinates: coordinates,
    });

    const response = await fetch(
      `${RADAR_API_BASE}/geocode/reverse?${params}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Reverse Geocoding API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Radar Reverse Geocoding API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'reverse_geocode', {
      coordinates: coordinates,
      requestsCount: 1,
      resultsCount: data.addresses?.length || 0
    });

    res.json({
      success: true,
      addresses: data.addresses || [],
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar reverse geocoding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reverse geocode coordinates'
    });
  }
};

// Route matrix endpoint for distance/time calculations
export const radarRoute: RequestHandler = async (req, res) => {
  try {
    const { origins, destinations, mode = 'car' } = req.query;

    if (!origins || !destinations) {
      return res.status(400).json({
        success: false,
        error: 'Origins and destinations parameters are required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const params = new URLSearchParams({
      origins: origins as string,
      destinations: destinations as string,
      mode: mode as string,
    });

    const response = await fetch(
      `${RADAR_API_BASE}/route/matrix?${params}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Route API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Radar Route API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'route', {
      origins: origins,
      destinations: destinations,
      requestsCount: 1,
    });

    res.json({
      success: true,
      origins: data.origins || [],
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar route error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate route'
    });
  }
};

// Geofences management
export const radarCreateGeofence: RequestHandler = async (req, res) => {
  try {
    const { description, type, coordinates, geometryRadius, metadata } = req.body;

    if (!description || !coordinates) {
      return res.status(400).json({
        success: false,
        error: 'Description and coordinates are required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const response = await fetch(
      `${RADAR_API_BASE}/geofences`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description,
          type: type || 'circle',
          coordinates,
          geometryRadius: geometryRadius || 100,
          metadata: metadata || {},
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Geofence API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Failed to create geofence',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'geofence_create', {
      description,
      requestsCount: 1,
    });

    res.json({
      success: true,
      geofence: data.geofence,
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar create geofence error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create geofence'
    });
  }
};

// Track users/process servers
export const radarTrack: RequestHandler = async (req, res) => {
  try {
    const { userId, latitude, longitude, metadata } = req.body;

    if (!userId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        error: 'userId, latitude, and longitude are required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const response = await fetch(
      `${RADAR_API_BASE}/track`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-Radar-User-Id': userId,
        },
        body: JSON.stringify({
          latitude,
          longitude,
          metadata: metadata || {},
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Track API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Failed to track user',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'track', {
      userId,
      requestsCount: 1,
      eventsCount: data.events?.length || 0,
    });

    res.json({
      success: true,
      events: data.events || [],
      user: data.user,
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar track error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to track user location'
    });
  }
};

// Get trips for process servers
export const radarTrips: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'userId parameter is required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const response = await fetch(
      `${RADAR_API_BASE}/trips?userId=${userId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Radar Trips API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.message || 'Failed to get trips',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('radar', 'trips', {
      userId,
      requestsCount: 1,
      tripsCount: data.trips?.length || 0,
    });

    res.json({
      success: true,
      trips: data.trips || [],
      meta: data.meta
    });

  } catch (error) {
    console.error('Radar trips error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trips'
    });
  }
};

// Fast ZIP-to-county lookup endpoint
export const nominatimZipToCounty: RequestHandler = async (req, res) => {
  try {
    const { zipCode } = req.query;

    if (!zipCode || typeof zipCode !== 'string' || zipCode.length !== 5) {
      return res.status(400).json({
        success: false,
        error: 'Valid 5-digit ZIP code is required'
      });
    }

    console.log('Looking up county for ZIP code:', zipCode);

    const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${zipCode}&format=json&addressdetails=1&limit=1&countrycodes=us`;

    const response = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'Process-Server-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      return res.json({
        success: false,
        error: `ZIP code ${zipCode} not found. Please verify the ZIP code is valid.`
      });
    }

    const address = data[0].address;
    if (!address || !address.county || !address.state) {
      return res.json({
        success: false,
        error: `Could not determine county for ZIP code ${zipCode}`
      });
    }

    console.log(`ZIP ${zipCode} found in ${address.county}, ${address.state}`);
    console.log('Raw Nominatim response:', JSON.stringify(address, null, 2));

    // State name to code mapping for common US states
    const stateNameToCode: { [key: string]: string } = {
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

    // Determine state code
    let stateCode = address.state_code?.toUpperCase();
    if (!stateCode && address.state) {
      stateCode = stateNameToCode[address.state] || address.state.substring(0, 2).toUpperCase();
    }

    res.json({
      success: true,
      zipCode: zipCode,
      city: address.city || address.town || address.village || 'Unknown',
      county: address.county,
      state: address.state,
      stateCode: stateCode,
      country: address.country,
      coordinates: {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon)
      }
    });

  } catch (error) {
    console.error('ZIP to county lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to lookup county for ZIP code'
    });
  }
};

// Nominatim-based county ZIP discovery endpoint
export const nominatimCountyZipDiscovery: RequestHandler = async (req, res) => {
  try {
    const { county, state } = req.query;

    if (!county || !state || typeof county !== 'string' || typeof state !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'County and state parameters are required'
      });
    }

    const discoveredZips = [];
    const processedZips = new Set();

    try {
      // Step 1: Get county boundary from Nominatim
      const countyQuery = `${county}, ${state}, USA`;
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(countyQuery)}&format=json&addressdetails=1&limit=1&polygon_geojson=1`;

      console.log('Searching for county:', countyQuery);

      const countyResponse = await fetch(nominatimUrl, {
        headers: {
          'User-Agent': 'Process-Server-App/1.0'
        }
      });

      if (!countyResponse.ok) {
        throw new Error(`Nominatim API error: ${countyResponse.status}`);
      }

      const countyData = await countyResponse.json();

      if (!countyData || countyData.length === 0) {
        return res.json({
          success: false,
          error: `County "${county}, ${state}" not found. Please check the county name and try again.`,
          zipCodes: []
        });
      }

      const countyInfo = countyData[0];
      const boundingBox = countyInfo.boundingbox; // [south, north, west, east]

      if (!boundingBox || boundingBox.length !== 4) {
        throw new Error('No bounding box available for county');
      }

      console.log('County found with bounding box:', boundingBox);

      // Step 2: Sample points within the county bounding box
      const [south, north, west, east] = boundingBox.map(Number);
      const latStep = (north - south) / 10; // 10x10 grid
      const lonStep = (east - west) / 10;

      const samplePoints = [];
      for (let i = 0; i <= 10; i++) {
        for (let j = 0; j <= 10; j++) {
          const lat = south + (i * latStep);
          const lon = west + (j * lonStep);
          samplePoints.push({ lat, lon });
        }
      }

      console.log(`Generated ${samplePoints.length} sample points for reverse geocoding`);

      // Step 3: Reverse geocode each sample point to find ZIP codes
      for (const point of samplePoints) {
        try {
          const reverseUrl = `https://nominatim.openstreetmap.org/reverse?lat=${point.lat}&lon=${point.lon}&format=json&addressdetails=1&zoom=18`;

          const reverseResponse = await fetch(reverseUrl, {
            headers: {
              'User-Agent': 'Process-Server-App/1.0'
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

              // Verify this point is actually in our target county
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
                  coordinates: {
                    latitude: point.lat,
                    longitude: point.lon
                  },
                  formattedAddress: reverseData.display_name
                });
              }
            }
          }

          // Rate limiting - Nominatim requires 1 request per second
          await new Promise(resolve => setTimeout(resolve, 1100));

        } catch (error) {
          console.error(`Error reverse geocoding point ${point.lat}, ${point.lon}:`, error);
          // Continue with other points
        }
      }

      // Step 4: If we found few ZIP codes, try a denser sampling
      if (discoveredZips.length < 5 && samplePoints.length < 200) {
        console.log('Few ZIP codes found, trying denser sampling...');

        const denseLatStep = (north - south) / 20; // 20x20 grid
        const denseLonStep = (east - west) / 20;

        for (let i = 0; i <= 20; i += 2) { // Sample every other point to avoid too many requests
          for (let j = 0; j <= 20; j += 2) {
            const lat = south + (i * denseLatStep);
            const lon = west + (j * denseLonStep);

            try {
              const reverseUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=18`;

              const reverseResponse = await fetch(reverseUrl, {
                headers: {
                  'User-Agent': 'Process-Server-App/1.0'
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
                      coordinates: {
                        latitude: lat,
                        longitude: lon
                      },
                      formattedAddress: reverseData.display_name
                    });
                  }
                }
              }

              await new Promise(resolve => setTimeout(resolve, 1100));

            } catch (error) {
              console.error(`Error in dense sampling at ${lat}, ${lon}:`, error);
            }
          }
        }
      }

    } catch (error) {
      console.error('Error in county ZIP discovery:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to discover ZIP codes using geographic data',
        details: error.message
      });
    }

    // Remove duplicates and sort
    const uniqueZips = Array.from(
      new Map(discoveredZips.map(zip => [zip.zipCode, zip])).values()
    ).sort((a, b) => a.zipCode.localeCompare(b.zipCode));

    console.log(`Discovery complete: found ${uniqueZips.length} unique ZIP codes`);

    res.json({
      success: true,
      zipCodes: uniqueZips,
      meta: {
        county: county,
        state: state,
        discovered: uniqueZips.length,
        method: 'nominatim-geographic-sampling'
      }
    });

  } catch (error) {
    console.error('Nominatim county ZIP discovery error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to discover ZIP codes for county using geographic data'
    });
  }
};

// County ZIP discovery endpoint - find all ZIP codes in a county using Radar
export const radarCountyZipDiscovery: RequestHandler = async (req, res) => {
  try {
    const { county, state } = req.query;

    if (!county || !state || typeof county !== 'string' || typeof state !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'County and state parameters are required'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const discoveredZips = [];
    const processedZips = new Set();

    try {
      // Strategy 1: Search by county name to get initial coordinates
      const countySearchParams = new URLSearchParams({
        query: `${county}, ${state}`,
      });

      const countyResponse = await fetch(
        `${RADAR_API_BASE}/geocode/forward?${countySearchParams}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const countyData = await countyResponse.json();
      let centerCoordinates = null;

      if (countyResponse.ok && countyData.addresses && countyData.addresses.length > 0) {
        centerCoordinates = countyData.addresses[0].coordinate;
      }

      // Strategy 2: Try common ZIP code patterns for the state
      const stateZipRanges = {
        'TX': [73000, 73999, 75000, 79999], // Texas ZIP ranges
        'CA': [90000, 96199], // California ZIP ranges
        'NY': [10000, 14999], // New York ZIP ranges
        'FL': [32000, 34999], // Florida ZIP ranges
        'PA': [15000, 19699], // Pennsylvania ZIP ranges
      };

      const zipRange = stateZipRanges[state.toUpperCase()];
      if (zipRange) {
        const [start, end] = zipRange;

        // Sample ZIP codes within the state range (every 10th to avoid too many API calls)
        const sampleSize = Math.min(200, Math.floor((end - start) / 10));
        const step = Math.floor((end - start) / sampleSize);

        for (let i = 0; i < sampleSize; i++) {
          const zipCode = (start + (i * step)).toString().padStart(5, '0');

          if (processedZips.has(zipCode)) continue;
          processedZips.add(zipCode);

          try {
            const params = new URLSearchParams({
              query: zipCode,
            });

            const response = await fetch(
              `${RADAR_API_BASE}/geocode/forward?${params}`,
              {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${apiKey}`,
                  'Content-Type': 'application/json',
                },
              }
            );

            const data = await response.json();

            if (response.ok && data.addresses && data.addresses.length > 0) {
              const address = data.addresses[0];

              // Check if this ZIP code is in the target county
              if (address.county && address.county.toLowerCase().includes(county.toLowerCase()) &&
                  address.stateCode === state.toUpperCase()) {
                discoveredZips.push({
                  zipCode: zipCode,
                  city: address.city,
                  county: address.county,
                  state: address.state,
                  stateCode: address.stateCode,
                  coordinates: address.coordinate,
                  formattedAddress: address.formattedAddress
                });
              }
            }

            // Add delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 50));

          } catch (error) {
            console.error(`Error geocoding ZIP ${zipCode}:`, error);
          }
        }
      }

      // Strategy 3: If we found some ZIPs, use nearby search to find more
      if (discoveredZips.length > 0 && centerCoordinates) {
        // Use the center coordinates to search for nearby addresses
        const nearbyParams = new URLSearchParams({
          coordinates: `${centerCoordinates.latitude},${centerCoordinates.longitude}`,
        });

        try {
          const nearbyResponse = await fetch(
            `${RADAR_API_BASE}/geocode/reverse?${nearbyParams}`,
            {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
            }
          );

          const nearbyData = await nearbyResponse.json();

          if (nearbyResponse.ok && nearbyData.addresses) {
            nearbyData.addresses.forEach(address => {
              if (address.county && address.county.toLowerCase().includes(county.toLowerCase()) &&
                  address.stateCode === state.toUpperCase() &&
                  address.postalCode &&
                  !discoveredZips.some(z => z.zipCode === address.postalCode)) {
                discoveredZips.push({
                  zipCode: address.postalCode,
                  city: address.city,
                  county: address.county,
                  state: address.state,
                  stateCode: address.stateCode,
                  coordinates: address.coordinate,
                  formattedAddress: address.formattedAddress
                });
              }
            });
          }
        } catch (error) {
          console.error('Error with nearby search:', error);
        }
      }

    } catch (error) {
      console.error('Error in ZIP discovery:', error);
    }

    // Remove duplicates and sort
    const uniqueZips = Array.from(
      new Map(discoveredZips.map(zip => [zip.zipCode, zip])).values()
    ).sort((a, b) => a.zipCode.localeCompare(b.zipCode));

    // Track API usage for billing
    trackApiUsage('radar', 'county_zip_discovery', {
      county: county,
      state: state,
      requestsCount: processedZips.size,
      discoveredCount: uniqueZips.length
    });

    res.json({
      success: true,
      zipCodes: uniqueZips,
      meta: {
        county: county,
        state: state,
        discovered: uniqueZips.length,
        apiCalls: processedZips.size
      }
    });

  } catch (error) {
    console.error('Radar county ZIP discovery error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to discover ZIP codes for county'
    });
  }
};

// County lookup endpoint - get county info for ZIP codes using Radar
export const radarCountyLookup: RequestHandler = async (req, res) => {
  try {
    const { zipCodes } = req.query;

    if (!zipCodes || typeof zipCodes !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'zipCodes parameter is required (comma-separated list)'
      });
    }

    const apiKey = getApiKey(true);
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: 'Radar API not configured on server'
      });
    }

    const zipCodeList = zipCodes.split(',').map(zip => zip.trim());
    const countyResults = [];

    // Process ZIP codes in batches to avoid overwhelming the API
    for (const zipCode of zipCodeList) {
      try {
        const params = new URLSearchParams({
          query: zipCode,
        });

        const response = await fetch(
          `${RADAR_API_BASE}/geocode/forward?${params}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
          }
        );

        const data = await response.json();

        if (response.ok && data.addresses && data.addresses.length > 0) {
          const address = data.addresses[0];
          countyResults.push({
            zipCode: zipCode,
            city: address.city,
            county: address.county,
            state: address.state,
            stateCode: address.stateCode,
            country: address.country,
            countryCode: address.countryCode,
            formattedAddress: address.formattedAddress,
            coordinates: address.coordinate
          });
        } else {
          // If geocoding fails, add empty result
          countyResults.push({
            zipCode: zipCode,
            city: null,
            county: null,
            state: null,
            stateCode: null,
            error: 'No geocoding results found'
          });
        }

        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`Error geocoding ZIP ${zipCode}:`, error);
        countyResults.push({
          zipCode: zipCode,
          city: null,
          county: null,
          state: null,
          stateCode: null,
          error: 'Geocoding failed'
        });
      }
    }

    // Track API usage for billing
    trackApiUsage('radar', 'county_lookup', {
      zipCodes: zipCodes,
      requestsCount: zipCodeList.length,
      successCount: countyResults.filter(r => !r.error).length
    });

    res.json({
      success: true,
      counties: countyResults,
      meta: {
        processed: zipCodeList.length,
        successful: countyResults.filter(r => !r.error).length
      }
    });

  } catch (error) {
    console.error('Radar county lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to lookup county information'
    });
  }
};

// API status endpoint - check if Radar API is available
export const radarStatus: RequestHandler = async (req, res) => {
  try {
    const secretKey = getRadarSecretKey();
    const publishableKey = getRadarPublishableKey();
    const hasSecretKey = !!secretKey;
    const hasPublishableKey = !!publishableKey;

    console.log('Radar status check:', {
      hasSecretKey,
      hasPublishableKey,
      secretKeyPrefix: secretKey ? `${secretKey.substring(0, 15)}...` : 'none',
      publishableKeyPrefix: publishableKey ? `${publishableKey.substring(0, 15)}...` : 'none',
      envSecretKey: process.env.RADAR_SECRET_KEY ? `${process.env.RADAR_SECRET_KEY.substring(0, 15)}...` : 'none',
      envPublishableKey: process.env.RADAR_PUBLISHABLE_KEY ? `${process.env.RADAR_PUBLISHABLE_KEY.substring(0, 15)}...` : 'none'
    });

    res.json({
      success: true,
      available: hasSecretKey || hasPublishableKey,
      hasSecretKey,
      hasPublishableKey,
      message: (hasSecretKey || hasPublishableKey)
        ? 'Radar API is available'
        : 'Radar API keys not configured'
    });
  } catch (error) {
    console.error('Radar status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check Radar API status'
    });
  }
};
