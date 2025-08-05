# Vercel Environment Variables Setup

## Required Environment Variables for Vercel Deployment

Configure these environment variables in your Vercel project dashboard:

### 🗺️ Radar.io (Address Autocomplete & Geocoding)
```
RADAR_API_KEY=your_radar_api_key_here
```

### 🗄️ Supabase (Database & Authentication)
```
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 💳 Stripe (Payments)
```
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
```

### 🏢 ServeManager API Integration
```
SERVEMANAGER_API_KEY=your_servemanager_api_key
SERVEMANAGER_API_URL=your_servemanager_api_url
```

### ⚙️ Application Configuration
```
NODE_ENV=production
PORT=3000
PING_MESSAGE=Server is running
```

### 🔐 Security & Audit
```
JWT_SECRET=your_jwt_secret_for_auth
AUDIT_RETENTION_DAYS=90
```

## Setting Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add each variable above with your actual values
4. Set the environment scope (Production, Preview, Development as needed)

## Local Development

For local development, copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

## Migration Notes

- All API endpoints remain the same (`/api/*`)
- File uploads still work through the same endpoints
- Database connections and external API integrations are unchanged
- Subdomain routing can be configured through Vercel's custom domains

## Deployment Commands

```bash
# Build for Vercel (automatically runs on deployment)
npm run vercel-build

# Local testing
npm run dev
```
