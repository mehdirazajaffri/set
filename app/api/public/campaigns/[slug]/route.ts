import { NextRequest } from "next/server";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const campaign = await prisma.campaign.findUnique({
      where: { slug, isActive: true },
      select: {
        id: true,
        title: true,
        description: true,
        slug: true,
        targetGoal: true,
        createdAt: true,
      },
    });

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Calculate amount raised
    const donations = await prisma.donation.findMany({
      where: {
        donor: {
          campaigns: {
            some: { id: campaign.id },
          },
        },
      },
      select: { amount: true },
    });

    const amountRaised = donations.reduce(
      (sum, d) => sum + Number(d.amount),
      0
    );

    return Response.json({
      ...campaign,
      amountRaised,
      progressPercentage: campaign.targetGoal
        ? (amountRaised / Number(campaign.targetGoal)) * 100
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
