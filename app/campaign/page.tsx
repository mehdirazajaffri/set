import { prisma } from "@/lib/prisma";
import CampaignListClient from "./CampaignListClient";

export default async function CampaignListPage() {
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
        targetGoal: campaign.targetGoal ? Number(campaign.targetGoal) : null,
        amountRaised,
        progressPercentage: campaign.targetGoal
          ? (amountRaised / Number(campaign.targetGoal)) * 100
          : null,
      };
    })
  );

  return <CampaignListClient campaigns={campaignsWithProgress} />;
}
