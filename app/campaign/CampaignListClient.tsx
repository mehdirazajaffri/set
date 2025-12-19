'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

interface Campaign {
  id: string
  title: string
  description: string
  slug: string
  targetGoal: number | null
  amountRaised: number
  progressPercentage: number | null
}

export default function CampaignListClient({ campaigns }: { campaigns: Campaign[] }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
            Support Our Campaigns
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Make a difference today. Choose a campaign and contribute to causes that matter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <Link
              key={campaign.id}
              href={`/campaign/${campaign.slug}`}
              className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 hover:shadow-lg transition-shadow"
            >
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                {campaign.title}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-3">
                {campaign.description}
              </p>

              {campaign.targetGoal && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500 dark:text-slate-400">Progress</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {campaign.progressPercentage?.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-slate-900 dark:bg-slate-600 h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(campaign.progressPercentage || 0, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span>{Number(campaign.amountRaised).toLocaleString()}</span>
                    <span>{Number(campaign.targetGoal).toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-medium">
                <span>Donate Now</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>

        {campaigns.length === 0 && (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">
            No active campaigns at the moment. Check back soon!
          </div>
        )}
      </div>
    </div>
  )
}

