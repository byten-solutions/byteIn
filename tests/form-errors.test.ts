import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isValidEmailAddress,
  parseApiFormError,
  validatePasswordStrength,
} from "../src/lib/form-errors";
import { updateUserSchema } from "../src/modules/users/user.validation";

describe("Form error parsing & password validation", () => {
  it("extracts flattened Zod field errors and promotes first message when error is generic", () => {
    const parsed = parseApiFormError({
      error: "Validation error",
      details: {
        password: ["Password must contain at least one special character"],
        email: ["Invalid email address"],
      },
    });

    assert.equal(
      parsed.fieldErrors.password,
      "Password must contain at least one special character"
    );
    assert.equal(parsed.fieldErrors.email, "Invalid email address");
    assert.equal(
      parsed.message,
      "Password must contain at least one special character"
    );
  });

  it("extracts issue-array Zod details", () => {
    const parsed = parseApiFormError({
      error: "Validation error",
      details: [{ path: ["name"], message: "Name is required" }],
    });

    assert.equal(parsed.fieldErrors.name, "Name is required");
    assert.equal(parsed.message, "Name is required");
  });

  it("validates password complexity rules with explicit per-rule messages", () => {
    assert.equal(validatePasswordStrength(""), "Password is required.");
    assert.equal(
      validatePasswordStrength("Ab1!"),
      "Password must be at least 8 characters long."
    );
    assert.equal(
      validatePasswordStrength("lowercase1!"),
      "Password must contain at least one uppercase letter."
    );
    assert.equal(
      validatePasswordStrength("UPPERCASE1!"),
      "Password must contain at least one lowercase letter."
    );
    assert.equal(
      validatePasswordStrength("NoNumbers!"),
      "Password must contain at least one number."
    );
    assert.equal(
      validatePasswordStrength("NoSpecial1"),
      "Password must contain at least one special character."
    );
    assert.equal(validatePasswordStrength("ValidPass@2026"), undefined);
  });

  it("provides explicit Zod messages on updateUserSchema.password", () => {
    const res = updateUserSchema.safeParse({ password: "weak" });
    assert.equal(res.success, false);
    if (!res.success) {
      const flat = res.error.flatten().fieldErrors;
      assert.ok(flat.password && flat.password.length > 0);
      assert.match(flat.password[0]!, /at least 8 characters/i);
    }
  });

  it("validates email syntax accurately", () => {
    assert.equal(isValidEmailAddress("desk@byteinn.local"), true);
    assert.equal(isValidEmailAddress("invalid-email"), false);
  });
});
