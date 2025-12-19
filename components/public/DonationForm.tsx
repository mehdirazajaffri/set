'use client'

import { useState } from 'react'
import { toast } from 'sonner'

interface DonationFormProps {
  campaignId: string
}

export default function DonationForm({ campaignId }: DonationFormProps) {
  const [formData, setFormData] = useState({
    donorName: '',
    emailAddress: '',
    phoneNumber: '',
    country: '',
    amount: '',
    remarks: '',
  })
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const quickAmounts = [25, 50, 100, 250, 500]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/public/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          donorName: formData.donorName,
          emailAddress: formData.emailAddress,
          phoneNumber: formData.phoneNumber || null,
          country: formData.country,
          amount: parseFloat(formData.amount),
          remarks: formData.remarks || null,
        }),
      })

      if (res.ok) {
        setSubmitted(true)
        toast.success('Thank you! Your donation request has been submitted.')
        setFormData({
          donorName: '',
          emailAddress: '',
          phoneNumber: '',
          country: '',
          amount: '',
          remarks: '',
        })
      } else {
        const data = await res.json()
        toast.error(data.message || 'Failed to submit donation')
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-8">
        <div className="text-green-600 dark:text-green-400 text-5xl mb-4">✓</div>
        <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
          Thank You!
        </h3>
        <p className="text-slate-500 dark:text-slate-400">
          Your donation request has been submitted and is pending approval.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="donorName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Name *
        </label>
        <input
          id="donorName"
          type="text"
          required
          value={formData.donorName}
          onChange={(e) => setFormData({ ...formData, donorName: e.target.value })}
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="emailAddress" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Email *
        </label>
        <input
          id="emailAddress"
          type="email"
          required
          value={formData.emailAddress}
          onChange={(e) => setFormData({ ...formData, emailAddress: e.target.value })}
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Phone Number
        </label>
        <input
          id="phoneNumber"
          type="tel"
          value={formData.phoneNumber}
          onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="country" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Country *
        </label>
        <input
          id="country"
          type="text"
          required
          value={formData.country}
          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Amount *
        </label>
        <div className="flex flex-wrap gap-2 mb-2">
          {quickAmounts.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setFormData({ ...formData, amount: amount.toString() })}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                formData.amount === amount.toString()
                  ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-700'
                  : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              ${amount}
            </button>
          ))}
        </div>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
          placeholder="Or enter custom amount"
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="remarks" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Remarks
        </label>
        <textarea
          id="remarks"
          rows={3}
          value={formData.remarks}
          onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
          className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-3 bg-slate-900 dark:bg-slate-700 text-white rounded-lg font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Submitting...' : 'Submit Donation'}
      </button>
    </form>
  )
}

