"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Filter,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

interface Donor {
  id: string;
  name: string;
  emailAddress: string | null;
  phoneNumber: string | null;
  address: string | null;
  country: string;
  remarks: string | null;
  totalDonated: number;
  lastDonationDate: string | null;
  _count: { donations: number };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function DonorsManagementClient({
  initialDonors,
  initialPagination,
  countries,
  initialFilters,
}: {
  initialDonors: Donor[];
  initialPagination: Pagination;
  countries: string[];
  initialFilters: {
    search: string;
    country: string;
    minAmount: string;
    maxAmount: string;
    lastDonationAfter: string;
    lastDonationBefore: string;
  };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [donors, setDonors] = useState(initialDonors);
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
    name: "",
    emailAddress: "",
    phoneNumber: "",
    address: "",
    country: "",
    remarks: "",
  });
  const [filters, setFilters] = useState(initialFilters);
  const [searchQuery, setSearchQuery] = useState(initialFilters.search);
  const [showFilters, setShowFilters] = useState(false);

  const updateURL = (
    newFilters: typeof filters,
    page: number = 1,
    limit: number = pagination.limit
  ) => {
    const params = new URLSearchParams();
    if (newFilters.search) params.set("search", newFilters.search);
    if (newFilters.country && newFilters.country !== "all")
      params.set("country", newFilters.country);
    if (newFilters.minAmount) params.set("minAmount", newFilters.minAmount);
    if (newFilters.maxAmount) params.set("maxAmount", newFilters.maxAmount);
    if (newFilters.lastDonationAfter)
      params.set("lastDonationAfter", newFilters.lastDonationAfter);
    if (newFilters.lastDonationBefore)
      params.set("lastDonationBefore", newFilters.lastDonationBefore);
    if (page > 1) params.set("page", page.toString());
    if (limit !== 20) params.set("limit", limit.toString());
    router.push(`/admin/donors-management?${params.toString()}`);
  };

  const fetchDonors = async (
    newFilters: typeof filters,
    page: number,
    limit: number = pagination.limit
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (newFilters.search) params.set("search", newFilters.search);
      if (newFilters.country && newFilters.country !== "all")
        params.set("country", newFilters.country);
      if (newFilters.minAmount) params.set("minAmount", newFilters.minAmount);
      if (newFilters.maxAmount) params.set("maxAmount", newFilters.maxAmount);
      if (newFilters.lastDonationAfter)
        params.set("lastDonationAfter", newFilters.lastDonationAfter);
      if (newFilters.lastDonationBefore)
        params.set("lastDonationBefore", newFilters.lastDonationBefore);
      params.set("page", page.toString());
      params.set("limit", limit.toString());

      const res = await fetch(`/api/admin/donors?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const donorsWithLastDonation = await Promise.all(
          data.donors.map(
            async (donor: { id: string; [key: string]: unknown }) => {
              const lastDonationRes = await fetch(
                `/api/admin/donations?donorId=${donor.id}&limit=1`
              );
              if (lastDonationRes.ok) {
                const donationsData = await lastDonationRes.json();
                const lastDonation = donationsData.donations[0];
                return {
                  ...donor,
                  totalDonated: Number(donor.totalDonated || 0),
                  lastDonationDate: lastDonation?.date || null,
                };
              }
              return {
                ...donor,
                totalDonated: Number(donor.totalDonated || 0),
                lastDonationDate: null,
              };
            }
          )
        );
        setDonors(donorsWithLastDonation);
        setPagination(data.pagination);
      }
    } catch {
      toast.error("Failed to fetch donors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const newFilters = {
      search: searchParams.get("search") || "",
      country: searchParams.get("country") || "all",
      minAmount: searchParams.get("minAmount") || "",
      maxAmount: searchParams.get("maxAmount") || "",
      lastDonationAfter: searchParams.get("lastDonationAfter") || "",
      lastDonationBefore: searchParams.get("lastDonationBefore") || "",
    };
    setFilters(newFilters);
    setSearchQuery(newFilters.search);
    fetchDonors(newFilters, page, limit);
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
      search: "",
      country: "all",
      minAmount: "",
      maxAmount: "",
      lastDonationAfter: "",
      lastDonationBefore: "",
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

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this donor?")) return;

    try {
      const res = await fetch(`/api/admin/donors/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Donor deleted successfully");
        fetchDonors(filters, pagination.page, pagination.limit);
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to delete donor");
      }
    } catch {
      toast.error("An error occurred");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/donors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          emailAddress: formData.emailAddress || null,
          phoneNumber: formData.phoneNumber || null,
          address: formData.address || null,
          country: formData.country,
          remarks: formData.remarks || null,
        }),
      });

      if (res.ok) {
        toast.success("Donor created successfully");
        setFormData({
          name: "",
          emailAddress: "",
          phoneNumber: "",
          address: "",
          country: "",
          remarks: "",
        });
        setShowCreateModal(false);
        fetchDonors(filters, pagination.page, pagination.limit);
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to create donor");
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

      const res = await fetch("/api/admin/donors/import", {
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
            fetchDonors(filters, pagination.page, pagination.limit);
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

  const hasActiveFilters =
    filters.country !== "all" ||
    filters.minAmount ||
    filters.maxAmount ||
    filters.lastDonationAfter ||
    filters.lastDonationBefore;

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
              Country
            </label>
            <select
              value={filters.country}
              onChange={(e) => handleFilterChange("country", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="all">All Countries</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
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

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Last Donation After
            </label>
            <input
              type="date"
              value={filters.lastDonationAfter}
              onChange={(e) =>
                handleFilterChange("lastDonationAfter", e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Last Donation Before
            </label>
            <input
              type="date"
              value={filters.lastDonationBefore}
              onChange={(e) =>
                handleFilterChange("lastDonationBefore", e.target.value)
              }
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
                Donors
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage, import, and track donors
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
                <span>Create Donor</span>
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
              <table className="w-full min-w-[640px]">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    NAME
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    EMAIL
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    COUNTRY
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    TOTAL DONATED
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    DONATIONS
                  </th>
                  <th className="px-3 py-3 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase sm:px-6 dark:text-slate-400">
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {donors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-8 text-center text-slate-500 dark:text-slate-400"
                    >
                      No donors found
                    </td>
                  </tr>
                ) : (
                  donors.map((donor) => (
                    <tr
                      key={donor.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900"
                    >
                      <td className="px-3 py-4 sm:px-6">
                        <Link
                          href={`/admin/donor-detail/${donor.id}`}
                          className="font-medium text-slate-900 hover:text-slate-700 dark:text-white dark:hover:text-slate-300"
                        >
                          {donor.name}
                        </Link>
                      </td>
                      <td className="px-3 py-4 text-sm sm:px-6">
                        <div className="max-w-[200px] truncate text-slate-500 dark:text-slate-400">
                          {donor.emailAddress || "-"}
                        </div>
                      </td>
                      <td className="px-3 py-4 text-sm sm:px-6">
                        <div className="max-w-[120px] truncate text-slate-500 dark:text-slate-400">
                          {donor.country}
                        </div>
                      </td>
                      <td className="px-3 py-4 text-sm font-medium sm:px-6">
                        {Number(donor.totalDonated).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-3 py-4 sm:px-6">
                        <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {donor._count.donations}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-right text-sm font-medium sm:px-6">
                        <div className="flex justify-end gap-2">
                          <Link
                            href={`/admin/donor-detail/${donor.id}`}
                            className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDelete(donor.id)}
                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-200"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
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
              of {pagination.total} donors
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

      {/* Create Donor Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-4 sm:p-6 dark:bg-slate-800">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Add New Donor
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  placeholder="Enter donor name"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.emailAddress}
                    onChange={(e) =>
                      setFormData({ ...formData, emailAddress: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    placeholder="donor@example.com"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, phoneNumber: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    placeholder="+1 234-567-8900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Address
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  rows={3}
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  placeholder="Street address, city, state, zip code"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Country <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({ ...formData, country: e.target.value })
                  }
                  list="countries-list"
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  placeholder="Enter country name"
                />
                <datalist id="countries-list">
                  {countries.map((country) => (
                    <option key={country} value={country} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Remarks
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) =>
                    setFormData({ ...formData, remarks: e.target.value })
                  }
                  rows={3}
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  placeholder="Additional notes or comments about the donor"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setFormData({
                      name: "",
                      emailAddress: "",
                      phoneNumber: "",
                      address: "",
                      country: "",
                      remarks: "",
                    });
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create Donor"}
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
                Import Donors from CSV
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
                    <strong>Required columns:</strong> name, country
                  </li>
                  <li>
                    <strong>Optional columns:</strong> emailAddress (or email),
                    phoneNumber (or phone), address, remarks (or notes)
                  </li>
                  <li>First row should contain column headers</li>
                  <li>Duplicate emails will be skipped</li>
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
                      id="csv-upload"
                    />
                    <label
                      htmlFor="csv-upload"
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
