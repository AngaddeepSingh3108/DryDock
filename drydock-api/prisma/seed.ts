import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Seed CountryRules
  const countryRulesPath = path.join(__dirname, "../src/seed/countryRules.json");
  const countryRulesData = JSON.parse(fs.readFileSync(countryRulesPath, "utf-8"));

  for (const rule of countryRulesData) {
    await prisma.countryRule.upsert({
      where: { isoCode: rule.isoCode },
      update: {
        countryName: rule.countryName,
        callingCode: rule.callingCode,
        digitLength: rule.digitLength,
        example: rule.example,
        active: true,
      },
      create: {
        countryName: rule.countryName,
        isoCode: rule.isoCode,
        callingCode: rule.callingCode,
        digitLength: rule.digitLength,
        example: rule.example,
        active: true,
      },
    });
  }
  console.log("Country rules seeded.");

  // Seed DateFormatRules
  const dateFormats = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY", "DD-MM-YYYY"];
  for (const format of dateFormats) {
    await prisma.dateFormatRule.upsert({
      where: { formatPattern: format },
      update: { active: true },
      create: { formatPattern: format, active: true },
    });
  }
  console.log("Date format rules seeded.");

  // Seed PaymentModeRules
  const paymentModes = ["card", "upi", "bank_transfer", "cod", "wallet"];
  for (const mode of paymentModes) {
    await prisma.paymentModeRule.upsert({
      where: { value: mode },
      update: { active: true },
      create: { value: mode, active: true },
    });
  }
  console.log("Payment mode rules seeded.");
  console.log("Seeding finished successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
