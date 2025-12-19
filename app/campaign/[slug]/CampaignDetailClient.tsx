"use client";

import { useState } from "react";
import { toast } from "sonner";
import DonationForm from "@/components/public/DonationForm";

interface Campaign {
  id: string;
  title: string;
  description: string;
  slug: string;
  targetGoal: number | null;
  amountRaised: number;
  progressPercentage: number | null;
}

export default function CampaignDetailClient({
  campaign,
}: {
  campaign: Campaign;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-6 text-4xl font-bold text-slate-900 md:text-5xl dark:text-white">
            {campaign.title}
          </h1>

          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <p className="whitespace-pre-line text-slate-600 dark:text-slate-400">
              {campaign.description}
            </p>
          </div>

          {campaign.targetGoal && (
            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  Progress
                </span>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {campaign.progressPercentage?.toFixed(1)}%
                </span>
              </div>
              <div className="mb-2 h-4 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-4 rounded-full bg-slate-900 transition-all dark:bg-slate-600"
                  style={{
                    width: `${Math.min(campaign.progressPercentage || 0, 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>
                  {Number(campaign.amountRaised).toLocaleString()} raised
                </span>
                <span>
                  Goal: {Number(campaign.targetGoal).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900 dark:text-white">
              Make a Donation
            </h2>
            <DonationForm campaignId={campaign.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
