"use client";

import { useState } from "react";
import { toast } from "sonner";

interface DonationFormProps {
  campaignId: string;
}

export default function DonationForm({ campaignId }: DonationFormProps) {
  const [formData, setFormData] = useState({
    donorName: "",
    emailAddress: "",
    phoneNumber: "",
    country: "",
    amount: "",
    remarks: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const quickAmounts = [25, 50, 100, 250, 500];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/public/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          donorName: formData.donorName,
          emailAddress: formData.emailAddress,
          phoneNumber: formData.phoneNumber || null,
          country: formData.country,
          amount: parseFloat(formData.amount),
          remarks: formData.remarks || null,
        }),
      });

      if (res.ok) {
        setSubmitted(true);
        toast.success("Thank you! Your donation request has been submitted.");
        setFormData({
          donorName: "",
          emailAddress: "",
          phoneNumber: "",
          country: "",
          amount: "",
          remarks: "",
        });
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to submit donation");
      }
    } catch (error) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="py-8 text-center">
        <div className="mb-4 text-5xl text-green-600 dark:text-green-400">
          ✓
        </div>
        <h3 className="mb-2 text-xl font-semibold text-slate-900 dark:text-white">
          Thank You!
        </h3>
        <p className="text-slate-500 dark:text-slate-400">
          Your donation request has been submitted and is pending approval.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="donorName"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Name *
        </label>
        <input
          id="donorName"
          type="text"
          required
          value={formData.donorName}
          onChange={(e) =>
            setFormData({ ...formData, donorName: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label
          htmlFor="emailAddress"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Email *
        </label>
        <input
          id="emailAddress"
          type="email"
          required
          value={formData.emailAddress}
          onChange={(e) =>
            setFormData({ ...formData, emailAddress: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label
          htmlFor="phoneNumber"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Phone Number
        </label>
        <input
          id="phoneNumber"
          type="tel"
          value={formData.phoneNumber}
          onChange={(e) =>
            setFormData({ ...formData, phoneNumber: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label
          htmlFor="country"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Country *
        </label>
        <input
          id="country"
          type="text"
          required
          value={formData.country}
          onChange={(e) =>
            setFormData({ ...formData, country: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Amount *
        </label>
        <div className="mb-2 flex flex-wrap gap-2">
          {quickAmounts.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() =>
                setFormData({ ...formData, amount: amount.toString() })
              }
              className={`rounded-lg border px-4 py-2 transition-colors ${
                formData.amount === amount.toString()
                  ? "border-slate-900 bg-slate-900 text-white dark:border-slate-700 dark:bg-slate-700"
                  : "border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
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
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label
          htmlFor="remarks"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Remarks
        </label>
        <textarea
          id="remarks"
          rows={3}
          value={formData.remarks}
          onChange={(e) =>
            setFormData({ ...formData, remarks: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
      >
        {loading ? "Submitting..." : "Submit Donation"}
      </button>
    </form>
  );
}
