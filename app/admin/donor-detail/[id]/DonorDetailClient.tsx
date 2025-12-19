'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface Donor {
  id: string
  name: string
  emailAddress: string | null
  phoneNumber: string | null
  address: string | null
  country: string
  remarks: string | null
  totalDonated: number
  donations: Array<{
    id: string
    date: string // ISO string from server
    amount: number
    receiptNo: string | null
    receiptSent: boolean
    onAccount: string
    transactionType: {
      name: string
    }
  }>
  campaigns: Array<{
    id: string
    title: string
    slug: string
  }>
}

export default function DonorDetailClient({ donor }: { donor: Donor }) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/donors-management"
        className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Donors</span>
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white mb-6">{donor.name}</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Email</div>
            <div className="text-slate-900 dark:text-white">{donor.emailAddress || '-'}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Phone</div>
            <div className="text-slate-900 dark:text-white">{donor.phoneNumber || '-'}</div>
          </div>
          <div className="md:col-span-2">
            <div className="text-sm text-slate-500 dark:text-slate-400">Address</div>
            <div className="text-slate-900 dark:text-white whitespace-pre-line">
              {donor.address || '-'}
            </div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Country</div>
            <div className="text-slate-900 dark:text-white">{donor.country}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Total Donated</div>
            <div className="text-2xl font-semibold text-slate-900 dark:text-white">
              {Number(donor.totalDonated).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
        </div>

        {donor.remarks && (
          <div className="mb-6">
            <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">Remarks</div>
            <div className="text-slate-900 dark:text-white">{donor.remarks}</div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          Donation History ({donor.donations.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Receipt No
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  On Account
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {donor.donations.map((donation) => (
                <tr key={donation.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                    {new Date(donation.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-white">
                    {Number(donation.amount).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {donation.receiptNo || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {donation.transactionType.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {donation.onAccount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {donor.campaigns.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">Campaigns</h2>
          <div className="space-y-2">
            {donor.campaigns.map((campaign) => (
              <Link
                key={campaign.id}
                href={`/campaign/${campaign.slug}`}
                className="block text-slate-900 dark:text-white hover:text-slate-700 dark:hover:text-slate-300"
              >
                {campaign.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

