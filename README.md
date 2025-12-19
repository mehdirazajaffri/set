# Donor Management System (DMS)

A comprehensive donor management system built with Next.js 14+, TypeScript, Prisma, PostgreSQL, and NextAuth.js.

## Features

- **Donor Management**: CRUD operations for donors with search and filtering
- **Donation Tracking**: Track donations with financial year logic, receipt generation, and status tracking
- **Campaign Management**: Create and manage fundraising campaigns with progress tracking
- **Public Campaign Pages**: Public-facing pages where anyone can view campaigns and submit donation requests
- **Pending Donations**: Admin approval workflow for public donation submissions
- **Analytics Dashboard**: View fundraising metrics, donor retention, and campaign progress
- **Mobile-Responsive Design**: Fully responsive UI built with Tailwind CSS and shadcn/ui components

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database ORM**: Prisma 6
- **Database**: PostgreSQL
- **Authentication**: NextAuth.js (Auth.js)
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (Radix UI)
- **Form Handling**: React Hook Form + Zod
- **Charts**: Recharts
- **Email**: Resend + React Email
- **PDF**: @react-pdf/renderer

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Environment variables configured

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd donations
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:
   Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/donations"
NEXTAUTH_SECRET="your-secret-key-here-min-32-chars"
NEXTAUTH_URL="http://localhost:3000"
RESEND_API_KEY="your-resend-api-key" # Optional, for email functionality
```

4. Generate Prisma Client:

```bash
npm run db:generate
```

5. Push database schema:

```bash
npm run db:push
```

6. Seed the database:

```bash
npm run db:seed
```

This will create:

- A default admin user (email: `admin@example.com`, password: `admin123`)
- Transaction types (Cash, Bank Transfer, Credit Card, Cheque, Online, Other)

7. Start the development server:

```bash
npm run dev
```

8. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
app/
  admin/              # Admin dashboard pages
    dashboard/        # Analytics dashboard
    donors-management/
    donations-management/
    campaigns-management/
    pending-donations/
    analytics-dashboard/
  api/
    admin/           # Admin API routes
    public/          # Public API routes
  campaign/          # Public campaign pages
  login/             # Login page
components/
  public/            # Public-facing components
lib/                 # Utility functions and configurations
prisma/              # Database schema and migrations
```

## Default Login Credentials

- **Email**: admin@example.com
- **Password**: admin123

**⚠️ Important**: Change the default admin password after first login!

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma Client
- `npm run db:push` - Push schema changes to database
- `npm run db:migrate` - Create and run migrations
- `npm run db:seed` - Seed the database

## Features Overview

### Admin Dashboard

- View key metrics: total funds raised, donors, donations, active campaigns
- Donor retention statistics
- Top countries by donation volume

### Donor Management

- Create, read, update, and delete donors
- Search and filter by country, donation amount, last donation date
- View donor detail page with full donation history

### Donation Management

- Create donations with automatic financial year calculation
- Generate unique receipt numbers
- Track receipt sent status
- Filter by date range, donor, transaction type

### Campaign Management

- Create campaigns with target goals
- Auto-generate SEO-friendly slugs
- Link donors to campaigns
- Track campaign progress (amount raised vs target)
- Public URL for each campaign

### Public Campaign Pages

- View all active campaigns
- Individual campaign pages with donation form
- Submit donation requests (pending admin approval)
- No authentication required

### Pending Donations

- Review public donation submissions
- Approve: Creates donor and donation records automatically
- Reject: Marks donation as rejected
- Links donors to campaigns on approval

## Financial Year Logic

The system automatically calculates financial year (FY) based on dates:

- **FY Period**: April 1 to March 31
- **Format**: "YYYY-YY" (e.g., "2024-25" for April 1, 2024 to March 31, 2025)

## Receipt Number Format

Receipt numbers are auto-generated in the format: `RCP-YYYY-XXXX`

- `YYYY`: First year of the financial year
- `XXXX`: Sequential number (zero-padded)

## Database Schema

### Key Models

- **User**: Admin users for authentication
- **Donor**: Donor information
- **Donation**: Individual donations with financial year tracking
- **Campaign**: Fundraising campaigns
- **TransactionType**: Payment methods (Cash, Bank Transfer, etc.)
- **PendingDonation**: Public donation submissions awaiting approval

## Development Notes

- The project uses Next.js App Router with Server Components for data fetching
- Client components are used for interactive UI elements
- API routes handle all data mutations
- Form validation uses Zod schemas
- Error handling uses custom error classes

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed Vercel deployment instructions.

### Quick Deploy to Vercel

1. **Set up an external PostgreSQL database** (Supabase, Neon, Railway, or any PostgreSQL provider)
2. **Push your code to Git** (GitHub, GitLab, or Bitbucket)
3. **Import to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your repository
4. **Configure Environment Variables**:
   ```
   DATABASE_URL=postgresql://...
   NEXTAUTH_URL=https://your-project.vercel.app
   NEXTAUTH_SECRET=your-secret-key-min-32-chars
   ```
5. **Deploy** - Vercel will automatically build and deploy
6. **Run migrations**: `npx prisma migrate deploy` (or use `db:push`)
7. **Seed database**: `npm run db:seed`

For detailed instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## License

Private - All rights reserved
