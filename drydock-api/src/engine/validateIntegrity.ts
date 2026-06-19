export interface IntegrityValidationResult {
  issueType: "missing_field" | "invalid_enum" | "duplicate_id" | "orphan_reference" | "invalid_numeric";
  originalValue: string;
  field: string;
  severity: "flagged" | "auto_repaired";
  suggestedFix: string | null;
  repairedValue?: string;
}

export function validateRequiredFields(
  row: Record<string, string>,
  requiredFields: string[],
  dataset: string
): IntegrityValidationResult[] {
  const issues: IntegrityValidationResult[] = [];
  
  for (const field of requiredFields) {
    const val = row[field];
    if (val === undefined || val === null || val.trim() === "") {
      issues.push({
        issueType: "missing_field",
        originalValue: "",
        field,
        severity: "flagged",
        suggestedFix: null,
      });
    }
  }

  return issues;
}

export function validateNumericField(
  value: string | undefined,
  field: string
): IntegrityValidationResult | null {
  if (value === undefined || value === null || value.trim() === "") {
    return null; // Caught by required check if applicable
  }

  const trimmed = value.trim();
  const num = Number(trimmed);

  if (isNaN(num)) {
    return {
      issueType: "invalid_numeric",
      originalValue: value,
      field,
      severity: "flagged",
      suggestedFix: null,
    };
  }

  if (num < 0) {
    return {
      issueType: "invalid_numeric",
      originalValue: value,
      field,
      severity: "flagged",
      suggestedFix: null,
    };
  }

  return null;
}

export function validateEnumField(
  value: string | undefined,
  field: string,
  allowedValues: string[]
): IntegrityValidationResult | null {
  if (value === undefined || value === null || value.trim() === "") {
    return null;
  }

  const trimmed = value.trim();
  const lowerVal = trimmed.toLowerCase();
  
  // Case-insensitive match check
  const matched = allowedValues.find(v => v.toLowerCase() === lowerVal);
  if (matched) {
    if (matched !== trimmed) {
      // Auto-repair capitalization
      return {
        issueType: "invalid_enum",
        originalValue: value,
        field,
        severity: "auto_repaired",
        suggestedFix: matched,
        repairedValue: matched,
      };
    }
    return null; // Exact match
  }

  return {
    issueType: "invalid_enum",
    originalValue: value,
    field,
    severity: "flagged",
    suggestedFix: allowedValues[0] || null,
  };
}
