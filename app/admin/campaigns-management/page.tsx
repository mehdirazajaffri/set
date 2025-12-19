import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import CampaignsManagementClient from "./CampaignsManagementClient";
import { prisma } from "@/lib/prisma";

export default async function CampaignsManagementPage() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const campaigns = await prisma.campaign.findMany({
    include: {
      _count: {
        select: { donors: true, pendingDonations: true },
      },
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

  return <CampaignsManagementClient campaigns={campaignsWithProgress} />;
}
