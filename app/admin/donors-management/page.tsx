import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DonorsManagementClient from "./DonorsManagementClient";
import { prisma } from "@/lib/prisma";

export default async function DonorsManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const params = await searchParams;
  const page = parseInt((params.page as string) || "1", 10);
  const limit = parseInt((params.limit as string) || "20", 10);

  // Get countries list
  const countries = await prisma.donor.findMany({
    select: { country: true },
    distinct: ["country"],
    orderBy: { country: "asc" },
  });
  const countryList = countries.map((c) => c.country).filter(Boolean);

  // Build where clause for filters
  const where: any = {};
  if (params.search) {
    where.OR = [
      { name: { contains: params.search as string, mode: "insensitive" } },
      {
        emailAddress: {
          contains: params.search as string,
          mode: "insensitive",
        },
      },
      {
        phoneNumber: { contains: params.search as string, mode: "insensitive" },
      },
    ];
  }
  if (params.country && params.country !== "all") {
    where.country = params.country as string;
  }
  if (params.minAmount || params.maxAmount) {
    const donationsWhere: any = {};
    if (params.minAmount) {
      donationsWhere.amount = { gte: parseFloat(params.minAmount as string) };
    }
    if (params.maxAmount) {
      donationsWhere.amount = {
        ...donationsWhere.amount,
        lte: parseFloat(params.maxAmount as string),
      };
    }
    where.donations = { some: donationsWhere };
  }
  if (params.lastDonationAfter || params.lastDonationBefore) {
    const donationsWhere: any = {};
    if (params.lastDonationAfter) {
      donationsWhere.date = {
        gte: new Date(params.lastDonationAfter as string),
      };
    }
    if (params.lastDonationBefore) {
      donationsWhere.date = {
        ...donationsWhere.date,
        lte: new Date(params.lastDonationBefore as string),
      };
    }
    where.donations = {
      ...where.donations,
      some: donationsWhere,
    };
  }

  // Fetch donors with pagination
  const [donors, total] = await Promise.all([
    prisma.donor.findMany({
      where,
      include: {
        _count: {
          select: { donations: true },
        },
        donations: {
          select: {
            amount: true,
            date: true,
          },
          orderBy: { date: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donor.count({ where }),
  ]);

  // Calculate total donated for each donor using a single aggregation query
  const donorIds = donors.map((d) => d.id);
  const donationsAggregate =
    donorIds.length > 0
      ? await prisma.donation.groupBy({
          by: ["donorId"],
          where: {
            donorId: { in: donorIds },
          },
          _sum: {
            amount: true,
          },
        })
      : [];

  const totalsMap = new Map(
    donationsAggregate.map((agg) => [agg.donorId, Number(agg._sum.amount || 0)])
  );

  // Map donors with totals and last donation date
  const donorsWithTotals = donors.map((donor) => ({
    ...donor,
    totalDonated: totalsMap.get(donor.id) || 0,
    lastDonationDate: donor.donations[0]?.date
      ? donor.donations[0].date.toISOString()
      : null,
    donations: undefined, // Remove donations array from response
  }));

  const donorsData = {
    donors: donorsWithTotals,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };

  return (
    <DonorsManagementClient
      initialDonors={donorsData.donors}
      initialPagination={donorsData.pagination}
      countries={countryList}
      initialFilters={{
        search: (params.search as string) || "",
        country: (params.country as string) || "all",
        minAmount: (params.minAmount as string) || "",
        maxAmount: (params.maxAmount as string) || "",
        lastDonationAfter: (params.lastDonationAfter as string) || "",
        lastDonationBefore: (params.lastDonationBefore as string) || "",
      }}
    />
  );
}
