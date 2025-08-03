# Google Places API Setup Guide (Server-Side)

This application uses a server-side proxy for the Google Places API, so **you only need to configure the API key once on your server**. Your clients won't need to set up anything - they'll automatically get address autocomplete functionality.

## 1. Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable billing for the project (required for Maps API)

## 2. Enable Required API

Enable this API in your Google Cloud Console:

1. **Places API** - For address autocomplete

Go to "APIs & Services" > "Library" and search for "Places API" to enable it.

## 3. Create API Key

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"
3. Copy the generated API key

## 4. Restrict API Key (Recommended)

For security, restrict your API key:

1. Click on your API key in the credentials list
2. Under "Application restrictions":
   - Select "IP addresses (web servers, cron jobs, etc.)"
   - Add your server's IP address(es)
3. Under "API restrictions":
   - Select "Restrict key"
   - Choose "Places API" only

## 5. Configure Your Server

Add your API key to your server environment:

### Option A: DevServer Control (Recommended)
Use the DevServer Control tool to set the environment variable securely:
```
GOOGLE_PLACES_API_KEY=your_actual_api_key_here
```

### Option B: Environment File (for development)
Add to your server's `.env` file:
```
GOOGLE_PLACES_API_KEY=your_actual_api_key_here
```

**Note:** The API key should be set on the SERVER side, not the client side. This way your clients don't need to configure anything.

## 6. Test the Setup

1. Restart your server after setting the API key
2. Open any form with address fields (Courts, Servers, Clients)
3. Start typing an address to see autocomplete suggestions

## Client Experience

**With API Key Configured:**
- Clients get real-time address autocomplete as they type
- Addresses are automatically parsed and county is auto-filled
- Professional, fast address entry experience

**Without API Key (Fallback):**
- Clients see manual address entry fields
- ZIP-to-county lookup still works automatically
- All functionality preserved, just no autocomplete suggestions

## Troubleshooting

### Common Errors:

**API Not Available**
- Check that `GOOGLE_PLACES_API_KEY` is set on the server
- Restart the server after setting the environment variable
- Check server logs for API key issues

**API Key Restrictions**
- Make sure your server's IP is allowed in API key restrictions
- Check that "Places API" is enabled for your key

**Billing Issues**
- Make sure billing is enabled for your Google Cloud project
- Check your usage limits in Google Cloud Console

### Benefits of Server-Side Setup

1. **Single Configuration**: You set up the API key once, all clients benefit
2. **Security**: API key is never exposed to client browsers
3. **Control**: You control usage and can monitor API calls
4. **Fallback**: Automatic degradation to manual entry if API is unavailable

## API Usage and Pricing

- Google Places API has a free tier with usage limits
- See [Google Maps Pricing](https://developers.google.com/maps/billing-and-pricing/pricing) for current rates
- Monitor your usage in the Google Cloud Console

## Support

For Google Maps API specific issues, consult:
- [Google Maps JavaScript API Documentation](https://developers.google.com/maps/documentation/javascript)
- [Places API Documentation](https://developers.google.com/maps/documentation/places/web-service)
- [Error Messages Reference](https://developers.google.com/maps/documentation/javascript/error-messages)
