import { NextRequest } from "next/server";
import { ValidationError, handleApiError } from "@/lib/errors";
import { createPendingDonationSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = createPendingDonationSchema.parse(body);

    // Verify campaign exists and is active
    const campaign = await prisma.campaign.findUnique({
      where: { id: validated.campaignId, isActive: true },
    });

    if (!campaign) {
      throw new ValidationError("Campaign not found or inactive");
    }

    const pendingDonation = await prisma.pendingDonation.create({
      data: {
        campaignId: validated.campaignId,
        donorName: validated.donorName,
        emailAddress: validated.emailAddress,
        phoneNumber: validated.phoneNumber || null,
        country: validated.country,
        amount: validated.amount,
        remarks: validated.remarks || null,
        status: "PENDING",
      },
    });

    return Response.json(
      {
        message: "Donation request submitted successfully",
        id: pendingDonation.id,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
