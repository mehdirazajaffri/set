import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, NotFoundError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const pendingDonation = await prisma.pendingDonation.findUnique({
      where: { id },
    });

    if (!pendingDonation) {
      throw new NotFoundError("Pending donation not found");
    }

    if (pendingDonation.status !== "PENDING") {
      throw new ForbiddenError("This donation has already been processed");
    }

    await prisma.pendingDonation.update({
      where: { id },
      data: { status: "REJECTED" },
    });

    return Response.json({ message: "Donation rejected successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
