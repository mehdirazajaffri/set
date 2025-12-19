import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const params = await searchParams;
  const fromDate = params.fromDate as string | undefined;
  const toDate = params.toDate as string | undefined;

  // Build date filter for range sum
  const dateFilter: any = {};
  if (fromDate) {
    dateFilter.gte = new Date(fromDate);
  }
  if (toDate) {
    dateFilter.lte = new Date(toDate);
    // Include the entire day
    const endDate = new Date(toDate);
    endDate.setHours(23, 59, 59, 999);
    dateFilter.lte = endDate;
  }

  // Fetch dashboard data
  const [
    totalDonors,
    totalDonations,
    totalFundsRaised,
    pendingDonationsCount,
    rangeSum,
  ] = await Promise.all([
    prisma.donor.count(),
    prisma.donation.count(),
    prisma.donation.aggregate({
      _sum: { amount: true },
    }),
    prisma.pendingDonation.count({ where: { status: "PENDING" } }),
    fromDate || toDate
      ? prisma.donation.aggregate({
          _sum: { amount: true },
          where: {
            date: Object.keys(dateFilter).length > 0 ? dateFilter : undefined,
          },
        })
      : Promise.resolve({ _sum: { amount: null } }),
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

  // Serialize donations for client
  const serializedRecentDonations = recentDonations.map((donation) => ({
    ...donation,
    amount: Number(donation.amount),
    date: donation.date.toISOString(),
  }));

  // Get donations grouped by onAccount
  const donationsByAccount = await prisma.donation.groupBy({
    by: ["onAccount"],
    _sum: {
      amount: true,
    },
    orderBy: {
      _sum: {
        amount: "desc",
      },
    },
  });

  const onAccountData = donationsByAccount
    .filter((item) => item.onAccount !== null)
    .map((item) => ({
      name: item.onAccount || "Unknown",
      value: Number(item._sum.amount || 0),
    }));

  return (
    <DashboardClient
      initialData={{
        totalDonors,
        totalDonations,
        totalFundsRaised: Number(totalFundsRaised._sum.amount || 0),
        pendingDonationsCount,
        rangeSum: Number(rangeSum._sum.amount || 0),
        recentDonations: serializedRecentDonations,
        onAccountData,
      }}
    />
  );
}
