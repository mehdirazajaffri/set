/**
 * Calculate financial year (FY) from a date
 * Financial year runs from April 1 to March 31
 * e.g., April 1, 2024 to March 31, 2025 = "2024-25"
 */
export function getFinancialYear(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // getMonth() returns 0-11

  // If month is April (4) or later, FY starts in current year
  // Otherwise, FY started in previous year
  if (month >= 4) {
    // FY 2024-25 for dates from April 2024 to March 2025
    const nextYear = (year + 1).toString().slice(-2); // Last 2 digits
    return `${year}-${nextYear}`;
  } else {
    // FY 2024-25 for dates from April 2024 to March 2025
    const currentYear = year.toString().slice(-2); // Last 2 digits
    const prevYear = (year - 1).toString();
    return `${prevYear}-${currentYear}`;
  }
}

/**
 * Generate a unique receipt number
 * Format: RCP-YYYY-XXXX where XXXX is a sequential number
 */
export function generateReceiptNo(fy: string, sequence: number): string {
  const year = fy.split("-")[0]; // Get first year from FY (e.g., "2024" from "2024-25")
  const seq = sequence.toString().padStart(4, "0");
  return `RCP-${year}-${seq}`;
}

/**
 * Generate a URL-friendly slug from a string
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/[\s_-]+/g, "-") // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens
}
