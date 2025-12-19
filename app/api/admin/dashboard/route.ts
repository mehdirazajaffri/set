import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");

  // Build date filter
  const dateFilter: any = {};
  if (fromDate) {
    dateFilter.gte = new Date(fromDate);
  }
  if (toDate) {
    const endDate = new Date(toDate);
    endDate.setHours(23, 59, 59, 999);
    dateFilter.lte = endDate;
  }

  // Fetch dashboard data with date filter
  const [
    totalDonors,
    totalDonations,
    totalFundsRaised,
    pendingDonationsCount,
    rangeSum,
    recentDonations,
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
    prisma.donation.findMany({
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
    }),
  ]);

  // Serialize donations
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

  return NextResponse.json({
    totalDonors,
    totalDonations,
    totalFundsRaised: Number(totalFundsRaised._sum.amount || 0),
    pendingDonationsCount,
    rangeSum: Number(rangeSum._sum.amount || 0),
    recentDonations: serializedRecentDonations,
    onAccountData,
  });
}

