import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, ValidationError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getFinancialYear, generateReceiptNo } from "@/lib/date-utils";
import csv from "csv-parser";
import { Readable } from "stream";

interface DonationCSVRow {
  date: string;
  amount: string;
  donorName?: string;
  donorEmail?: string;
  transactionTypeName: string;
  onAccount: string;
  receiptSent?: string;
  receiptNo?: string;
  fy?: string;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      throw new ValidationError("No file provided");
    }

    if (!file.name.endsWith(".csv")) {
      throw new ValidationError("File must be a CSV file");
    }

    // Parse CSV file
    const text = await file.text();
    const rows: DonationCSVRow[] = [];
    const errors: string[] = [];

    return new Promise<Response>((resolve) => {
      const stream = Readable.from(text);
      let lineNumber = 1;

      stream
        .pipe(csv())
        .on("headers", (headerList: string[]) => {
          const normalizedHeaders = headerList.map((h) =>
            h.trim().toLowerCase()
          );

          // Validate required headers
          if (!normalizedHeaders.includes("date")) {
            errors.push('CSV must contain a "date" column');
          }
          if (!normalizedHeaders.includes("amount")) {
            errors.push('CSV must contain an "amount" column');
          }
          if (
            !normalizedHeaders.includes("transactiontype") &&
            !normalizedHeaders.includes("transaction type")
          ) {
            errors.push(
              'CSV must contain a "transactionType" or "transaction type" column'
            );
          }
          if (
            !normalizedHeaders.includes("onaccount") &&
            !normalizedHeaders.includes("on account")
          ) {
            errors.push(
              'CSV must contain an "onAccount" or "on account" column'
            );
          }
          if (
            !normalizedHeaders.includes("donorname") &&
            !normalizedHeaders.includes("donor name") &&
            !normalizedHeaders.includes("donoremail") &&
            !normalizedHeaders.includes("donor email")
          ) {
            errors.push(
              'CSV must contain either "donorName"/"donor name" or "donorEmail"/"donor email" column'
            );
          }
        })
        .on("data", (row: Record<string, unknown>) => {
          lineNumber++;

          // Normalize row data
          const normalizedRow: Record<string, string> = {};
          Object.keys(row).forEach((key) => {
            const normalizedKey = key.trim().toLowerCase();
            const value = row[key];
            normalizedRow[normalizedKey] = value ? String(value).trim() : "";
          });

          // Skip empty rows (where all fields are empty)
          const hasAnyData = Object.values(normalizedRow).some(
            (val: string) => val && val !== ""
          );
          if (!hasAnyData) {
            return; // Skip this row silently
          }

          // Validate required fields
          if (!normalizedRow.date || normalizedRow.date === "") {
            errors.push(`Row ${lineNumber}: Date is required`);
            return;
          }

          if (!normalizedRow.amount || normalizedRow.amount === "") {
            errors.push(`Row ${lineNumber}: Amount is required`);
            return;
          }

          const amount = parseFloat(normalizedRow.amount);
          if (isNaN(amount) || amount <= 0) {
            errors.push(`Row ${lineNumber}: Amount must be a positive number`);
            return;
          }

          if (
            !normalizedRow.transactiontype &&
            !normalizedRow["transaction type"]
          ) {
            errors.push(`Row ${lineNumber}: Transaction type is required`);
            return;
          }

          if (!normalizedRow.onaccount && !normalizedRow["on account"]) {
            errors.push(`Row ${lineNumber}: On Account is required`);
            return;
          }

          const donorName =
            normalizedRow.donorname || normalizedRow["donor name"] || "";
          const donorEmail =
            normalizedRow.donoremail || normalizedRow["donor email"] || "";

          if (!donorName && !donorEmail) {
            errors.push(
              `Row ${lineNumber}: Either donor name or donor email is required`
            );
            return;
          }

          rows.push({
            date: normalizedRow.date,
            amount: normalizedRow.amount,
            donorName: donorName || undefined,
            donorEmail: donorEmail || undefined,
            transactionTypeName:
              normalizedRow.transactiontype ||
              normalizedRow["transaction type"],
            onAccount: normalizedRow.onaccount || normalizedRow["on account"],
            receiptSent:
              normalizedRow.receiptsent ||
              normalizedRow["receipt sent"] ||
              "false",
            receiptNo:
              normalizedRow.receiptno ||
              normalizedRow["receipt no"] ||
              undefined,
            fy: normalizedRow.fy || undefined,
          });
        })
        .on("end", async () => {
          if (errors.length > 0) {
            resolve(
              Response.json(
                { message: "Validation errors", errors },
                { status: 400 }
              )
            );
            return;
          }

          if (rows.length === 0) {
            resolve(
              Response.json(
                { message: "No valid rows found in CSV" },
                { status: 400 }
              )
            );
            return;
          }

          // Import donations
          const results = {
            created: 0,
            skipped: 0,
            errors: [] as string[],
          };

          // Pre-fetch all donors and transaction types for bulk lookup
          const [allDonors, allTransactionTypes] = await Promise.all([
            prisma.donor.findMany({
              select: {
                id: true,
                name: true,
                emailAddress: true,
              },
            }),
            prisma.transactionType.findMany({
              select: {
                id: true,
                name: true,
              },
            }),
          ]);

          // Create lookup maps
          const donorByEmail = new Map<string, (typeof allDonors)[0]>();
          const donorByName = new Map<string, (typeof allDonors)[0]>();

          for (const donor of allDonors) {
            if (donor.emailAddress) {
              donorByEmail.set(donor.emailAddress.toLowerCase(), donor);
            }
            // Use first donor if multiple have same name
            if (!donorByName.has(donor.name.toLowerCase())) {
              donorByName.set(donor.name.toLowerCase(), donor);
            }
          }

          const transactionTypeMap = new Map<string, string>();
          for (const type of allTransactionTypes) {
            transactionTypeMap.set(type.name.toLowerCase(), type.id);
          }

          // Get existing receipt numbers and FY counts to avoid duplicates
          const [existingReceipts, existingDonationsByFY] = await Promise.all([
            prisma.donation.findMany({
              select: { receiptNo: true },
              where: { receiptNo: { not: null } },
            }),
            prisma.donation.groupBy({
              by: ["fy"],
              _count: { id: true },
            }),
          ]);

          const existingReceiptSet = new Set(
            existingReceipts.map((d) => d.receiptNo).filter(Boolean) as string[]
          );

          // Initialize FY sequences from existing counts
          const fySequences = new Map<string, number>();
          for (const group of existingDonationsByFY) {
            fySequences.set(group.fy, group._count.id);
          }

          // Prepare donations for bulk insert
          const donationsToCreate: Array<{
            date: Date;
            amount: number;
            receiptNo: string;
            receiptSent: boolean;
            onAccount: string;
            transactionTypeId: string;
            donorId: string;
            fy: string;
          }> = [];

          for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNum = i + 2;

            try {
              // Find donor
              let donor = null;
              if (row.donorEmail) {
                donor = donorByEmail.get(row.donorEmail.toLowerCase());
              }
              if (!donor && row.donorName) {
                donor = donorByName.get(row.donorName.toLowerCase());
              }

              if (!donor) {
                results.errors.push(
                  `Row ${rowNum}: Donor not found (${row.donorName || row.donorEmail})`
                );
                results.skipped++;
                continue;
              }

              // Find transaction type
              const transactionTypeId = transactionTypeMap.get(
                row.transactionTypeName.toLowerCase()
              );
              if (!transactionTypeId) {
                results.errors.push(
                  `Row ${rowNum}: Transaction type not found (${row.transactionTypeName})`
                );
                results.skipped++;
                continue;
              }

              // Parse date
              const date = new Date(row.date);
              if (isNaN(date.getTime())) {
                results.errors.push(
                  `Row ${rowNum}: Invalid date format (${row.date})`
                );
                results.skipped++;
                continue;
              }

              // Parse amount
              const amount = parseFloat(row.amount);
              if (isNaN(amount) || amount <= 0) {
                results.errors.push(
                  `Row ${rowNum}: Invalid amount (${row.amount})`
                );
                results.skipped++;
                continue;
              }

              // Calculate financial year
              const fy = row.fy || getFinancialYear(date);

              // Generate receipt number
              let receiptNo = row.receiptNo;
              if (!receiptNo || receiptNo === "") {
                // Get current sequence for this FY
                const currentSeq = fySequences.get(fy) || 0;
                const newSeq = currentSeq + 1;
                fySequences.set(fy, newSeq);
                receiptNo = generateReceiptNo(fy, newSeq);

                // Ensure uniqueness
                while (existingReceiptSet.has(receiptNo)) {
                  const nextSeq = (fySequences.get(fy) || 0) + 1;
                  fySequences.set(fy, nextSeq);
                  receiptNo = generateReceiptNo(fy, nextSeq);
                }
                existingReceiptSet.add(receiptNo);
              } else if (existingReceiptSet.has(receiptNo)) {
                // Generate new if duplicate
                const currentSeq = fySequences.get(fy) || 0;
                const newSeq = currentSeq + 1;
                fySequences.set(fy, newSeq);
                receiptNo = generateReceiptNo(fy, newSeq);
                existingReceiptSet.add(receiptNo);
              } else {
                existingReceiptSet.add(receiptNo);
              }

              // Parse receiptSent
              const receiptSent =
                row.receiptSent?.toLowerCase() === "true" ||
                row.receiptSent === "1";

              donationsToCreate.push({
                date,
                amount,
                receiptNo,
                receiptSent,
                onAccount: row.onAccount,
                transactionTypeId,
                donorId: donor.id,
                fy,
              });
            } catch (error: unknown) {
              const errorMessage =
                error instanceof Error ? error.message : "Unknown error";
              results.errors.push(`Row ${rowNum}: ${errorMessage}`);
              results.skipped++;
            }
          }

          // Bulk insert donations in batches
          const batchSize = 500;
          for (let i = 0; i < donationsToCreate.length; i += batchSize) {
            const batch = donationsToCreate.slice(i, i + batchSize);
            try {
              await prisma.donation.createMany({
                data: batch,
                skipDuplicates: true,
              });
              results.created += batch.length;
            } catch (error: unknown) {
              const errorMessage =
                error instanceof Error ? error.message : "Unknown error";
              results.errors.push(
                `Failed to import batch starting at row ${i + 1}: ${errorMessage}`
              );
              // Fallback to individual creates for this batch
              for (const donation of batch) {
                try {
                  await prisma.donation.create({
                    data: donation,
                  });
                  results.created++;
                } catch (err: unknown) {
                  const errMsg =
                    err instanceof Error ? err.message : "Unknown error";
                  results.errors.push(`Failed to import donation: ${errMsg}`);
                }
              }
            }
          }

          resolve(
            Response.json({
              message: "Import completed",
              results: {
                total: rows.length,
                created: results.created,
                skipped: results.skipped,
                errors: results.errors.length,
              },
              errors: results.errors,
            })
          );
        })
        .on("error", (error: Error) => {
          resolve(
            Response.json(
              { message: "Error parsing CSV", error: error.message },
              { status: 400 }
            )
          );
        });
    });
  } catch (error) {
    return handleApiError(error);
  }
}
