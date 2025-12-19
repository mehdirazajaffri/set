"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DollarSign, Users, HandHeart, Clock, ArrowRight, Calendar, PieChart } from "lucide-react";
import Link from "next/link";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface DashboardData {
  totalDonors: number;
  totalDonations: number;
  totalFundsRaised: number;
  pendingDonationsCount: number;
  rangeSum: number;
  recentDonations: Array<{
    id: string;
    date: string;
    amount: number;
    donor: {
      id: string;
      name: string;
    };
    transactionType: {
      name: string;
    };
  }>;
  onAccountData: Array<{
    name: string;
    value: number;
  }>;
}

// Color palette for the pie chart
const COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#84cc16", // lime
  "#f97316", // orange
  "#6366f1", // indigo
];

export default function DashboardClient({ initialData }: { initialData: DashboardData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fromDate, setFromDate] = useState(
    searchParams.get("fromDate") || ""
  );
  const [toDate, setToDate] = useState(
    searchParams.get("toDate") || ""
  );
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);

  // Update data when initialData changes (from server-side props)
  useEffect(() => {
    if (!fromDate && !toDate) {
      setData(initialData);
    }
  }, [initialData, fromDate, toDate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!fromDate && !toDate) {
        return;
      }

      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (fromDate) params.set("fromDate", fromDate);
        if (toDate) params.set("toDate", toDate);

        const response = await fetch(`/api/admin/dashboard?${params.toString()}`);
        if (response.ok) {
          const newData = await response.json();
          setData(newData);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [fromDate, toDate]);

  const handleDateChange = (type: "from" | "to", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (type === "from") {
      setFromDate(value);
      if (value) {
        params.set("fromDate", value);
      } else {
        params.delete("fromDate");
      }
    } else {
      setToDate(value);
      if (value) {
        params.set("toDate", value);
      } else {
        params.delete("toDate");
      }
    }

    router.push(`/admin/dashboard?${params.toString()}`);
  };

  const clearDates = () => {
    setFromDate("");
    setToDate("");
    router.push("/admin/dashboard");
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">
          Dashboard
        </div>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Admin Dashboard
        </h1>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Donors
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {data.totalDonors}
              </div>
            </div>
            <Users className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Donations
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {data.totalDonations}
              </div>
            </div>
            <HandHeart className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Total Funds Raised
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                {Number(data.totalFundsRaised).toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <DollarSign className="h-8 w-8 text-slate-400" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Pending Donations
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                {data.pendingDonationsCount}
              </div>
            </div>
            <Clock className="h-8 w-8 text-slate-400" />
          </div>
          {data.pendingDonationsCount > 0 && (
            <Link
              href="/admin/pending-donations"
              className="mt-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Review now <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Donations */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent Donations
            </h2>
            <Link
              href="/admin/donations-management"
              className="text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentDonations.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                No donations yet
              </div>
            ) : (
              data.recentDonations.map((donation) => (
                <div
                  key={donation.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {donation.donor.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(donation.date).toLocaleDateString()} •{" "}
                      {donation.transactionType.name}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {Number(donation.amount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Donations by Account Pie Chart */}
        {data.onAccountData && data.onAccountData.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex items-center gap-2">
              <PieChart className="h-5 w-5 text-slate-400" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Donations by Account
              </h2>
            </div>
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={250}>
                <RechartsPieChart>
                  <Pie
                    data={data.onAccountData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {data.onAccountData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Date Range Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-slate-400" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Date Range Filter
          </h2>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleDateChange("from", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => handleDateChange("to", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          {(fromDate || toDate) && (
            <button
              onClick={clearDates}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Clear
            </button>
          )}
        </div>
        {(fromDate || toDate) && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Sum for selected range:
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
              {loading ? (
                <span className="text-slate-400">Loading...</span>
              ) : (
                Number(data.rangeSum).toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

