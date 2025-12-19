import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import CampaignDetailClient from "./CampaignDetailClient";

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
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
    notFound();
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

  const amountRaised = donations.reduce((sum, d) => sum + Number(d.amount), 0);

  const campaignWithProgress = {
    ...campaign,
    targetGoal: campaign.targetGoal ? Number(campaign.targetGoal) : null,
    amountRaised,
    progressPercentage: campaign.targetGoal
      ? (amountRaised / Number(campaign.targetGoal)) * 100
      : null,
  };

  return <CampaignDetailClient campaign={campaignWithProgress} />;
}
