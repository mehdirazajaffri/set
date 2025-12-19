import { z } from "zod";

// User validation schemas
export const createUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1, "Name is required"),
  role: z.enum(["ADMIN"]).optional(),
});

export const updateUserSchema = z.object({
  id: z.string().uuid("Invalid user ID").optional(),
  email: z.string().email("Invalid email address").optional(),
  name: z.string().min(1, "Name is required").optional(),
  role: z.enum(["ADMIN"]).optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Donor validation schemas
export const createDonorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  emailAddress: z.string().email("Invalid email address").optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  country: z.string().min(1, "Country is required"),
  remarks: z.string().optional().nullable(),
});

export const updateDonorSchema = z.object({
  name: z.string().min(1).optional(),
  emailAddress: z.string().email().optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  country: z.string().min(1).optional(),
  remarks: z.string().optional().nullable(),
});

// Donation validation schemas
export const createDonationSchema = z.object({
  date: z.string().datetime(),
  amount: z.number().positive("Amount must be positive"),
  receiptNo: z.string().optional().nullable(),
  receiptSent: z.boolean().optional().default(false),
  onAccount: z.string().min(1, "On Account is required"),
  transactionTypeId: z.string().min(1, "Transaction Type is required"),
  donorId: z.string().min(1, "Donor is required"),
  fy: z.string().optional(),
});

export const updateDonationSchema = z.object({
  date: z.string().datetime().optional(),
  amount: z.number().positive().optional(),
  receiptNo: z.string().optional().nullable(),
  receiptSent: z.boolean().optional(),
  onAccount: z.string().min(1).optional(),
  transactionTypeId: z.string().min(1).optional(),
  donorId: z.string().min(1).optional(),
  fy: z.string().optional(),
});

// Campaign validation schemas
export const createCampaignSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  targetGoal: z.number().positive().optional().nullable(),
  slug: z.string().min(1, "Slug is required"),
  isActive: z.boolean().optional().default(true),
});

export const updateCampaignSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  targetGoal: z.number().positive().optional().nullable(),
  slug: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

// Transaction Type validation schemas
export const createTransactionTypeSchema = z.object({
  name: z.string().min(1, "Transaction Type name is required"),
});

export const updateTransactionTypeSchema = z.object({
  name: z.string().min(1).optional(),
});

// Pending Donation validation schemas
export const createPendingDonationSchema = z.object({
  campaignId: z.string().min(1, "Campaign is required"),
  donorName: z.string().min(1, "Donor name is required"),
  emailAddress: z.string().email("Invalid email address"),
  phoneNumber: z.string().optional().nullable(),
  country: z.string().min(1, "Country is required"),
  amount: z.number().positive("Amount must be positive"),
  remarks: z.string().optional().nullable(),
});

// Filter schemas
export const donorFilterSchema = z.object({
  country: z.string().optional(),
  search: z.string().optional(),
  minAmount: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  maxAmount: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  lastDonationAfter: z.string().optional(),
  lastDonationBefore: z.string().optional(),
});

export const donationFilterSchema = z.object({
  donorId: z.string().optional(),
  transactionTypeId: z.string().optional(),
  receiptSent: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  onAccount: z.string().optional(),
  minAmount: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  maxAmount: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  search: z.string().optional(),
});

export const campaignFilterSchema = z.object({
  isActive: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  search: z.string().optional(),
});

// Pagination schema
export const paginationSchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
});
