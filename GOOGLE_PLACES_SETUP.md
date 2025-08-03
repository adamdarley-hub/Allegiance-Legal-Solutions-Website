# Google Places API Setup Guide

This application uses the Google Places API for address autocomplete functionality. Follow these steps to set up the API key.

## 1. Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable billing for the project (required for Maps API)

## 2. Enable Required APIs

Enable these APIs in your Google Cloud Console:

1. **Places API** - For address autocomplete
2. **Maps JavaScript API** - For map functionality

Go to "APIs & Services" > "Library" and search for each API to enable them.

## 3. Create API Key

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"
3. Copy the generated API key

## 4. Restrict API Key (Recommended)

For security, restrict your API key:

1. Click on your API key in the credentials list
2. Under "Application restrictions":
   - Select "HTTP referrers (web sites)"
   - Add your domain(s), e.g., `yourdomain.com/*`
3. Under "API restrictions":
   - Select "Restrict key"
   - Choose "Places API" and "Maps JavaScript API"

## 5. Configure the Application

Add your API key to the application:

### Option A: Environment File
Add to your `.env` file:
```
VITE_GOOGLE_PLACES_API_KEY=your_actual_api_key_here
```

### Option B: DevServer Control (Recommended for secrets)
Use the DevServer Control tool to set the environment variable securely.

## 6. Test the Setup

1. Restart your development server
2. Open any form with address fields (Courts, Servers, Clients)
3. Start typing an address to see autocomplete suggestions

## Troubleshooting

### Common Errors:

**InvalidKeyMapError**
- API key is missing or invalid
- Check that the key is correctly set in environment variables

**API Key Restrictions**
- Your domain might not be allowed
- Check API key restrictions in Google Cloud Console

**Billing Issues**
- Make sure billing is enabled for your Google Cloud project
- Check your usage limits

**CORS Errors**
- Add your domain to the HTTP referrers list
- Make sure you're using the correct API key

### Fallback Mode

If the Google Places API is not available, the application automatically falls back to manual address entry mode. All forms will still work, but without autocomplete suggestions.

## API Usage and Pricing

- Google Places API has a free tier with usage limits
- See [Google Maps Pricing](https://developers.google.com/maps/billing-and-pricing/pricing) for current rates
- Monitor your usage in the Google Cloud Console

## Support

For Google Maps API specific issues, consult:
- [Google Maps JavaScript API Documentation](https://developers.google.com/maps/documentation/javascript)
- [Places API Documentation](https://developers.google.com/maps/documentation/places/web-service)
- [Error Messages Reference](https://developers.google.com/maps/documentation/javascript/error-messages)
