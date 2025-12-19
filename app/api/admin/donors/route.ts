import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, ValidationError, handleApiError } from "@/lib/errors";
import {
  createDonorSchema,
  donorFilterSchema,
  paginationSchema,
} from "@/lib/validators";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const body = await req.json();
    const validated = createDonorSchema.parse(body);

    // Check for duplicate email if provided
    if (validated.emailAddress) {
      const existing = await prisma.donor.findUnique({
        where: { emailAddress: validated.emailAddress },
      });

      if (existing) {
        throw new ValidationError("A donor with this email already exists");
      }
    }

    const donor = await prisma.donor.create({
      data: {
        name: validated.name,
        emailAddress: validated.emailAddress || null,
        phoneNumber: validated.phoneNumber || null,
        address: validated.address || null,
        country: validated.country,
        remarks: validated.remarks || null,
      },
    });

    return Response.json(donor, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { searchParams } = new URL(req.url);
    const filters = donorFilterSchema.parse(Object.fromEntries(searchParams));
    const pagination = paginationSchema.parse(Object.fromEntries(searchParams));

    const where: any = {};

    if (filters.country) {
      where.country = filters.country;
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { emailAddress: { contains: filters.search, mode: "insensitive" } },
        { phoneNumber: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Filter by donation amount range
    if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
      const donationsWhere: any = {};
      if (filters.minAmount !== undefined) {
        donationsWhere.amount = { gte: filters.minAmount };
      }
      if (filters.maxAmount !== undefined) {
        donationsWhere.amount = {
          ...donationsWhere.amount,
          lte: filters.maxAmount,
        };
      }
      where.donations = { some: donationsWhere };
    }

    // Filter by last donation date
    if (filters.lastDonationAfter || filters.lastDonationBefore) {
      const donationsWhere: any = {};
      if (filters.lastDonationAfter) {
        donationsWhere.date = { gte: new Date(filters.lastDonationAfter) };
      }
      if (filters.lastDonationBefore) {
        donationsWhere.date = {
          ...donationsWhere.date,
          lte: new Date(filters.lastDonationBefore),
        };
      }
      where.donations = {
        ...where.donations,
        some: donationsWhere,
      };
    }

    const [donors, total] = await Promise.all([
      prisma.donor.findMany({
        where,
        include: {
          donations: {
            orderBy: { date: "desc" },
            take: 1,
          },
          _count: {
            select: { donations: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      prisma.donor.count({ where }),
    ]);

    // Calculate total donation amount for each donor
    const donorsWithTotals = await Promise.all(
      donors.map(async (donor) => {
        const totalAmount = await prisma.donation.aggregate({
          where: { donorId: donor.id },
          _sum: { amount: true },
        });

        return {
          ...donor,
          totalDonated: totalAmount._sum.amount || 0,
        };
      })
    );

    return Response.json({
      donors: donorsWithTotals,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
