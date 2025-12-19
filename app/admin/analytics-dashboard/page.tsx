import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function AnalyticsDashboard() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  // Get analytics data
  const [
    totalDonors,
    totalDonations,
    totalFundsRaised,
    activeCampaigns,
    pendingDonationsCount,
    repeatDonors,
  ] = await Promise.all([
    prisma.donor.count(),
    prisma.donation.count(),
    prisma.donation.aggregate({
      _sum: { amount: true },
    }),
    prisma.campaign.count({ where: { isActive: true } }),
    prisma.pendingDonation.count({ where: { status: "PENDING" } }),
    prisma.donor.findMany({
      include: {
        _count: {
          select: { donations: true },
        },
      },
    }),
  ]);

  const repeatDonorsCount = repeatDonors.filter(
    (d) => d._count.donations > 1
  ).length;
  const donorRetention =
    totalDonors > 0 ? (repeatDonorsCount / totalDonors) * 100 : 0;

  // Get top countries
  const donationsByCountry = await prisma.donation.groupBy({
    by: ["donorId"],
    _sum: { amount: true },
  });

  const countryData = new Map<string, { total: number; count: number }>();
  for (const donation of donationsByCountry) {
    const donor = await prisma.donor.findUnique({
      where: { id: donation.donorId },
      select: { country: true },
    });
    if (donor) {
      const existing = countryData.get(donor.country) || { total: 0, count: 0 };
      countryData.set(donor.country, {
        total: existing.total + Number(donation._sum.amount || 0),
        count: existing.count + 1,
      });
    }
  }

  const topCountries = Array.from(countryData.entries())
    .map(([country, data]) => ({ country, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
          Analytics
        </div>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Analytics Dashboard
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Total Funds Raised
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {Number(totalFundsRaised._sum.amount || 0).toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Total Donors
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {totalDonors}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Total Donations
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {totalDonations}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Active Campaigns
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {activeCampaigns}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
            Donor Retention
          </h2>
          <div className="mb-2 text-4xl font-bold text-slate-900 dark:text-white">
            {donorRetention.toFixed(1)}%
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {repeatDonorsCount} repeat donors out of {totalDonors} total
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
            Top Countries
          </h2>
          <div className="space-y-2">
            {topCountries.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                No data available
              </div>
            ) : (
              topCountries.map((item, index) => (
                <div
                  key={item.country}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      {index + 1}.
                    </span>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {item.country}
                    </span>
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    {Number(item.total).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
