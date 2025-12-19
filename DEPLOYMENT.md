# Deployment Guide for Vercel

This guide will help you deploy the Donor Management System to Vercel.

## Prerequisites

1. A Vercel account (sign up at [vercel.com](https://vercel.com))
2. **An external PostgreSQL database** (Supabase, Neon, Railway, Render, or any PostgreSQL provider)
   - **Note**: This guide uses an external database, NOT Vercel Postgres
3. Git repository (GitHub, GitLab, or Bitbucket)

## Step 1: Prepare Your Database

1. Set up a PostgreSQL database (external, not Vercel Postgres):
   - **Supabase**: Free tier available at supabase.com (recommended)
   - **Neon**: Free tier available at neon.tech
   - **Railway**: railway.app
   - **Render**: render.com
   - **Any PostgreSQL hosting service**

2. Get your database connection string (DATABASE_URL)
   - Format: `postgresql://user:password@host:port/database?schema=public`
   - Example: `postgresql://user:pass@db.example.com:5432/donations?schema=public`

## Step 2: Push Your Code to Git

```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit"

# Push to GitHub/GitLab/Bitbucket
git remote add origin <your-repo-url>
git push -u origin main
```

## Step 3: Deploy to Vercel

### Option A: Using Vercel Dashboard

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New Project"
3. Import your Git repository
4. Configure the project:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./` (default)
   - **Build Command**: `prisma generate && next build` (already in vercel.json)
   - **Install Command**: `npm install` (default)
   - **Output Directory**: `.next` (default)

### Option B: Using Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel

# Follow the prompts:
# - Set up and deploy? Yes
# - Which scope? (select your account)
# - Link to existing project? No
# - Project name? donations (or your preferred name)
# - Directory? ./
# - Override settings? No
```

## Step 4: Configure Environment Variables

In your Vercel project dashboard:

1. Go to **Settings** → **Environment Variables**
2. Add the following variables:

### Required Variables:

```
DATABASE_URL=postgresql://user:password@host:port/database?schema=public
NEXTAUTH_URL=https://your-project.vercel.app
NEXTAUTH_SECRET=your-secret-key-min-32-characters
```

### Optional Variables:

```
RESEND_API_KEY=re_xxxxxxxxxxxxx  (if using email features)
```

### Generate NEXTAUTH_SECRET:

```bash
openssl rand -base64 32
```

## Step 5: Run Database Migrations

After deployment, you need to run Prisma migrations:

### Option A: Using Vercel CLI

```bash
# Set environment variables locally
export DATABASE_URL="your-production-database-url"

# Run migrations
npx prisma migrate deploy
```

### Option B: Using Database Provider Dashboard

Most database providers offer a SQL editor or admin interface:

- **Supabase**: Go to SQL Editor in dashboard
- **Neon**: Use the SQL Editor
- **Railway**: Use the database console
- **Render**: Use the database dashboard

**Note**: You'll need to run migrations from your local machine or a script, as Vercel only hosts the Next.js application.

### Option C: Using a one-time script

Create a migration script and run it:

```bash
# Connect to your database and run
npx prisma db push
```

## Step 6: Seed Initial Data

After migrations, seed the database with initial data:

```bash
# Set DATABASE_URL to production
export DATABASE_URL="your-production-database-url"

# Run seed
npm run db:seed
```

This will create:

- Admin user: `admin@example.com` / `admin123`
- Transaction types: C, CC, C*, FC, D, D*, DD

**⚠️ Important**: Change the admin password after first login!

## Step 7: Verify Deployment

1. Visit your Vercel deployment URL
2. Go to `/login`
3. Login with: `admin@example.com` / `admin123`
4. Verify all features are working

## Troubleshooting

### Build Fails

- Check that `DATABASE_URL` is set correctly
- Ensure `NEXTAUTH_SECRET` is at least 32 characters
- Check build logs in Vercel dashboard

### Database Connection Issues

- Verify `DATABASE_URL` format is correct
- **Critical**: Ensure your database allows connections from Vercel's IP addresses
- Most cloud databases require you to:
  - Whitelist IPs (Vercel uses dynamic IPs, so allow all: `0.0.0.0/0`)
  - Or enable "Allow connections from anywhere"
- Check your database provider's firewall/network settings:
  - **Supabase**: Settings → Database → Connection Pooling → Allow all IPs
  - **Neon**: Settings → Network → Allow all IPs
  - **Railway**: Network → Public Networking
  - **Render**: Database → Network Access → Allow all IPs
- Test connection: Use `psql` or a database client to verify the connection string works

### Prisma Client Errors

- Ensure `postinstall` script runs: `prisma generate`
- Check that `vercel.json` includes the build command

### Environment Variables Not Working

- Make sure variables are set for the correct environment (Production, Preview, Development)
- Redeploy after adding new environment variables

## Post-Deployment Checklist

- [ ] Database migrations completed
- [ ] Initial data seeded
- [ ] Admin password changed
- [ ] All environment variables set
- [ ] Test login functionality
- [ ] Test donor management
- [ ] Test donation management
- [ ] Test CSV import
- [ ] Test public campaign pages

## Custom Domain (Optional)

1. Go to **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Update `NEXTAUTH_URL` to your custom domain

## Support

For issues:

- Check Vercel logs: Dashboard → Project → Deployments → View Function Logs
- Check Prisma logs: Add `log: ['query', 'error', 'warn']` to `lib/prisma.ts` temporarily
- Review Next.js build output in Vercel dashboard
