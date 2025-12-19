import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, ValidationError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import csv from "csv-parser";
import { Readable } from "stream";

interface DonorCSVRow {
  name: string;
  emailAddress?: string;
  phoneNumber?: string;
  address?: string;
  country: string;
  remarks?: string;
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
    const rows: DonorCSVRow[] = [];
    const errors: string[] = [];

    return new Promise<Response>((resolve) => {
      const stream = Readable.from(text);
      let lineNumber = 1;
      const headers: string[] = [];

      stream
        .pipe(csv())
        .on("headers", (headerList: string[]) => {
          headers.push(...headerList);
          // Normalize headers (case-insensitive, trim whitespace)
          const normalizedHeaders = headerList.map((h) =>
            h.trim().toLowerCase()
          );

          // Validate required headers
          if (!normalizedHeaders.includes("name")) {
            errors.push('CSV must contain a "name" column');
          }
          if (!normalizedHeaders.includes("country")) {
            errors.push('CSV must contain a "country" column');
          }
        })
        .on("data", (row: Record<string, unknown>) => {
          lineNumber++;

          // Normalize row data based on headers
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
          if (!normalizedRow.name || normalizedRow.name === "") {
            errors.push(`Row ${lineNumber}: Name is required`);
            return;
          }
          if (!normalizedRow.country || normalizedRow.country === "") {
            errors.push(`Row ${lineNumber}: Country is required`);
            return;
          }

          // Validate email if provided
          if (normalizedRow.emailaddress && normalizedRow.emailaddress !== "") {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(normalizedRow.emailaddress)) {
              errors.push(
                `Row ${lineNumber}: Invalid email address "${normalizedRow.emailaddress}"`
              );
              return;
            }
          }

          rows.push({
            name: normalizedRow.name,
            emailAddress:
              normalizedRow.emailaddress || normalizedRow.email || "",
            phoneNumber: normalizedRow.phonenumber || normalizedRow.phone || "",
            address: normalizedRow.address || "",
            country: normalizedRow.country,
            remarks: normalizedRow.remarks || normalizedRow.notes || "",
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

          // Import donors
          const results = {
            created: 0,
            skipped: 0,
            errors: [] as string[],
          };

          // Get all existing emails to check for duplicates
          const emailsToCheck = rows
            .map((r) => r.emailAddress)
            .filter((email): email is string => Boolean(email));

          const existingDonors =
            emailsToCheck.length > 0
              ? await prisma.donor.findMany({
                  where: {
                    emailAddress: {
                      in: emailsToCheck,
                    },
                  },
                  select: { emailAddress: true },
                })
              : [];

          const existingEmails = new Set(
            existingDonors
              .map((d) => d.emailAddress?.toLowerCase())
              .filter(Boolean)
          );

          // Filter out duplicates and prepare bulk insert data
          const donorsToCreate = rows
            .filter((row) => {
              if (row.emailAddress) {
                const emailLower = row.emailAddress.toLowerCase();
                if (existingEmails.has(emailLower)) {
                  results.skipped++;
                  return false;
                }
                existingEmails.add(emailLower); // Track to avoid duplicates within the same batch
              }
              return true;
            })
            .map((row) => ({
              name: row.name,
              emailAddress: row.emailAddress || null,
              phoneNumber: row.phoneNumber || null,
              country: row.country,
              remarks: row.remarks || null,
              address: row.address || null,
            }));

          // Bulk create donors in batches
          const batchSize = 100;
          for (let i = 0; i < donorsToCreate.length; i += batchSize) {
            const batch = donorsToCreate.slice(i, i + batchSize);
            try {
              await prisma.donor.createMany({
                data: batch,
                skipDuplicates: true, // Skip if email already exists (race condition protection)
              });
              results.created += batch.length;
            } catch (error: unknown) {
              const errorMessage =
                error instanceof Error ? error.message : "Unknown error";
              results.errors.push(
                `Failed to import batch starting at row ${i + 1}: ${errorMessage}`
              );
              // Try individual creates for this batch
              for (const donor of batch) {
                try {
                  await prisma.donor.create({
                    data: donor,
                  });
                  results.created++;
                } catch (err: unknown) {
                  const errMsg =
                    err instanceof Error ? err.message : "Unknown error";
                  results.errors.push(
                    `Failed to import ${donor.name}: ${errMsg}`
                  );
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
