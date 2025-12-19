import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { DollarSign, Users, HandHeart, Clock, ArrowRight } from "lucide-react";

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  // Fetch dashboard data
  const [
    totalDonors,
    totalDonations,
    totalFundsRaised,
    activeCampaigns,
    pendingDonationsCount,
  ] = await Promise.all([
    prisma.donor.count(),
    prisma.donation.count(),
    prisma.donation.aggregate({
      _sum: { amount: true },
    }),
    prisma.campaign.count({ where: { isActive: true } }),
    prisma.pendingDonation.count({ where: { status: "PENDING" } }),
  ]);

  // Get recent donations
  const recentDonations = await prisma.donation.findMany({
    take: 5,
    orderBy: { date: "desc" },
    include: {
      donor: {
        select: {
          id: true,
          name: true,
        },
      },
      transactionType: {
        select: {
          name: true,
        },
      },
    },
  });

  // Get active campaigns with progress
  const campaigns = await prisma.campaign.findMany({
    where: { isActive: true },
    take: 3,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      targetGoal: true,
    },
  });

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

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
          Dashboard
        </div>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Admin Dashboard
        </h1>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Donors
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {totalDonors}
              </div>
            </div>
            <Users className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Donations
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {totalDonations}
              </div>
            </div>
            <HandHeart className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Funds Raised
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                {Number(totalFundsRaised._sum.amount || 0).toLocaleString(
                  "en-US",
                  {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  }
                )}
              </div>
            </div>
            <DollarSign className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Pending Donations
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {pendingDonationsCount}
              </div>
            </div>
            <Clock className="h-8 w-8 text-slate-400" />
          </div>
          {pendingDonationsCount > 0 && (
            <Link
              href="/admin/pending-donations"
              className="mt-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Review now <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Donations */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent Donations
            </h2>
            <Link
              href="/admin/donations-management"
              className="text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {recentDonations.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                No donations yet
              </div>
            ) : (
              recentDonations.map((donation) => (
                <div
                  key={donation.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {donation.donor.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(donation.date).toLocaleDateString()} •{" "}
                      {donation.transactionType.name}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {Number(donation.amount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Campaigns */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Active Campaigns
            </h2>
            <Link
              href="/admin/campaigns-management"
              className="text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {campaignsWithProgress.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                No active campaigns
              </div>
            ) : (
              campaignsWithProgress.map((campaign) => (
                <div key={campaign.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/campaign/${campaign.slug}`}
                      className="font-medium text-slate-900 hover:text-slate-700 dark:text-white dark:hover:text-slate-300"
                    >
                      {campaign.title}
                    </Link>
                    {campaign.progressPercentage !== null && (
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        {campaign.progressPercentage.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {campaign.targetGoal && (
                    <>
                      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-2 rounded-full bg-slate-900 transition-all dark:bg-slate-600"
                          style={{
                            width: `${Math.min(campaign.progressPercentage || 0, 100)}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {Number(campaign.amountRaised).toLocaleString()}
                        </span>
                        <span>
                          {Number(campaign.targetGoal).toLocaleString()}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
