# Supabase + Vercel Setup Guide

## 🚀 Quick Setup (5 minutes)

### Step 1: Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project" → "New Project"
3. Choose organization and name your project
4. Set a strong database password
5. Wait for project to be ready (~30 seconds)

### Step 2: Get Supabase Credentials
1. Go to Project Settings → API
2. Copy these values:
   - **Project URL** (something like `https://xyz.supabase.co`)
   - **Service Role Key** (starts with `eyJ...`, keep this secret!)

### Step 3: Set Environment Variables
Add these to your `.env` file:

```bash
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

### Step 4: Run Database Migration
1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the entire contents of `supabase-migration.sql`
3. Click "Run" to create all tables and security policies

### Step 5: Install Dependencies
```bash
npm install
```

### Step 6: Deploy to Vercel
1. Connect your GitHub repo to [vercel.com](https://vercel.com)
2. Add the same environment variables in Vercel dashboard
3. Deploy!

## ✅ What This Setup Includes

### **Database Tables**
- ✅ **workspaces** - Multi-tenant workspace isolation
- ✅ **jobs** - Process service jobs
- ✅ **clients** - Client management
- ✅ **servers** - Process server management
- ✅ **courts** - Court information
- ✅ **documents** - File metadata

### **Security Features**
- ✅ **Row Level Security (RLS)** - Automatic workspace isolation
- ✅ **Storage Policies** - Secure file access per workspace
- ✅ **Auto-scaling** - Handles 500k+ jobs easily

### **SaaS Features**
- ✅ **Auto Workspace Creation** - New users get instant workspace
- ✅ **Custom Domains** - Professional branding
- ✅ **File Storage** - Isolated per workspace
- ✅ **Usage Tracking** - Storage and job quotas

## 🔄 Migration from File Storage

Your current file-based data will be automatically migrated when you:
1. Complete the Supabase setup above
2. Restart your server
3. Access any page - data migrates automatically

## 🎯 Production Checklist

### **Supabase**
- [ ] Enable database backups (Project Settings → Database → Backups)
- [ ] Set up monitoring alerts
- [ ] Configure custom domain for Supabase (optional)

### **Vercel**
- [ ] Add custom domain to Vercel project
- [ ] Enable analytics
- [ ] Set up monitoring

### **Security**
- [ ] Rotate service role key regularly
- [ ] Monitor database logs
- [ ] Set up backup retention policy

## 🚨 Important Notes

### **Environment Variables**
- ⚠️ **Never commit** the service role key to git
- ⚠️ Use **different projects** for development/production
- ⚠️ Service role key has **full database access** - keep secure

### **Database Scaling**
- Free tier: 500MB database, 1GB storage
- Pro tier ($25/month): 8GB database, 100GB storage
- Scales automatically based on usage

### **File Storage**
- Files stored in Supabase Storage (S3-compatible)
- Automatic CDN for global performance
- Per-workspace isolation enforced

## 🆘 Troubleshooting

### **Database Connection Issues**
```bash
# Check environment variables
echo $SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY
```

### **RLS Issues**
- Make sure you ran the full migration SQL
- Check policies in Supabase Dashboard → Authentication → Policies

### **Storage Issues**
- Verify bucket exists: Supabase Dashboard → Storage
- Check storage policies are applied

### **Performance Issues**
- Check database logs in Supabase Dashboard
- Monitor query performance
- Add indexes if needed

## 📞 Support

- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)
- **Vercel Docs**: [vercel.com/docs](https://vercel.com/docs)
- **Discord**: Both platforms have active communities

Your legal document SaaS is now production-ready with enterprise-grade infrastructure! 🎉
