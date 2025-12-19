import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  handleApiError,
} from "@/lib/errors";
import { updateDonationSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";
import { getFinancialYear } from "@/lib/date-utils";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const donation = await prisma.donation.findUnique({
      where: { id },
      include: {
        donor: true,
        transactionType: true,
      },
    });

    if (!donation) {
      throw new NotFoundError("Donation not found");
    }

    return Response.json(donation);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const body = await req.json();
    const validated = updateDonationSchema.parse(body);

    const existing = await prisma.donation.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundError("Donation not found");
    }

    // Verify donor if being updated
    if (validated.donorId) {
      const donor = await prisma.donor.findUnique({
        where: { id: validated.donorId },
      });
      if (!donor) {
        throw new ValidationError("Invalid donor ID");
      }
    }

    // Verify transaction type if being updated
    if (validated.transactionTypeId) {
      const transactionType = await prisma.transactionType.findUnique({
        where: { id: validated.transactionTypeId },
      });
      if (!transactionType) {
        throw new ValidationError("Invalid transaction type ID");
      }
    }

    // Calculate FY if date is being updated
    let fy = existing.fy;
    if (validated.date) {
      const date = new Date(validated.date);
      fy = getFinancialYear(date);
    }

    const donation = await prisma.donation.update({
      where: { id },
      data: {
        ...(validated.date && { date: new Date(validated.date) }),
        ...(validated.amount && { amount: validated.amount }),
        ...(validated.receiptNo !== undefined && {
          receiptNo: validated.receiptNo,
        }),
        ...(validated.receiptSent !== undefined && {
          receiptSent: validated.receiptSent,
        }),
        ...(validated.onAccount && { onAccount: validated.onAccount }),
        ...(validated.transactionTypeId && {
          transactionTypeId: validated.transactionTypeId,
        }),
        ...(validated.donorId && { donorId: validated.donorId }),
        ...(fy && { fy }),
      },
      include: {
        donor: true,
        transactionType: true,
      },
    });

    return Response.json(donation);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const body = await req.json();
    const { receiptSent } = body;

    if (typeof receiptSent !== "boolean") {
      throw new ValidationError("receiptSent must be a boolean");
    }

    const donation = await prisma.donation.update({
      where: { id },
      data: { receiptSent },
    });

    return Response.json(donation);
  } catch (error) {
    return handleApiError(error);
  }
}
