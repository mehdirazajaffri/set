import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  handleApiError,
} from "@/lib/errors";
import { updateDonorSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";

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
    const donor = await prisma.donor.findUnique({
      where: { id },
      include: {
        donations: {
          include: {
            transactionType: true,
          },
          orderBy: { date: "desc" },
        },
        campaigns: true,
        _count: {
          select: { donations: true },
        },
      },
    });

    if (!donor) {
      throw new NotFoundError("Donor not found");
    }

    // Calculate total donation amount
    const totalAmount = await prisma.donation.aggregate({
      where: { donorId: donor.id },
      _sum: { amount: true },
    });

    return Response.json({
      ...donor,
      totalDonated: totalAmount._sum.amount || 0,
    });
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
    const validated = updateDonorSchema.parse(body);

    // Check if donor exists
    const existing = await prisma.donor.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundError("Donor not found");
    }

    // Check for duplicate email if email is being updated
    if (
      validated.emailAddress &&
      validated.emailAddress !== existing.emailAddress
    ) {
      const emailExists = await prisma.donor.findUnique({
        where: { emailAddress: validated.emailAddress },
      });

      if (emailExists) {
        throw new ValidationError("A donor with this email already exists");
      }
    }

    const donor = await prisma.donor.update({
      where: { id },
      data: {
        ...(validated.name && { name: validated.name }),
        ...(validated.emailAddress !== undefined && {
          emailAddress: validated.emailAddress,
        }),
        ...(validated.phoneNumber !== undefined && {
          phoneNumber: validated.phoneNumber,
        }),
        ...(validated.address !== undefined && { address: validated.address }),
        ...(validated.country && { country: validated.country }),
        ...(validated.remarks !== undefined && { remarks: validated.remarks }),
      },
    });

    return Response.json(donor);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const donor = await prisma.donor.findUnique({
      where: { id },
    });

    if (!donor) {
      throw new NotFoundError("Donor not found");
    }

    await prisma.donor.delete({
      where: { id },
    });

    return Response.json({ message: "Donor deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
