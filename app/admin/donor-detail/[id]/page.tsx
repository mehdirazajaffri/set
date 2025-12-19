import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DonorDetailClient from "./DonorDetailClient";

export default async function DonorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const { id } = await params;
  const donor = await prisma.donor.findUnique({
    where: { id },
    include: {
      donations: {
        include: {
          transactionType: true,
        },
        orderBy: { date: "desc" },
      },
      campaigns: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
    },
  });

  if (!donor) {
    notFound();
  }

  const totalAmount = await prisma.donation.aggregate({
    where: { donorId: donor.id },
    _sum: { amount: true },
  });

  // Serialize donations to convert Decimal to number
  const serializedDonor = {
    ...donor,
    totalDonated: Number(totalAmount._sum.amount || 0),
    donations: donor.donations.map((donation) => ({
      ...donation,
      amount: Number(donation.amount),
      date: donation.date.toISOString(),
    })),
  };

  return <DonorDetailClient donor={serializedDonor} />;
}
