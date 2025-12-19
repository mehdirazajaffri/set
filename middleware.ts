import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const pathname = req.nextUrl.pathname

    // Redirect authenticated users away from login
    if (pathname === '/login' && token) {
      return NextResponse.redirect(new URL('/admin/dashboard', req.url))
    }

    // Protect admin routes
    if (pathname.startsWith('/admin') && token?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/login', req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname

        // Allow access to login page
        if (pathname === '/login') {
          return true
        }

        // Allow access to public campaign pages
        if (pathname.startsWith('/campaign') || pathname.startsWith('/api/public')) {
          return true
        }

        // Require authentication for admin routes
        if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
          return !!token
        }

        // Allow root and other public routes
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/login',
  ],
}

