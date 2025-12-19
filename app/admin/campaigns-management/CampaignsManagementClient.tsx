'use client'

import { useState } from 'react'
import { Plus, ExternalLink, Edit } from 'lucide-react'
import Link from 'next/link'

interface Campaign {
  id: string
  title: string
  description: string
  slug: string
  targetGoal: number | null
  isActive: boolean
  amountRaised: number
  progressPercentage: number | null
  _count: {
    donors: number
    pendingDonations: number
  }
}

export default function CampaignsManagementClient({
  campaigns,
}: {
  campaigns: Campaign[]
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Campaigns</div>
          <h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">Campaigns Management</h1>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors">
          <Plus className="h-5 w-5" />
          <span>Create Campaign</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((campaign) => (
          <div
            key={campaign.id}
            className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{campaign.title}</h3>
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  campaign.isActive
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {campaign.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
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
                    className="bg-slate-900 dark:bg-slate-600 h-2 rounded-full"
                    style={{ width: `${Math.min(campaign.progressPercentage || 0, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>{Number(campaign.amountRaised).toLocaleString()}</span>
                  <span>{Number(campaign.targetGoal).toLocaleString()}</span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {campaign._count.donors} donors
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/campaign/${campaign.slug}`}
                  target="_blank"
                  className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
                <button className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200">
                  <Edit className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {campaigns.length === 0 && (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
          No campaigns found. Create your first campaign to get started.
        </div>
      )}
    </div>
  )
}

