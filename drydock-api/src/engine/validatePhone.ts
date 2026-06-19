import { parsePhoneNumberFromString } from "libphonenumber-js";

export type CountryRule = {
  isoCode: string;
  countryName: string;
  callingCode: string;
  digitLength: string; // e.g. "10" or "[9,12]"
  active: boolean;
};

export interface PhoneValidationResult {
  issueType: "bad_phone" | "unknown_country_rule";
  originalValue: string;
  severity: "auto_repaired" | "flagged";
  suggestedFix: string | null;
  repairedValue?: string;
  expected?: string;
}

export function validatePhone(
  rawPhone: string,
  countryHint: string | null,
  rules: CountryRule[]
): PhoneValidationResult | null {
  // If the field is empty, it should be caught by required checks elsewhere, not phone validation
  if (!rawPhone || !rawPhone.trim()) {
    return null;
  }

  // Strip all non-digit characters
  const digitsOnly = rawPhone.replace(/[^\d]/g, "");

  // Find the matching country rule
  const rule = rules.find(r => {
    if (!r.active) return false;
    // Check if the countryHint matches the ISO code
    if (countryHint && r.isoCode.toLowerCase() === countryHint.toLowerCase()) {
      return true;
    }
    // Check if the digits start with the country's calling code (without +)
    const cleanCalling = r.callingCode.replace("+", "");
    return digitsOnly.startsWith(cleanCalling);
  });

  if (!rule) {
    return {
      issueType: "unknown_country_rule",
      originalValue: rawPhone,
      severity: "flagged",
      suggestedFix: null,
    };
  }

  // Get local digits by removing calling code prefix if present
  const cleanCalling = rule.callingCode.replace("+", "");
  let localDigits = digitsOnly;
  if (digitsOnly.startsWith(cleanCalling)) {
    localDigits = digitsOnly.slice(cleanCalling.length);
  }

  // Parse digitLength config
  let min = 0;
  let max = 0;
  try {
    const parsed = JSON.parse(rule.digitLength);
    if (Array.isArray(parsed)) {
      min = parsed[0] || 0;
      max = parsed[1] ?? parsed[0] ?? 0;
    } else if (typeof parsed === "number") {
      min = parsed;
      max = parsed;
    } else {
      throw new Error();
    }
  } catch {
    // If not JSON, check for comma separation
    if (rule.digitLength.includes(",")) {
      const parts = rule.digitLength.split(",").map(x => parseInt(x.trim(), 10));
      min = parts[0] || 0;
      max = parts[1] || parts[0] || 0;
    } else {
      const val = parseInt(rule.digitLength, 10);
      min = isNaN(val) ? 0 : val;
      max = isNaN(val) ? 0 : val;
    }
  }

  let repairedDigits = localDigits;
  let autoRepaired = false;
  let suggestedFix: string | null = null;

  // Auto-repair check: if local digits start with 0 (like in UK or ID) and stripping it
  // makes the length match the rule, strip it.
  if (repairedDigits.startsWith("0") && repairedDigits.length - 1 >= min && repairedDigits.length - 1 <= max) {
    repairedDigits = repairedDigits.slice(1);
    autoRepaired = true;
    suggestedFix = `${rule.callingCode}${repairedDigits}`;
  }

  // Check digit count against configured limits
  if (repairedDigits.length < min || repairedDigits.length > max) {
    return {
      issueType: "bad_phone",
      originalValue: rawPhone,
      severity: "flagged",
      suggestedFix: `${rule.callingCode}${repairedDigits}`,
      expected: `${min}${min !== max ? `-${max}` : ""} digits`,
    };
  }

  // Primary rule passes. Now secondary cross-check with libphonenumber-js
  const formattedNumber = `+${cleanCalling}${repairedDigits}`;
  const phoneNumber = parsePhoneNumberFromString(formattedNumber);
  if (!phoneNumber || !phoneNumber.isValid()) {
    // Surfaced as lower-severity warning/flagged if it doesn't pass libphonenumber but passes custom digit rule
    // We flag it but provide the best-effort formatted number
    return {
      issueType: "bad_phone",
      originalValue: rawPhone,
      severity: "flagged",
      suggestedFix: formattedNumber,
      expected: `Structurally valid number for ${rule.countryName}`,
    };
  }

  // If it was auto-repaired (e.g. stripped leading 0) or has formatting/whitespace/dashes
  const needsFormatting = rawPhone.trim() !== formattedNumber;
  if (autoRepaired || needsFormatting) {
    return {
      issueType: "bad_phone",
      originalValue: rawPhone,
      severity: "auto_repaired",
      suggestedFix: formattedNumber,
      repairedValue: formattedNumber,
    };
  }

  return null; // Clean / Passes
}
