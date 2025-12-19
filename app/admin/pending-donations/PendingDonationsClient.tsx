"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";

interface PendingDonation {
  id: string;
  donorName: string;
  emailAddress: string;
  phoneNumber: string | null;
  country: string;
  amount: number;
  remarks: string | null;
  createdAt: string; // ISO string from server
  campaign: {
    id: string;
    title: string;
    slug: string;
  };
}

export default function PendingDonationsClient({
  pendingDonations: initialPendingDonations,
}: {
  pendingDonations: PendingDonation[];
}) {
  const [pendingDonations, setPendingDonations] = useState(
    initialPendingDonations
  );
  const [processing, setProcessing] = useState<string | null>(null);

  const handleApprove = async (id: string) => {
    if (!confirm("Approve this donation and create donor/donation records?"))
      return;

    setProcessing(id);
    try {
      const res = await fetch(`/api/admin/pending-donations/${id}/approve`, {
        method: "POST",
      });

      if (res.ok) {
        setPendingDonations(pendingDonations.filter((d) => d.id !== id));
        toast.success("Donation approved successfully");
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to approve donation");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!confirm("Reject this donation request?")) return;

    setProcessing(id);
    try {
      const res = await fetch(`/api/admin/pending-donations/${id}/reject`, {
        method: "POST",
      });

      if (res.ok) {
        setPendingDonations(pendingDonations.filter((d) => d.id !== id));
        toast.success("Donation rejected");
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to reject donation");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
          Pending Donations
        </div>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Review Pending Donations
        </h1>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Donor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Campaign
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Amount
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {pendingDonations.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No pending donations
                  </td>
                </tr>
              ) : (
                pendingDonations.map((donation) => (
                  <tr
                    key={donation.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    <td className="px-6 py-4 text-sm whitespace-nowrap text-slate-900 dark:text-white">
                      {new Date(donation.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {donation.donorName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {donation.emailAddress}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {donation.campaign.title}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium whitespace-nowrap text-slate-900 dark:text-white">
                      {Number(donation.amount).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-medium whitespace-nowrap">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleApprove(donation.id)}
                          disabled={processing === donation.id}
                          className="rounded-lg p-2 text-green-600 hover:bg-green-50 disabled:opacity-50 dark:text-green-400 dark:hover:bg-green-900/20"
                        >
                          <Check className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleReject(donation.id)}
                          disabled={processing === donation.id}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
