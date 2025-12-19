"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface Campaign {
  id: string;
  title: string;
  description: string;
  slug: string;
  targetGoal: number | null;
  amountRaised: number;
  progressPercentage: number | null;
}

export default function CampaignListClient({
  campaigns,
}: {
  campaigns: Campaign[];
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-12">
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-bold text-slate-900 md:text-5xl dark:text-white">
            Support Our Campaigns
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-600 dark:text-slate-400">
            Make a difference today. Choose a campaign and contribute to causes
            that matter.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <Link
              key={campaign.id}
              href={`/campaign/${campaign.slug}`}
              className="rounded-xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-lg dark:border-slate-700 dark:bg-slate-800"
            >
              <h3 className="mb-2 text-xl font-semibold text-slate-900 dark:text-white">
                {campaign.title}
              </h3>
              <p className="mb-4 line-clamp-3 text-sm text-slate-500 dark:text-slate-400">
                {campaign.description}
              </p>

              {campaign.targetGoal && (
                <div className="mb-4">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Progress
                    </span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {campaign.progressPercentage?.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-2 rounded-full bg-slate-900 transition-all dark:bg-slate-600"
                      style={{
                        width: `${Math.min(campaign.progressPercentage || 0, 100)}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {Number(campaign.amountRaised).toLocaleString()}
                    </span>
                    <span>{Number(campaign.targetGoal).toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                <span>Donate Now</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>

        {campaigns.length === 0 && (
          <div className="py-12 text-center text-slate-500 dark:text-slate-400">
            No active campaigns at the moment. Check back soon!
          </div>
        )}
      </div>
    </div>
  );
}
