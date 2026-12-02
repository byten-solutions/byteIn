export interface ParsedApiFormError {
  message: string;
  fieldErrors: Record<string, string>;
}

interface ZodIssueLike {
  path?: Array<string | number>;
  message?: string;
}

/**
 * Extracts field-level validation errors and a readable fallback summary
 * from standard byteInn API error JSON responses ({ error, details }).
 */
export function parseApiFormError(
  payload: unknown,
  fallbackMessage = "Please check the highlighted fields and try again."
): ParsedApiFormError {
  const fieldErrors: Record<string, string> = {};
  if (!payload || typeof payload !== "object") {
    return { message: fallbackMessage, fieldErrors };
  }

  const record = payload as {
    error?: unknown;
    details?: unknown;
  };

  if (Array.isArray(record.details)) {
    for (const item of record.details as ZodIssueLike[]) {
      const key = item.path?.[0];
      if (
        (typeof key === "string" || typeof key === "number") &&
        typeof item.message === "string" &&
        !fieldErrors[String(key)]
      ) {
        fieldErrors[String(key)] = item.message;
      }
    }
  } else if (record.details && typeof record.details === "object") {
    for (const [key, value] of Object.entries(
      record.details as Record<string, unknown>
    )) {
      if (Array.isArray(value) && typeof value[0] === "string" && value[0]) {
        fieldErrors[key] = value[0];
      } else if (typeof value === "string" && value) {
        fieldErrors[key] = value;
      }
    }
  }

  const rawError =
    typeof record.error === "string" && record.error.trim()
      ? record.error.trim()
      : "";

  const firstFieldMsg = Object.values(fieldErrors)[0];
  const message =
    rawError && rawError.toLowerCase() !== "validation error"
      ? rawError
      : firstFieldMsg || rawError || fallbackMessage;

  return { message, fieldErrors };
}

/**
 * Validates password complexity rules matching createUserSchema & updateUserSchema.
 */
export function validatePasswordStrength(password: string): string | undefined {
  if (!password) return "Password is required.";
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return undefined;
}

/**
 * Basic email syntax check for client-side inline feedback.
 */
export function isValidEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
