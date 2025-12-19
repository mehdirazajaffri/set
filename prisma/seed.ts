import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  console.log("Clearing existing data...");
  await prisma.user.deleteMany();

  // Create default admin user
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash: adminPassword,
      name: "Admin User",
      role: "ADMIN",
    },
  });
  console.log("Created admin user:", admin.email);

  // Create transaction types
  const transactionTypes = [
    { name: "C" },
    { name: "CC" },
    { name: "C*" },
    { name: "FC" },
    { name: "D" },
    { name: "D*" },
    { name: "DD" },
  ];

  for (const type of transactionTypes) {
    await prisma.transactionType.upsert({
      where: { name: type.name },
      update: {},
      create: type,
    });
  }
  console.log(`Created ${transactionTypes.length} transaction types`);

  console.log("\n✅ Seeding completed successfully!");
  console.log("\nSummary:");
  console.log(`- Admin user: admin@example.com / admin123`);
  console.log(`- Transaction types: ${transactionTypes.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
