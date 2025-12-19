'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import DonationForm from '@/components/public/DonationForm'

interface Campaign {
  id: string
  title: string
  description: string
  slug: string
  targetGoal: number | null
  amountRaised: number
  progressPercentage: number | null
}

export default function CampaignDetailClient({ campaign }: { campaign: Campaign }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
            {campaign.title}
          </h1>

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 mb-6">
            <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">
              {campaign.description}
            </p>
          </div>

          {campaign.targetGoal && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 mb-6">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-slate-500 dark:text-slate-400">Progress</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {campaign.progressPercentage?.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-4 mb-2">
                <div
                  className="bg-slate-900 dark:bg-slate-600 h-4 rounded-full transition-all"
                  style={{ width: `${Math.min(campaign.progressPercentage || 0, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>{Number(campaign.amountRaised).toLocaleString()} raised</span>
                <span>Goal: {Number(campaign.targetGoal).toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-4">
              Make a Donation
            </h2>
            <DonationForm campaignId={campaign.id} />
          </div>
        </div>
      </div>
    </div>
  )
}

