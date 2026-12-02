"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError, FormErrorBanner } from "@/components/ui-kit/field-error";
import { isValidEmailAddress, parseApiFormError } from "@/lib/form-errors";
import type { PropertyItemDTO } from "./property-types";

interface PropertyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProperty: PropertyItemDTO | null;
  canEditStatus: boolean;
  onSuccess: () => void;
}

export function PropertyFormDialog({
  open,
  onOpenChange,
  editingProperty,
  canEditStatus,
  onSuccess,
}: PropertyFormDialogProps) {
  const isEditing = editingProperty !== null;

  const [name, setName] = React.useState(editingProperty?.name ?? "");
  const [status, setStatus] = React.useState<"ACTIVE" | "INACTIVE">(
    editingProperty?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE"
  );
  const [address, setAddress] = React.useState(editingProperty?.address ?? "");
  const [city, setCity] = React.useState(editingProperty?.city ?? "");
  const [state, setState] = React.useState(editingProperty?.state ?? "");
  const [country, setCountry] = React.useState(editingProperty?.country ?? "");
  const [phone, setPhone] = React.useState(editingProperty?.phone ?? "");
  const [email, setEmail] = React.useState(editingProperty?.email ?? "");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!name.trim()) {
      nextErrors.name = "Hotel name is required.";
    }
    if (email.trim() && !isValidEmailAddress(email)) {
      nextErrors.email = "Please enter a valid contact email address.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        address: address.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        country: country.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        ...(canEditStatus && { status }),
      };

      const endpoint = isEditing
        ? `/api/properties/${editingProperty.id}`
        : "/api/properties";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(json, "Failed to save hotel.");
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setFieldErrors(parsed.fieldErrors);
        } else {
          setFormError(parsed.message);
        }
        return;
      }

      toast.success(
        isEditing
          ? `${name.trim()} updated successfully.`
          : `${name.trim()} added to portfolio.`
      );
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to save hotel.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Hotel Property" : "Add New Hotel"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update hotel identity, address, and contact information."
              : "Register a new hotel property so you can configure buildings, rooms, and staff."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 py-2">
          <FormErrorBanner message={formError} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className={canEditStatus ? "sm:col-span-2 space-y-1.5" : "sm:col-span-3 space-y-1.5"}>
              <Label htmlFor="property-name">Hotel Name *</Label>
              <Input
                id="property-name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: "" }));
                }}
                aria-invalid={!!fieldErrors.name}
                placeholder="e.g. byteInn Grand Hotel"
              />
              <FieldError message={fieldErrors.name} />
            </div>

            {canEditStatus && (
              <div className="space-y-1.5">
                <Label htmlFor="property-status">Status</Label>
                <select
                  id="property-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value === "INACTIVE" ? "INACTIVE" : "ACTIVE")
                  }
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="property-address">Street Address</Label>
            <Input
              id="property-address"
              maxLength={255}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 42 MG Road, Residency Block"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="property-city">City</Label>
              <Input
                id="property-city"
                maxLength={100}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="property-state">State / Region</Label>
              <Input
                id="property-state"
                maxLength={100}
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Karnataka"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="property-country">Country</Label>
              <Input
                id="property-country"
                maxLength={100}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. India"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="property-phone">Reception Phone</Label>
              <Input
                id="property-phone"
                maxLength={50}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="property-email">Contact Email</Label>
              <Input
                id="property-email"
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                }}
                aria-invalid={!!fieldErrors.email}
                placeholder="e.g. desk@byteinn.local"
              />
              <FieldError message={fieldErrors.email} />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 mr-2 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Hotel"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
