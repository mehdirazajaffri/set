# Fix Vercel Deployment Error

## The Problem

You're getting: `Application error: a server-side exception has occurred`

This is usually caused by:

1. **Missing Prisma Client generation** during build
2. **Missing environment variables** in Vercel
3. **Database connection issues** in production

## Fix 1: Updated vercel.json ✅

I've updated `vercel.json` to include Prisma generation in the build command. The build command now runs:
```
prisma generate && next build
```

## Fix 2: Check Environment Variables in Vercel

Go to your Vercel project dashboard and verify these environment variables are set:

### Required Variables:

1. **DATABASE_URL**
   ```
   postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?schema=public
   ```
   Or if using connection pooling:
   ```
   postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&schema=public
   ```

2. **NEXTAUTH_URL**
   ```
   https://saran-opal.vercel.app
   ```
   (Use your actual Vercel domain)

3. **NEXTAUTH_SECRET**
   ```
   [your-secret-key-min-32-characters]
   ```
   Generate one with: `openssl rand -base64 32`

### How to Add Environment Variables:

1. Go to https://vercel.com/dashboard
2. Select your project (`saran-opal`)
3. Go to **Settings** → **Environment Variables**
4. Add each variable for **Production**, **Preview**, and **Development**
5. **Redeploy** after adding variables

## Fix 3: Ensure Database is Accessible

Make sure your Supabase database allows connections from Vercel:

1. Go to Supabase Dashboard → Settings → Database
2. Enable **"Allow connections from anywhere"** or add Vercel IPs
3. **Recommended**: Use Connection Pooling (port 6543) for better reliability

## Fix 4: Push Database Schema

After setting environment variables, push your schema:

```bash
# Set production DATABASE_URL
export DATABASE_URL="your-production-database-url"

# Push schema
npx prisma db push

# Seed initial data
npm run db:seed
```

## Fix 5: Redeploy

After making changes:

1. **Commit and push** the updated `vercel.json`:
   ```bash
   git add vercel.json
   git commit -m "Fix build command to include Prisma generation"
   git push
   ```

2. Vercel will automatically redeploy, or you can trigger a redeploy from the dashboard

## Common Issues

### "Prisma Client not generated"
- ✅ Fixed by updating `vercel.json` build command
- The `postinstall` script should also run, but the build command ensures it

### "DATABASE_URL is not set"
- Add `DATABASE_URL` in Vercel environment variables
- Make sure it's set for **Production** environment
- Redeploy after adding

### "Can't reach database server"
- Check Supabase network settings
- Use connection pooling URL (port 6543)
- Verify database is running

### "NEXTAUTH_SECRET is required"
- Add `NEXTAUTH_SECRET` in Vercel environment variables
- Must be at least 32 characters
- Generate with: `openssl rand -base64 32`

## Verify Deployment

1. Check Vercel build logs for errors
2. Check Vercel function logs for runtime errors
3. Test the application at your Vercel URL
4. Check Supabase logs for connection issues

## Next Steps

1. ✅ `vercel.json` is now fixed
2. ⚠️ **Add environment variables** in Vercel dashboard
3. ⚠️ **Redeploy** your application
4. ⚠️ **Push database schema** to Supabase

After these steps, your application should work on Vercel!


