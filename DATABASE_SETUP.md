# Database Setup Guide

## Quick Fix: The Error Explained

Your `DATABASE_URL` is currently pointing to `db.prisma.io:5432`, which is not accessible. You need to set up a working PostgreSQL database.

## Option 1: Local PostgreSQL (Recommended for Development)

### Install PostgreSQL

**macOS (using Homebrew):**
```bash
brew install postgresql@16
brew services start postgresql@16
```

**Or download from:** https://www.postgresql.org/download/

### Create Database

```bash
# Create a new database
createdb donations

# Or using psql
psql postgres
CREATE DATABASE donations;
\q
```

### Update .env File

```bash
DATABASE_URL="postgresql://$(whoami)@localhost:5432/donations?schema=public"
```

Or if you have a password:
```bash
DATABASE_URL="postgresql://username:password@localhost:5432/donations?schema=public"
```

### Initialize Database

```bash
# Push schema to database
npm run db:push

# Seed initial data
npm run db:seed
```

## Option 2: Cloud Database (Free Options)

### Supabase (Recommended - Free Tier)

1. Go to https://supabase.com
2. Sign up and create a new project
3. Go to **Settings** → **Database**
4. Copy the **Connection string** (URI format)
5. Update your `.env`:
   ```
   DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?schema=public"
   ```

### Neon (Free Tier)

1. Go to https://neon.tech
2. Sign up and create a new project
3. Copy the connection string
4. Update your `.env` with the connection string

### Railway

1. Go to https://railway.app
2. Create a new PostgreSQL database
3. Copy the connection string
4. Update your `.env`

## After Setting Up Database

1. **Push the schema:**
   ```bash
   npm run db:push
   ```

2. **Seed initial data:**
   ```bash
   npm run db:seed
   ```

3. **Restart your dev server:**
   ```bash
   npm run dev
   ```

## Verify Connection

Test your connection:
```bash
npx prisma db pull
```

If successful, you'll see the schema being introspected.

## Troubleshooting

### "Can't reach database server"
- Check if PostgreSQL is running: `brew services list` (macOS) or `sudo systemctl status postgresql` (Linux)
- Verify DATABASE_URL format is correct
- Check firewall settings if using cloud database

### "Authentication failed"
- Verify username and password in DATABASE_URL
- For local: try without password if using peer authentication
- For cloud: check credentials in provider dashboard

### "Database does not exist"
- Create the database first: `createdb donations` or use provider's dashboard

