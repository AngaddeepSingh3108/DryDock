import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/client";

const router = Router();

// Country Rules Endpoints
const countryRuleSchema = z.object({
  countryName: z.string().min(1),
  isoCode: z.string().min(2).max(3),
  callingCode: z.string().min(1),
  digitLength: z.string().min(1), // e.g. "10" or "9,12"
  example: z.string().min(1),
});

router.get("/countries", async (req: any, res: any) => {
  try {
    const rules = await prisma.countryRule.findMany();
    return res.json(rules);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch country rules" });
  }
});

router.post("/countries", async (req: any, res: any) => {
  try {
    const data = countryRuleSchema.parse(req.body);
    const rule = await prisma.countryRule.upsert({
      where: { isoCode: data.isoCode.toUpperCase() },
      update: {
        countryName: data.countryName,
        callingCode: data.callingCode,
        digitLength: data.digitLength,
        example: data.example,
      },
      create: {
        countryName: data.countryName,
        isoCode: data.isoCode.toUpperCase(),
        callingCode: data.callingCode,
        digitLength: data.digitLength,
        example: data.example,
        active: true,
      },
    });
    return res.json(rule);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Validation error", errors: error.issues });
    }
    return res.status(500).json({ message: "Failed to save country rule" });
  }
});

router.patch("/countries/:id/toggle", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { active } = req.body;
    
    if (typeof active !== "boolean") {
      return res.status(400).json({ message: "active must be a boolean" });
    }

    const rule = await prisma.countryRule.update({
      where: { id },
      data: { active },
    });
    return res.json(rule);
  } catch (error) {
    return res.status(500).json({ message: "Failed to toggle country rule" });
  }
});

// Date Formats Endpoints
const dateFormatSchema = z.object({
  formatPattern: z.string().min(1),
});

router.get("/date-formats", async (req: any, res: any) => {
  try {
    const rules = await prisma.dateFormatRule.findMany();
    return res.json(rules);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch date formats" });
  }
});

router.post("/date-formats", async (req: any, res: any) => {
  try {
    const data = dateFormatSchema.parse(req.body);
    const rule = await prisma.dateFormatRule.upsert({
      where: { formatPattern: data.formatPattern },
      update: { active: true },
      create: { formatPattern: data.formatPattern, active: true },
    });
    return res.json(rule);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Validation error", errors: error.issues });
    }
    return res.status(500).json({ message: "Failed to save date format" });
  }
});

router.patch("/date-formats/:id/toggle", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { active } = req.body;

    if (typeof active !== "boolean") {
      return res.status(400).json({ message: "active must be a boolean" });
    }

    const rule = await prisma.dateFormatRule.update({
      where: { id },
      data: { active },
    });
    return res.json(rule);
  } catch (error) {
    return res.status(500).json({ message: "Failed to toggle date format" });
  }
});

// Payment Modes Endpoints
const paymentModeSchema = z.object({
  value: z.string().min(1),
});

router.get("/payment-modes", async (req: any, res: any) => {
  try {
    const rules = await prisma.paymentModeRule.findMany();
    return res.json(rules);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch payment modes" });
  }
});

router.post("/payment-modes", async (req: any, res: any) => {
  try {
    const data = paymentModeSchema.parse(req.body);
    const rule = await prisma.paymentModeRule.upsert({
      where: { value: data.value.toLowerCase() },
      update: { active: true },
      create: { value: data.value.toLowerCase(), active: true },
    });
    return res.json(rule);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Validation error", errors: error.issues });
    }
    return res.status(500).json({ message: "Failed to save payment mode" });
  }
});

router.patch("/payment-modes/:id/toggle", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { active } = req.body;

    if (typeof active !== "boolean") {
      return res.status(400).json({ message: "active must be a boolean" });
    }

    const rule = await prisma.paymentModeRule.update({
      where: { id },
      data: { active },
    });
    return res.json(rule);
  } catch (error) {
    return res.status(500).json({ message: "Failed to toggle payment mode" });
  }
});

export default router;
