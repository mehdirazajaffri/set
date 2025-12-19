import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DonationsManagementClient from "./DonationsManagementClient";
import { prisma } from "@/lib/prisma";

export default async function DonationsManagementPage({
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

  // Build where clause for filters
  const where: any = {};
  if (params.donorId) {
    where.donorId = params.donorId as string;
  }
  if (params.transactionTypeId) {
    where.transactionTypeId = params.transactionTypeId as string;
  }
  if (params.receiptSent !== undefined) {
    where.receiptSent = params.receiptSent === "true";
  }
  if (params.onAccount) {
    where.onAccount = params.onAccount as string;
  }
  if (params.startDate || params.endDate) {
    where.date = {};
    if (params.startDate) {
      where.date.gte = new Date(params.startDate as string);
    }
    if (params.endDate) {
      where.date.lte = new Date(params.endDate as string);
    }
  }
  if (params.minAmount || params.maxAmount) {
    if (params.minAmount) {
      where.amount = { gte: parseFloat(params.minAmount as string) };
    }
    if (params.maxAmount) {
      where.amount = {
        ...where.amount,
        lte: parseFloat(params.maxAmount as string),
      };
    }
  }

  if (params.search) {
    where.OR = [
      {
        donor: {
          name: { contains: params.search as string, mode: "insensitive" },
        },
      },
      {
        donor: {
          emailAddress: {
            contains: params.search as string,
            mode: "insensitive",
          },
        },
      },
      { receiptNo: { contains: params.search as string, mode: "insensitive" } },
      { onAccount: { contains: params.search as string, mode: "insensitive" } },
    ];
  }

  const [donations, total, transactionTypes, donors, onAccountValues] = await Promise.all([
    prisma.donation.findMany({
      where,
      include: {
        donor: {
          select: {
            id: true,
            name: true,
            emailAddress: true,
          },
        },
        transactionType: true,
      },
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donation.count({ where }),
    prisma.transactionType.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.donor.findMany({
      select: {
        id: true,
        name: true,
        emailAddress: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.donation.findMany({
      select: {
        onAccount: true,
      },
      distinct: ["onAccount"],
      orderBy: {
        onAccount: "asc",
      },
    }),
  ]);

  // Convert Decimal to number for client component serialization
  const serializedDonations = donations.map((donation) => ({
    ...donation,
    amount: Number(donation.amount),
    date: donation.date.toISOString(),
  }));

  // Extract unique onAccount values
  const uniqueOnAccountValues = onAccountValues
    .map((d) => d.onAccount)
    .filter((value): value is string => value !== null && value !== undefined)
    .filter((value, index, self) => self.indexOf(value) === index)
    .sort();

  return (
    <DonationsManagementClient
      initialDonations={serializedDonations}
      initialPagination={{
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      }}
      transactionTypes={transactionTypes}
      donors={donors}
      onAccountOptions={uniqueOnAccountValues}
      initialFilters={{
        donorId: (params.donorId as string) || "",
        transactionTypeId: (params.transactionTypeId as string) || "",
        receiptSent: (params.receiptSent as string) || "",
        onAccount: (params.onAccount as string) || "",
        startDate: (params.startDate as string) || "",
        endDate: (params.endDate as string) || "",
        minAmount: (params.minAmount as string) || "",
        maxAmount: (params.maxAmount as string) || "",
        search: (params.search as string) || "",
      }}
    />
  );
}
