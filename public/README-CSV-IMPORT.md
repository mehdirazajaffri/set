# CSV Import Guide

This guide explains how to import donors and donations using CSV files.

## Donor CSV Format

### Required Columns

- `name` - Donor's full name (required)
- `country` - Country name (required)

### Optional Columns

- `emailAddress` or `email` - Email address (must be valid format if provided)
- `phoneNumber` or `phone` - Phone number
- `address` - Full address (can be multi-line)
- `remarks` or `notes` - Additional notes about the donor

### Example CSV

```csv
name,emailAddress,phoneNumber,address,country,remarks
John Doe,john@example.com,+1-555-0101,"123 Main St, New York",United States,Regular donor
Jane Smith,jane@example.com,+1-555-0102,"456 Oak Ave, Los Angeles",United States,
```

### Notes

- First row must contain column headers
- Column names are case-insensitive (e.g., `emailAddress`, `EmailAddress`, `EMAILADDRESS` all work)
- Duplicate emails will be automatically skipped
- Empty optional fields can be left blank

## Donation CSV Format

### Required Columns

- `date` - Donation date (format: YYYY-MM-DD or any valid date format)
- `amount` - Donation amount (must be a positive number)
- `transactionType` or `transaction type` - Payment method (must exist in system)
- `onAccount` or `on account` - Account category (e.g., General Fund, Medical, Education, Emergency, Other)

### Donor Identification (One Required)

- `donorName` or `donor name` - Donor's name (must match existing donor)
- OR `donorEmail` or `donor email` - Donor's email (must match existing donor)

### Optional Columns

- `receiptSent` or `receipt sent` - Whether receipt was sent (true/false or 1/0, default: false)
- `receiptNo` or `receipt no` - Receipt number (auto-generated if not provided)
- `fy` - Financial year (auto-calculated if not provided)

### Example CSV

```csv
date,amount,donorName,transactionType,onAccount,receiptSent
2024-05-15,100.00,John Doe,Cash,General Fund,false
2024-06-01,250.50,john@example.com,Online,Medical,true
```

### Notes

- Donors must already exist in the system (import donors first if needed)
- Transaction types must exist in the system (e.g., Cash, Bank Transfer, Credit Card, Cheque, Online, Other)
- Receipt numbers are auto-generated if not provided
- Financial year is automatically calculated based on date if not provided
- Dates can be in various formats (YYYY-MM-DD, MM/DD/YYYY, etc.)

## How to Import

1. Navigate to the Donors Management or Donations Management page
2. Click the "Import CSV" button
3. Drag and drop your CSV file or click to browse
4. Review the file and click "Import CSV"
5. Check the import results for success/error counts
6. Review any error messages if there are issues

## Sample Files

Sample CSV files are available in the `public` folder:

- `sample-donors.csv` - Example donor import file
- `sample-donations.csv` - Example donation import file

## Common Issues

1. **"Donor not found"** - Make sure the donor exists in the system before importing donations
2. **"Transaction type not found"** - Ensure the transaction type matches exactly (case-insensitive)
3. **"Invalid date format"** - Use standard date formats like YYYY-MM-DD
4. **"Amount must be positive"** - Ensure all amounts are greater than 0
5. **"Email already exists"** - Donors with duplicate emails are automatically skipped

## Tips

- Import donors first, then donations
- Use email addresses for donor identification when possible (more reliable than names)
- Keep CSV files under 10MB for best performance
- Review error messages carefully - they include row numbers for easy debugging
