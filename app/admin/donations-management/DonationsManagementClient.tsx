"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  X,
  Upload,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface Donation {
  id: string;
  date: string;
  amount: number;
  receiptNo: string | null;
  receiptSent: boolean;
  onAccount: string;
  donor: {
    id: string;
    name: string;
    emailAddress: string | null;
  };
  transactionType: {
    id: string;
    name: string;
  };
}

interface TransactionType {
  id: string;
  name: string;
}

interface Donor {
  id: string;
  name: string;
  emailAddress: string | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function DonationsManagementClient({
  initialDonations,
  initialPagination,
  transactionTypes,
  donors,
  onAccountOptions,
  initialFilters,
}: {
  initialDonations: Donation[];
  initialPagination: Pagination;
  transactionTypes: TransactionType[];
  donors: Donor[];
  onAccountOptions: string[];
  initialFilters: {
    donorId: string;
    transactionTypeId: string;
    receiptSent: string;
    onAccount: string;
    startDate: string;
    endDate: string;
    minAmount: string;
    maxAmount: string;
    search: string;
  };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [donations, setDonations] = useState(initialDonations);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    total: number;
    created: number;
    skipped: number;
    errors: number;
    errorMessages: string[];
  } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    amount: "",
    donorId: "",
    transactionTypeId: "",
    onAccount: onAccountOptions.length > 0 ? onAccountOptions[0] : "",
    receiptSent: false,
  });
  const [donorSearch, setDonorSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [searchQuery, setSearchQuery] = useState(initialFilters.search || "");
  const [showFilters, setShowFilters] = useState(false);

  const updateURL = (
    newFilters: typeof filters,
    page: number = 1,
    limit: number = pagination.limit
  ) => {
    const params = new URLSearchParams();
    if (newFilters.donorId) params.set("donorId", newFilters.donorId);
    if (newFilters.transactionTypeId)
      params.set("transactionTypeId", newFilters.transactionTypeId);
    if (newFilters.receiptSent)
      params.set("receiptSent", newFilters.receiptSent);
    if (newFilters.onAccount) params.set("onAccount", newFilters.onAccount);
    if (newFilters.startDate) params.set("startDate", newFilters.startDate);
    if (newFilters.endDate) params.set("endDate", newFilters.endDate);
    if (newFilters.minAmount) params.set("minAmount", newFilters.minAmount);
    if (newFilters.maxAmount) params.set("maxAmount", newFilters.maxAmount);
    if (newFilters.search) params.set("search", newFilters.search);
    if (page > 1) params.set("page", page.toString());
    if (limit !== 20) params.set("limit", limit.toString());
    router.push(`/admin/donations-management?${params.toString()}`);
  };

  const fetchDonations = async (
    newFilters: typeof filters,
    page: number,
    limit: number = pagination.limit
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (newFilters.donorId) params.set("donorId", newFilters.donorId);
      if (newFilters.transactionTypeId)
        params.set("transactionTypeId", newFilters.transactionTypeId);
      if (newFilters.receiptSent)
        params.set("receiptSent", newFilters.receiptSent);
      if (newFilters.onAccount) params.set("onAccount", newFilters.onAccount);
      if (newFilters.startDate) params.set("startDate", newFilters.startDate);
      if (newFilters.endDate) params.set("endDate", newFilters.endDate);
      if (newFilters.minAmount) params.set("minAmount", newFilters.minAmount);
      if (newFilters.maxAmount) params.set("maxAmount", newFilters.maxAmount);
      if (newFilters.search) params.set("search", newFilters.search);
      params.set("page", page.toString());
      params.set("limit", limit.toString());

      const res = await fetch(`/api/admin/donations?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          donations: Array<{
            amount: number | string;
            date: string;
            [key: string]: unknown;
          }>;
          pagination: Pagination;
        };
        setDonations(
          data.donations.map((d) => ({
            ...d,
            amount: Number(d.amount),
            date: d.date,
          })) as Donation[]
        );
        setPagination(data.pagination);
      }
    } catch {
      toast.error("Failed to fetch donations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const newFilters = {
      donorId: searchParams.get("donorId") || "",
      transactionTypeId: searchParams.get("transactionTypeId") || "",
      receiptSent: searchParams.get("receiptSent") || "",
      onAccount: searchParams.get("onAccount") || "",
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",
      minAmount: searchParams.get("minAmount") || "",
      maxAmount: searchParams.get("maxAmount") || "",
      search: searchParams.get("search") || "",
    };
    setFilters(newFilters);
    setSearchQuery(newFilters.search);
    fetchDonations(newFilters, page, limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    updateURL(newFilters, 1);
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    const newFilters = { ...filters, search: value };
    setFilters(newFilters);
    updateURL(newFilters, 1);
  };

  const handleResetFilters = () => {
    const resetFilters = {
      donorId: "",
      transactionTypeId: "",
      receiptSent: "",
      onAccount: "",
      startDate: "",
      endDate: "",
      minAmount: "",
      maxAmount: "",
      search: "",
    };
    setFilters(resetFilters);
    setSearchQuery("");
    updateURL(resetFilters, 1);
  };

  const handlePageChange = (newPage: number) => {
    updateURL(filters, newPage);
  };

  const handleLimitChange = (newLimit: number) => {
    updateURL(filters, 1, newLimit);
  };

  const handleToggleReceiptSent = async (
    id: string,
    currentStatus: boolean
  ) => {
    try {
      const res = await fetch(`/api/admin/donations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptSent: !currentStatus }),
      });

      if (res.ok) {
        setDonations(
          donations.map((d) =>
            d.id === id ? { ...d, receiptSent: !currentStatus } : d
          )
        );
        toast.success("Receipt status updated");
      } else {
        toast.error("Failed to update receipt status");
      }
    } catch {
      toast.error("An error occurred");
    }
  };

  const filteredDonors = donors.filter(
    (donor) =>
      donor.name.toLowerCase().includes(donorSearch.toLowerCase()) ||
      donor.emailAddress?.toLowerCase().includes(donorSearch.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const date = new Date(formData.date + "T00:00:00");
      const res = await fetch("/api/admin/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: date.toISOString(),
          amount: parseFloat(formData.amount),
          donorId: formData.donorId,
          transactionTypeId: formData.transactionTypeId,
          onAccount: formData.onAccount,
          receiptSent: formData.receiptSent,
        }),
      });

      if (res.ok) {
        toast.success("Donation created successfully");
        setFormData({
          date: new Date().toISOString().split("T")[0],
          amount: "",
          donorId: "",
          transactionTypeId: "",
          onAccount: onAccountOptions[0] || "",
          receiptSent: false,
        });
        setDonorSearch("");
        setShowCreateModal(false);
        fetchDonations(filters, pagination.page, pagination.limit);
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to create donation");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith(".csv")) {
        toast.error("Please select a CSV file");
        return;
      }
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      if (!file.name.endsWith(".csv")) {
        toast.error("Please drop a CSV file");
        return;
      }
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("Please select a CSV file");
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/admin/donations/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setImportResult({
          total: data.results.total,
          created: data.results.created,
          skipped: data.results.skipped,
          errors: data.results.errors,
          errorMessages: data.errors || [],
        });
        toast.success(
          `Import completed: ${data.results.created} created, ${data.results.skipped} skipped`
        );

        if (data.results.created > 0) {
          setTimeout(() => {
            fetchDonations(filters, pagination.page, pagination.limit);
            setShowImportModal(false);
            setSelectedFile(null);
            setImportResult(null);
          }, 2000);
        }
      } else {
        if (data.errors && Array.isArray(data.errors)) {
          setImportResult({
            total: 0,
            created: 0,
            skipped: 0,
            errors: data.errors.length,
            errorMessages: data.errors,
          });
        }
        toast.error(data.message || "Failed to import CSV");
      }
    } catch {
      toast.error("An error occurred during import");
    } finally {
      setImporting(false);
    }
  };

  // Use onAccountOptions passed from server (real values from database)
  const hasActiveFilters =
    filters.donorId ||
    filters.transactionTypeId ||
    filters.receiptSent ||
    filters.onAccount ||
    filters.startDate ||
    filters.endDate ||
    filters.minAmount ||
    filters.maxAmount ||
    filters.search;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-6 lg:flex-row">
      {/* Mobile Filter Toggle Button */}
      <button
        onClick={() => setShowFilters(!showFilters)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 lg:hidden"
      >
        <Filter className="h-4 w-4" />
        <span>Filters</span>
      </button>

      {/* Left Sidebar - Filters */}
      <div
        className={`${
          showFilters ? "block" : "hidden"
        } fixed inset-0 z-40 overflow-y-auto bg-white p-6 dark:bg-slate-800 lg:relative lg:z-auto lg:block lg:w-80 lg:flex-shrink-0 lg:rounded-xl lg:border lg:border-slate-200 dark:lg:border-slate-700`}
      >
        {/* Mobile Close Button */}
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Filters
          </h2>
          <button
            onClick={() => setShowFilters(false)}
            className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mb-6 hidden lg:block">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Filters
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Refine your search
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Donor
            </label>
            <select
              value={filters.donorId}
              onChange={(e) => handleFilterChange("donorId", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All Donors</option>
              {donors.map((donor) => (
                <option key={donor.id} value={donor.id}>
                  {donor.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Transaction Type
            </label>
            <select
              value={filters.transactionTypeId}
              onChange={(e) =>
                handleFilterChange("transactionTypeId", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All Transaction Types</option>
              {transactionTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Receipt Status
            </label>
            <select
              value={filters.receiptSent}
              onChange={(e) =>
                handleFilterChange("receiptSent", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All Receipt Status</option>
              <option value="true">Receipt Sent</option>
              <option value="false">Receipt Not Sent</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              On Account
            </label>
            <select
              value={filters.onAccount}
              onChange={(e) => handleFilterChange("onAccount", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All Accounts</option>
              {onAccountOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Min Amount
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={filters.minAmount}
              onChange={(e) => handleFilterChange("minAmount", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Max Amount
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={filters.maxAmount}
              onChange={(e) => handleFilterChange("maxAmount", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        {/* Header */}
        <div className="border-b border-slate-200 p-6 dark:border-slate-700">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
                Donations
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage, import, and track donations
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700"
              >
                <Upload className="h-4 w-4" />
                <span>Upload CSV</span>
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700"
              >
                <Plus className="h-4 w-4" />
                <span>Create Donation</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table Controls */}
        <div className="flex flex-col items-center justify-between gap-4 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-700">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Show
            </span>
            <select
              value={pagination.limit}
              onChange={(e) => handleLimitChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              entries per page
            </span>
          </div>
          <div className="relative max-w-md flex-1">
            <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 transform text-slate-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-4 pl-10 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400">
              Loading...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    DATE
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    DONOR
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    AMOUNT
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    RECEIPT NO
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    RECEIPT SENT
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    TYPE
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {donations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-8 text-center text-slate-500 dark:text-slate-400"
                    >
                      No donations found
                    </td>
                  </tr>
                ) : (
                  donations.map((donation) => (
                    <tr
                      key={donation.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900"
                    >
                      <td className="px-3 py-4 text-sm sm:px-6">
                        {new Date(donation.date).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-4 sm:px-6">
                        <Link
                          href={`/admin/donor-detail/${donation.donor.id}`}
                          className="font-medium text-slate-900 hover:text-slate-700 dark:text-white dark:hover:text-slate-300"
                        >
                          <div className="max-w-[150px] truncate">
                            {donation.donor.name}
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-4 text-sm font-medium sm:px-6">
                        {Number(donation.amount).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-3 py-4 text-sm sm:px-6">
                        <div className="max-w-[100px] truncate text-slate-500 dark:text-slate-400">
                          {donation.receiptNo || "-"}
                        </div>
                      </td>
                      <td className="px-3 py-4 sm:px-6">
                        <button
                          onClick={() =>
                            handleToggleReceiptSent(
                              donation.id,
                              donation.receiptSent
                            )
                          }
                          className="flex items-center gap-2"
                        >
                          {donation.receiptSent ? (
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              <span className="hidden sm:inline">Sent</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800 dark:bg-slate-700 dark:text-slate-200">
                              <XCircle className="mr-1 h-3 w-3" />
                              <span className="hidden sm:inline">Not Sent</span>
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-4 sm:px-6">
                        <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {donation.transactionType.name}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 px-4 py-4 sm:flex-row sm:px-6 dark:border-slate-700">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
              of {pagination.total} donations
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from(
                  { length: Math.min(5, pagination.totalPages) },
                  (_, i) => {
                    let pageNum: number;
                    if (pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.page >= pagination.totalPages - 2) {
                      pageNum = pagination.totalPages - 4 + i;
                    } else {
                      pageNum = pagination.page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`rounded-lg px-3 py-2 transition-colors ${
                          pagination.page === pageNum
                            ? "bg-slate-900 text-white dark:bg-slate-700"
                            : "border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}
              </div>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Donation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 sm:p-6 dark:bg-slate-800">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                Add Donation
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Donor Selection */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Donor *
                </label>
                <div className="relative">
                  <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 transform text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search donor by name or email..."
                    value={donorSearch}
                    onChange={(e) => setDonorSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-4 pl-10 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                {donorSearch && (
                  <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                    {filteredDonors.length === 0 ? (
                      <div className="p-3 text-sm text-slate-500 dark:text-slate-400">
                        No donors found
                      </div>
                    ) : (
                      filteredDonors.map((donor) => (
                        <button
                          key={donor.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, donorId: donor.id });
                            setDonorSearch(donor.name);
                          }}
                          className={`w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 ${
                            formData.donorId === donor.id
                              ? "bg-slate-100 dark:bg-slate-800"
                              : ""
                          }`}
                        >
                          <div className="font-medium text-slate-900 dark:text-white">
                            {donor.name}
                          </div>
                          {donor.emailAddress && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {donor.emailAddress}
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
                {formData.donorId && (
                  <div className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    Selected:{" "}
                    {donors.find((d) => d.id === formData.donorId)?.name}
                  </div>
                )}
              </div>

              {/* Date */}
              <div>
                <label
                  htmlFor="date"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Date *
                </label>
                <input
                  id="date"
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Amount */}
              <div>
                <label
                  htmlFor="amount"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Amount *
                </label>
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Transaction Type */}
              <div>
                <label
                  htmlFor="transactionType"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Transaction Type *
                </label>
                <select
                  id="transactionType"
                  required
                  value={formData.transactionTypeId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      transactionTypeId: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Select transaction type</option>
                  {transactionTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* On Account */}
              <div>
                <label
                  htmlFor="onAccount"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  On Account *
                </label>
                <select
                  id="onAccount"
                  required
                  value={formData.onAccount}
                  onChange={(e) =>
                    setFormData({ ...formData, onAccount: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {onAccountOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {/* Receipt Sent */}
              <div className="flex items-center gap-2">
                <input
                  id="receiptSent"
                  type="checkbox"
                  checked={formData.receiptSent}
                  onChange={(e) =>
                    setFormData({ ...formData, receiptSent: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-slate-600 focus:ring-slate-500"
                />
                <label
                  htmlFor="receiptSent"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Receipt already sent
                </label>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setFormData({
                      date: new Date().toISOString().split("T")[0],
                      amount: "",
                      donorId: "",
                      transactionTypeId: "",
                      onAccount: onAccountOptions[0] || "",
                      receiptSent: false,
                    });
                    setDonorSearch("");
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    loading || !formData.donorId || !formData.transactionTypeId
                  }
                  className="rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create Donation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import CSV Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-4 sm:p-6 dark:bg-slate-800">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Import Donations from CSV
              </h2>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setSelectedFile(null);
                  setImportResult(null);
                }}
                className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                <p className="mb-2">CSV Format Requirements:</p>
                <ul className="ml-2 list-inside list-disc space-y-1">
                  <li>
                    <strong>Required columns:</strong> date, amount,
                    transactionType (or transaction type), onAccount (or on
                    account)
                  </li>
                  <li>
                    <strong>Donor identification:</strong> donorName (or donor
                    name) OR donorEmail (or donor email)
                  </li>
                  <li>
                    <strong>Optional columns:</strong> receiptSent (or receipt
                    sent), receiptNo (or receipt no), fy
                  </li>
                  <li>Date format: YYYY-MM-DD or any valid date format</li>
                  <li>
                    Donors must exist in the system (matched by name or email)
                  </li>
                  <li>Transaction types must exist in the system</li>
                </ul>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                className="rounded-lg border-2 border-dashed border-slate-300 p-8 text-center transition-colors hover:border-slate-400 dark:border-slate-600 dark:hover:border-slate-500"
              >
                {selectedFile ? (
                  <div className="space-y-2">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
                    <p className="font-medium text-slate-900 dark:text-white">
                      {selectedFile.name}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                    <button
                      onClick={() => setSelectedFile(null)}
                      className="text-sm text-red-600 hover:underline dark:text-red-400"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto h-12 w-12 text-slate-400" />
                    <p className="text-slate-700 dark:text-slate-300">
                      Drag and drop a CSV file here, or click to browse
                    </p>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="csv-upload-donation"
                    />
                    <label
                      htmlFor="csv-upload-donation"
                      className="inline-block cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-white transition-colors hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
                    >
                      Select File
                    </label>
                  </div>
                )}
              </div>

              {importResult && (
                <div className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    {importResult.errors > 0 ? (
                      <AlertCircle className="h-5 w-5 text-yellow-500" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    )}
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Import Results
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Total:
                      </span>
                      <span className="ml-2 font-medium text-slate-900 dark:text-white">
                        {importResult.total}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Created:
                      </span>
                      <span className="ml-2 font-medium text-green-600 dark:text-green-400">
                        {importResult.created}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Skipped:
                      </span>
                      <span className="ml-2 font-medium text-yellow-600 dark:text-yellow-400">
                        {importResult.skipped}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Errors:
                      </span>
                      <span className="ml-2 font-medium text-red-600 dark:text-red-400">
                        {importResult.errors}
                      </span>
                    </div>
                  </div>
                  {importResult.errorMessages.length > 0 && (
                    <div className="mt-3 max-h-40 overflow-y-auto">
                      <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        Error Details:
                      </p>
                      <ul className="list-inside list-disc space-y-1 text-xs text-red-600 dark:text-red-400">
                        {importResult.errorMessages
                          .slice(0, 10)
                          .map((error, idx) => (
                            <li key={idx}>{error}</li>
                          ))}
                        {importResult.errorMessages.length > 10 && (
                          <li>
                            ... and {importResult.errorMessages.length - 10}{" "}
                            more errors
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    setSelectedFile(null);
                    setImportResult(null);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                  disabled={importing}
                >
                  Close
                </button>
                <button
                  onClick={handleImport}
                  disabled={!selectedFile || importing}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {importing ? "Importing..." : "Import CSV"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
