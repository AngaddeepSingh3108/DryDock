import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

export interface DateValidationResult {
  issueType: "invalid_date" | "ambiguous_date";
  originalValue: string;
  severity: "auto_repaired" | "flagged";
  suggestedFix: string | null;
  repairedValue?: string;
}

export function validateDate(
  rawDate: string,
  acceptedFormats: string[]
): DateValidationResult | null {
  if (!rawDate || !rawDate.trim()) {
    return null;
  }

  const cleanDate = rawDate.trim();

  // Try parsing the date against each accepted format strictly
  const matchingFormats = acceptedFormats.filter(format => {
    return dayjs(cleanDate, format, true).isValid();
  });

  if (matchingFormats.length === 0) {
    return {
      issueType: "invalid_date",
      originalValue: rawDate,
      severity: "flagged",
      suggestedFix: null,
    };
  }

  // If multiple formats match, check if they yield different dates
  if (matchingFormats.length > 1) {
    const parsedDates = matchingFormats.map(fmt =>
      dayjs(cleanDate, fmt, true).format("YYYY-MM-DD")
    );
    const uniqueDates = Array.from(new Set(parsedDates));

    if (uniqueDates.length > 1) {
      return {
        issueType: "ambiguous_date",
        originalValue: rawDate,
        severity: "flagged",
        suggestedFix: null, // Do not guess
      };
    }
  }

  // Unambiguous parse match
  const matchedFormat = matchingFormats[0]!;
  const parsed = dayjs(cleanDate, matchedFormat, true);
  const normalized = parsed.format("YYYY-MM-DD");

  if (normalized !== cleanDate) {
    return {
      issueType: "invalid_date",
      originalValue: rawDate,
      severity: "auto_repaired",
      suggestedFix: normalized,
      repairedValue: normalized,
    };
  }

  return null; // Already formatted as YYYY-MM-DD
}
