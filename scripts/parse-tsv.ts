import * as fs from "fs";
import * as path from "path";

interface TSVRow {
  date: string;
  fy: string;
  type: string;
  amount: string;
  receiptNo: string;
  donorName: string;
  onAccount: string;
  country: string;
  remarks: string;
  email: string;
  address: string;
  phoneNo: string;
}

interface Donor {
  name: string;
  emailAddress: string;
  phoneNumber: string;
  address: string;
  country: string;
  remarks: string;
}

interface Donation {
  date: string;
  amount: string;
  donorName: string;
  transactionType: string;
  onAccount: string;
  receiptSent: string;
  receiptNo?: string;
}

function parseTSV(filePath: string): TSVRow[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n").filter((line) => line.trim());
  const headers = lines[0].split("\t").map((h) => h.trim());

  const rows: TSVRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split("\t").map((v) => v.trim());
    if (values.length < headers.length) continue;

    rows.push({
      date: values[0] || "",
      fy: values[1] || "",
      type: values[2] || "",
      amount: values[3] || "",
      receiptNo: values[4] || "",
      donorName: values[5] || "",
      onAccount: values[6] || "",
      country: values[7] || "",
      remarks: values[8] || "",
      email: values[9] || "",
      address: values[10] || "",
      phoneNo: values[11] || "",
    });
  }

  return rows;
}

function normalizeAmount(amount: string): string {
  // Remove commas, spaces, and convert to number format
  return amount.replace(/,/g, "").replace(/\s/g, "").trim();
}

function normalizeDate(dateStr: string): string {
  // Convert "2-Jul-21" to "2021-07-02"
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;

  const day = parts[0].padStart(2, "0");
  const monthMap: { [key: string]: string } = {
    Jan: "01",
    Feb: "02",
    Mar: "03",
    Apr: "04",
    May: "05",
    Jun: "06",
    Jul: "07",
    Aug: "08",
    Sep: "09",
    Oct: "10",
    Nov: "11",
    Dec: "12",
  };
  const month = monthMap[parts[1]] || "01";
  const year = "20" + parts[2];

  return `${year}-${month}-${day}`;
}

function mapTransactionType(type: string): string {
  const typeMap: { [key: string]: string } = {
    C: "C",
    CC: "CC",
    DD: "DD",
    FC: "FC",
    D: "D",
    "D*": "D*",
  };
  return typeMap[type] || "Unknown";
}

function escapeCSV(value: string): string {
  if (
    !value ||
    value === "None" ||
    value === "Not available" ||
    value === "Nil"
  ) {
    return "";
  }
  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function main() {
  const tsvPath = path.join(process.cwd(), "public", "data.tsv");
  const rows = parseTSV(tsvPath);

  // Filter only donation rows (Type C or FC, and has a donor name)
  const donationRows = rows.filter((row) => {
    const type = row.type.trim();
    const donorName = row.donorName.trim();
    // Only include actual donations (not transfers, charges, etc.)
    return (
      (type === "C" || type === "FC") &&
      donorName &&
      donorName !== "None" &&
      donorName !== "Debit Treasurer Call Transfer" &&
      donorName !== "Credit Treasurer Call Transfer" &&
      donorName !== "Credit treasurer call transfer" &&
      !donorName.includes("Treasurer Call Transfer")
    );
  });

  console.log(`Found ${donationRows.length} donation records`);

  // Create unique donors map
  const donorsMap = new Map<string, Donor>();

  for (const row of donationRows) {
    const donorName = row.donorName.trim();
    if (!donorName) continue;

    const email = row.email.trim();
    const key =
      email && email !== "None" && email !== "Not available"
        ? email.toLowerCase()
        : donorName.toLowerCase();

    if (!donorsMap.has(key)) {
      donorsMap.set(key, {
        name: donorName,
        emailAddress:
          email && email !== "None" && email !== "Not available" ? email : "",
        phoneNumber:
          row.phoneNo &&
          row.phoneNo !== "None" &&
          row.phoneNo !== "Not available"
            ? row.phoneNo
            : "",
        address:
          row.address &&
          row.address !== "None" &&
          row.address !== "Not available"
            ? row.address
            : "",
        country: row.country || "Pakistan",
        remarks: row.remarks && row.remarks !== "None" ? row.remarks : "",
      });
    } else {
      // Update donor if we have more complete information
      const existing = donorsMap.get(key)!;
      if (
        !existing.emailAddress &&
        email &&
        email !== "None" &&
        email !== "Not available"
      ) {
        existing.emailAddress = email;
      }
      if (
        !existing.phoneNumber &&
        row.phoneNo &&
        row.phoneNo !== "None" &&
        row.phoneNo !== "Not available"
      ) {
        existing.phoneNumber = row.phoneNo;
      }
      if (
        !existing.address &&
        row.address &&
        row.address !== "None" &&
        row.address !== "Not available"
      ) {
        existing.address = row.address;
      }
    }
  }

  console.log(`Found ${donorsMap.size} unique donors`);

  // Generate donors CSV
  const donorsCSV: string[] = [];
  donorsCSV.push("name,emailAddress,phoneNumber,address,country,remarks");

  for (const donor of donorsMap.values()) {
    const line = [
      escapeCSV(donor.name),
      escapeCSV(donor.emailAddress),
      escapeCSV(donor.phoneNumber),
      escapeCSV(donor.address),
      escapeCSV(donor.country),
      escapeCSV(donor.remarks),
    ].join(",");
    donorsCSV.push(line);
  }

  // Generate donations CSV
  const donationsCSV: string[] = [];
  donationsCSV.push(
    "date,amount,donorName,transactionType,onAccount,receiptSent,receiptNo"
  );

  for (const row of donationRows) {
    const amount = normalizeAmount(row.amount);
    if (!amount || parseFloat(amount) <= 0) continue;

    const date = normalizeDate(row.date);
    const donorName = row.donorName.trim();
    const transactionType = mapTransactionType(row.type);
    const onAccount = row.onAccount || "General Fund";
    const receiptNo =
      row.receiptNo && row.receiptNo !== "Nil" && row.receiptNo !== "None"
        ? row.receiptNo
        : "";

    const line = [
      date,
      amount,
      escapeCSV(donorName),
      transactionType,
      escapeCSV(onAccount),
      "false", // receiptSent
      receiptNo,
    ].join(",");
    donationsCSV.push(line);
  }

  // Write CSV files
  const donorsPath = path.join(process.cwd(), "public", "donors-import.csv");
  const donationsPath = path.join(
    process.cwd(),
    "public",
    "donations-import.csv"
  );

  fs.writeFileSync(donorsPath, donorsCSV.join("\n"), "utf-8");
  fs.writeFileSync(donationsPath, donationsCSV.join("\n"), "utf-8");

  console.log(`\n✅ Generated CSV files:`);
  console.log(`   - ${donorsPath} (${donorsMap.size} donors)`);
  console.log(`   - ${donationsPath} (${donationRows.length} donations)`);
}

main();
