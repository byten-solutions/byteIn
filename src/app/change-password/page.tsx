"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, FormErrorBanner } from "@/components/ui-kit/field-error";
import { parseApiFormError, validatePasswordStrength } from "@/lib/form-errors";

interface ChangePasswordFieldErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ChangePasswordFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextErrors: ChangePasswordFieldErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = "Current password is required.";
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      nextErrors.newPassword = strengthErr;
    } else if (currentPassword && currentPassword === newPassword) {
      nextErrors.newPassword = "New password cannot be the same as your current password.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(data, "Failed to change password.");
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setFieldErrors({
            currentPassword: parsed.fieldErrors.currentPassword,
            newPassword: parsed.fieldErrors.newPassword,
          });
        } else {
          setError(parsed.message);
        }
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-svh items-center justify-center p-4 bg-muted/30">
      <Card className="w-full max-w-md shadow-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <Logo size={44} showWordmark={false} />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight">
            Change Password
          </CardTitle>
          <CardDescription>
            Update your account password. All other active sessions will be signed out.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            <FormErrorBanner message={error} />
            {success && (
              <div
                role="alert"
                className="p-3 text-xs rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-500/20"
              >
                Password updated successfully! Redirecting to dashboard...
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Current Password *</Label>
              <div className="relative">
                <Input
                  id="currentPassword"
                  type={showCurrent ? "text" : "password"}
                  required
                  maxLength={128}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (fieldErrors.currentPassword) {
                      setFieldErrors((prev) => ({ ...prev, currentPassword: undefined }));
                    }
                  }}
                  aria-invalid={!!fieldErrors.currentPassword}
                  disabled={loading || success}
                  placeholder="Enter current password"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  tabIndex={-1}
                  aria-label={showCurrent ? "Hide current password" : "Show current password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError message={fieldErrors.currentPassword} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newPassword">New Password *</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNew ? "text" : "password"}
                  required
                  maxLength={128}
                  value={newPassword}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewPassword(val);
                    if (fieldErrors.newPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        newPassword: validatePasswordStrength(val),
                      }));
                    }
                  }}
                  aria-invalid={!!fieldErrors.newPassword}
                  disabled={loading || success}
                  placeholder="At least 8 chars, 1 uppercase, 1 symbol"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  tabIndex={-1}
                  aria-label={showNew ? "Hide new password" : "Show new password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError message={fieldErrors.newPassword} />
              <p className="text-[11px] text-muted-foreground">
                Must contain at least 8 characters with uppercase, lowercase, number, and special character.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm New Password *</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  required
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfirmPassword(val);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: val === newPassword ? undefined : "Passwords do not match.",
                      }));
                    }
                  }}
                  aria-invalid={!!fieldErrors.confirmPassword}
                  disabled={loading || success}
                  placeholder="Re-enter new password"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  tabIndex={-1}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError message={fieldErrors.confirmPassword} />
            </div>
          </CardContent>
          <CardFooter className="pt-2 flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={loading || success}>
              {loading ? "Updating Password..." : "Update Password"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-muted-foreground"
              disabled={loading || success}
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
