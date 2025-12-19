import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { isActive: true },
      select: {
        id: true,
        title: true,
        description: true,
        slug: true,
        targetGoal: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate amount raised for each campaign
    const campaignsWithProgress = await Promise.all(
      campaigns.map(async (campaign) => {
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

        return {
          ...campaign,
          amountRaised,
          progressPercentage: campaign.targetGoal
            ? (amountRaised / Number(campaign.targetGoal)) * 100
            : null,
        };
      })
    );

    return Response.json({ campaigns: campaignsWithProgress });
  } catch (error) {
    console.error("Error fetching campaigns:", error);
    return Response.json(
      { error: "Failed to fetch campaigns" },
      { status: 500 }
    );
  }
}
