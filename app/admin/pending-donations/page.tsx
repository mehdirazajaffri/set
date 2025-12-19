import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import PendingDonationsClient from "./PendingDonationsClient";
import { prisma } from "@/lib/prisma";

export default async function PendingDonationsPage() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const pendingDonations = await prisma.pendingDonation.findMany({
    where: { status: "PENDING" },
    include: {
      campaign: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Serialize Decimal and Date for client component
  const serializedPendingDonations = pendingDonations.map((donation) => ({
    ...donation,
    amount: Number(donation.amount),
    createdAt: donation.createdAt.toISOString(),
  }));

  return (
    <PendingDonationsClient pendingDonations={serializedPendingDonations} />
  );
}
