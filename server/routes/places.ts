import { RequestHandler } from "express";
import { getGooglePlacesApiKey } from "../lib/apiConfig";
import { trackApiUsage } from "./apiBilling";

// Google Places API proxy endpoints
// This allows the server to handle API calls with a centralized API key
// so clients don't need to configure their own Google Places API keys

// Autocomplete endpoint - proxies Google Places Autocomplete API
export const placesAutocomplete: RequestHandler = async (req, res) => {
  try {
    const { input, types = 'address', componentRestrictions = 'country:us' } = req.query;

    if (!input || typeof input !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Input parameter is required'
      });
    }

    const googlePlacesApiKey = getGooglePlacesApiKey();
    if (!googlePlacesApiKey) {
      return res.status(503).json({
        success: false,
        error: 'Google Places API not configured on server'
      });
    }

    const params = new URLSearchParams({
      input: input,
      types: types as string,
      components: componentRestrictions as string,
      key: googlePlacesApiKey
    });

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/autocomplete/json?${params}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Google Places API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.error_message || 'Google Places API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('google_places', 'autocomplete', {
      input: input,
      requestsCount: 1,
      responseSize: data.predictions?.length || 0
    });

    // Return the predictions in a consistent format
    res.json({
      success: true,
      predictions: data.predictions || [],
      status: data.status
    });

  } catch (error) {
    console.error('Places autocomplete error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch address suggestions'
    });
  }
};

// Place details endpoint - proxies Google Places Details API
export const placeDetails: RequestHandler = async (req, res) => {
  try {
    const { placeId, fields = 'address_components,formatted_address,place_id' } = req.query;

    if (!placeId || typeof placeId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Place ID parameter is required'
      });
    }

    const googlePlacesApiKey = getGooglePlacesApiKey();
    if (!googlePlacesApiKey) {
      return res.status(503).json({
        success: false,
        error: 'Google Places API not configured on server'
      });
    }

    const params = new URLSearchParams({
      place_id: placeId,
      fields: fields as string,
      key: googlePlacesApiKey
    });

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?${params}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Google Places Details API error:', data);
      return res.status(response.status).json({
        success: false,
        error: data.error_message || 'Google Places Details API request failed',
        details: data
      });
    }

    // Track API usage for billing
    trackApiUsage('google_places', 'details', {
      placeId: placeId,
      requestsCount: 1,
      fieldsRequested: fields
    });

    // Return the place details in a consistent format
    res.json({
      success: true,
      result: data.result || {},
      status: data.status
    });

  } catch (error) {
    console.error('Place details error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch place details'
    });
  }
};

// API status endpoint - check if Google Places API is available
export const placesStatus: RequestHandler = async (req, res) => {
  try {
    const googlePlacesApiKey = getGooglePlacesApiKey();
    const hasApiKey = !!googlePlacesApiKey && googlePlacesApiKey !== 'your_google_places_api_key_here';

    res.json({
      success: true,
      available: hasApiKey,
      message: hasApiKey
        ? 'Google Places API is available'
        : 'Google Places API key not configured'
    });
  } catch (error) {
    console.error('Places status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check Places API status'
    });
  }
};
