import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import uploadRouter from "./routes/upload";
import jobsRouter from "./routes/jobs";
import rulesRouter from "./routes/rules";
import { prisma } from "./db/client";
import countryRulesData from "./seed/countryRules.json";

const app = express();
const port = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
}));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { message: "Too many requests from this IP, please try again later" }
});
app.use(limiter);

// Route mounts
app.use("/api", uploadRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/rules", rulesRouter);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

async function seedDatabaseIfEmpty() {
  try {
    const countryCount = await prisma.countryRule.count();
    if (countryCount === 0) {
      console.log("No country rules found in database. Auto-seeding default validation rules...");
      
      // Seed CountryRules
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

      // Seed DateFormatRules
      const dateFormats = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY", "DD-MM-YYYY"];
      for (const format of dateFormats) {
        await prisma.dateFormatRule.upsert({
          where: { formatPattern: format },
          update: { active: true },
          create: { formatPattern: format, active: true },
        });
      }

      // Seed PaymentModeRules
      const paymentModes = ["card", "upi", "bank_transfer", "cod", "wallet"];
      for (const mode of paymentModes) {
        await prisma.paymentModeRule.upsert({
          where: { value: mode },
          update: { active: true },
          create: { value: mode, active: true },
        });
      }
      console.log("Database auto-seeding completed successfully.");
    } else {
      console.log(`Database already has ${countryCount} country rules. Skipping auto-seed.`);
    }
  } catch (err) {
    console.error("Error during auto-seeding:", err);
  }
}

seedDatabaseIfEmpty().then(() => {
  app.listen(port, () => {
    console.log(`Drydock API listening at http://localhost:${port}`);
  });
});
