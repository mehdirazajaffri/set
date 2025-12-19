import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, NotFoundError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getFinancialYear, generateReceiptNo } from "@/lib/date-utils";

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
      include: { campaign: true },
    });

    if (!pendingDonation) {
      throw new NotFoundError("Pending donation not found");
    }

    if (pendingDonation.status !== "PENDING") {
      throw new ForbiddenError("This donation has already been processed");
    }

    // Find or create donor
    let donor = await prisma.donor.findUnique({
      where: { emailAddress: pendingDonation.emailAddress },
    });

    if (!donor) {
      donor = await prisma.donor.create({
        data: {
          name: pendingDonation.donorName,
          emailAddress: pendingDonation.emailAddress,
          phoneNumber: pendingDonation.phoneNumber || null,
          country: pendingDonation.country,
          remarks: pendingDonation.remarks || null,
        },
      });
    } else {
      // Update donor info if needed
      donor = await prisma.donor.update({
        where: { id: donor.id },
        data: {
          name: pendingDonation.donorName,
          phoneNumber: pendingDonation.phoneNumber || donor.phoneNumber,
          country: pendingDonation.country || donor.country,
        },
      });
    }

    // Get default transaction type (Online)
    let transactionType = await prisma.transactionType.findUnique({
      where: { name: "Online" },
    });

    if (!transactionType) {
      // Create Online transaction type if it doesn't exist
      transactionType = await prisma.transactionType.create({
        data: { name: "Online" },
      });
    }

    // Calculate financial year
    const date = new Date();
    const fy = getFinancialYear(date);

    // Generate receipt number
    const fyDonations = await prisma.donation.count({
      where: { fy },
    });
    const receiptNo = generateReceiptNo(fy, fyDonations + 1);

    // Create donation
    const donation = await prisma.donation.create({
      data: {
        date,
        amount: pendingDonation.amount,
        receiptNo,
        receiptSent: false,
        onAccount: "General Fund",
        transactionTypeId: transactionType.id,
        donorId: donor.id,
        fy,
      },
    });

    // Link donor to campaign if not already linked
    await prisma.campaign.update({
      where: { id: pendingDonation.campaignId },
      data: {
        donors: {
          connect: { id: donor.id },
        },
      },
    });

    // Update pending donation status
    await prisma.pendingDonation.update({
      where: { id },
      data: { status: "APPROVED" },
    });

    return Response.json({
      message: "Donation approved successfully",
      donation,
      donor,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
