import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, ValidationError, handleApiError } from "@/lib/errors";
import {
  createDonationSchema,
  donationFilterSchema,
  paginationSchema,
} from "@/lib/validators";
import { prisma } from "@/lib/prisma";
import { getFinancialYear, generateReceiptNo } from "@/lib/date-utils";
import { Prisma } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const body = await req.json();
    const validated = createDonationSchema.parse(body);

    // Verify donor exists
    const donor = await prisma.donor.findUnique({
      where: { id: validated.donorId },
    });

    if (!donor) {
      throw new ValidationError("Invalid donor ID");
    }

    // Verify transaction type exists
    const transactionType = await prisma.transactionType.findUnique({
      where: { id: validated.transactionTypeId },
    });

    if (!transactionType) {
      throw new ValidationError("Invalid transaction type ID");
    }

    // Calculate financial year
    const date = new Date(validated.date);
    const fy = validated.fy || getFinancialYear(date);

    // Generate receipt number if not provided
    let receiptNo = validated.receiptNo;
    if (!receiptNo) {
      // Get the count of donations in this FY to generate sequence
      const fyDonations = await prisma.donation.count({
        where: { fy },
      });
      receiptNo = generateReceiptNo(fy, fyDonations + 1);
    }

    const donation = await prisma.donation.create({
      data: {
        date,
        amount: validated.amount,
        receiptNo,
        receiptSent: validated.receiptSent || false,
        onAccount: validated.onAccount,
        transactionTypeId: validated.transactionTypeId,
        donorId: validated.donorId,
        fy,
      },
      include: {
        donor: {
          select: {
            id: true,
            name: true,
            emailAddress: true,
          },
        },
        transactionType: true,
      },
    });

    return Response.json(donation, { status: 201 });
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
    const filters = donationFilterSchema.parse(
      Object.fromEntries(searchParams)
    );
    const pagination = paginationSchema.parse(Object.fromEntries(searchParams));

    const where: Prisma.DonationWhereInput = {};

    if (filters.donorId) {
      where.donorId = filters.donorId;
    }

    if (filters.transactionTypeId) {
      where.transactionTypeId = filters.transactionTypeId;
    }

    if (filters.receiptSent !== undefined) {
      where.receiptSent = filters.receiptSent;
    }

    if (filters.onAccount) {
      where.onAccount = filters.onAccount;
    }

    if (filters.startDate || filters.endDate) {
      where.date = {};
      if (filters.startDate) {
        where.date.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.date.lte = new Date(filters.endDate);
      }
    }

    if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
      where.amount = {};
      if (filters.minAmount !== undefined) {
        where.amount.gte = filters.minAmount;
      }
      if (filters.maxAmount !== undefined) {
        where.amount.lte = filters.maxAmount;
      }
    }

    if (filters.search) {
      where.OR = [
        { donor: { name: { contains: filters.search, mode: "insensitive" } } },
        {
          donor: {
            emailAddress: { contains: filters.search, mode: "insensitive" },
          },
        },
        { receiptNo: { contains: filters.search, mode: "insensitive" } },
        { onAccount: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const [donations, total] = await Promise.all([
      prisma.donation.findMany({
        where,
        include: {
          donor: {
            select: {
              id: true,
              name: true,
              emailAddress: true,
            },
          },
          transactionType: true,
        },
        orderBy: { date: "desc" },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      prisma.donation.count({ where }),
    ]);

    return Response.json({
      donations,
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
