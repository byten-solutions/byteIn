"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Tag,
  Users,
  IndianRupee,
  Pencil,
  Trash2,
  Check,
  Sparkles,
  Search,
  X,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PageHeader } from "@/components/ui-kit/page-header";
import { EmptyState } from "@/components/ui-kit/empty-state";
import { ConfirmDialog } from "@/components/ui-kit/confirm-dialog";
import { RowActionsMenu } from "@/components/ui-kit/row-actions-menu";
import { MoneyText } from "@/components/ui-kit/money-text";
import { FormSection } from "@/components/ui-kit/form-section";
import { FieldError, FormErrorBanner } from "@/components/ui-kit/field-error";
import { parseApiFormError } from "@/lib/form-errors";
import { cn } from "@/lib/utils";

interface AmenityItem {
  id: string;
  name: string;
  description: string | null;
}

interface CategoryItem {
  id: string;
  propertyId: string | null;
  name: string;
  description: string | null;
  basePrice: string | number;
  maxOccupancy: number;
  amenities: { amenity: AmenityItem }[];
  _count: { rooms: number };
}

interface PropertyOption {
  id: string;
  name: string;
  status: string;
}

interface Props {
  initialCategories: CategoryItem[];
  amenities: AmenityItem[];
  properties: PropertyOption[];
  userRole: "SUPER_ADMIN" | "ADMIN" | "RECEPTIONIST";
  assignedPropertyId?: string | null;
  initialPropertyId?: string;
}

function isGenericCategoryDescription(desc: string | null | undefined): boolean {
  if (!desc) return true;
  const normalized = desc.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.includes("opulent guest sanctuary")) return true;
  if (normalized.includes("no description provided")) return true;
  return false;
}

export function CategoryManager({
  initialCategories,
  amenities,
  properties,
  userRole,
  assignedPropertyId,
  initialPropertyId,
}: Props) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>(initialCategories);
  const [allAmenities, setAllAmenities] = useState<AmenityItem[]>(amenities);
  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState<string>(initialPropertyId || "ALL");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const prevFiltersRef = useRef({ search, propertyFilter });
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCategories = useCallback(async (q: string, propId: string) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    try {
      const url = new URL("/api/room-categories", window.location.origin);
      if (q.trim()) url.searchParams.set("search", q.trim());
      if (propId && propId !== "ALL") url.searchParams.set("propertyId", propId);

      const res = await fetch(url.toString(), { signal: controller.signal });
      if (!res.ok) throw new Error("Failed to load categories");
      const json = await res.json();
      if (json.success && json.categories) {
        setCategories(
          json.categories.map((cat: CategoryItem & { basePrice: unknown }) => ({
            ...cat,
            basePrice: String(cat.basePrice),
          }))
        );
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError("Failed to load categories");
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const prev = prevFiltersRef.current;
    if (prev.search === search && prev.propertyFilter === propertyFilter) return;

    const onlyPropertyChanged = prev.search === search && prev.propertyFilter !== propertyFilter;
    prevFiltersRef.current = { search, propertyFilter };

    if (onlyPropertyChanged) {
      fetchCategories(search, propertyFilter);
      return;
    }

    const timer = setTimeout(() => {
      fetchCategories(search, propertyFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, propertyFilter, fetchCategories]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Dialog state for Category
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [formPropertyId, setFormPropertyId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [categoryPrice, setCategoryPrice] = useState("");
  const [categoryOccupancy, setCategoryOccupancy] = useState("2");
  const [selectedAmenityIds, setSelectedAmenityIds] = useState<string[]>([]);

  // Dialog state for Amenity
  const [isAmenityDialogOpen, setIsAmenityDialogOpen] = useState(false);
  const [amenityName, setAmenityName] = useState("");
  const [amenityDescription, setAmenityDescription] = useState("");

  // Modal inline validation states
  const [categoryFieldErrors, setCategoryFieldErrors] = useState<Record<string, string>>({});
  const [categoryFormError, setCategoryFormError] = useState<string | null>(null);
  const [amenityFieldError, setAmenityFieldError] = useState<string | null>(null);
  const [amenityFormError, setAmenityFormError] = useState<string | null>(null);

  // Delete category confirmation dialog
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";
  const activeProperties = properties.filter((p) => p.status === "ACTIVE");
  const selectableProperties = activeProperties.length > 0 ? activeProperties : properties;
  const propertyNameMap = new Map(properties.map((p) => [p.id, p.name]));

  const openCreateCategory = () => {
    setEditingCategory(null);
    const defaultPropId =
      userRole === "SUPER_ADMIN"
        ? propertyFilter !== "ALL"
          ? propertyFilter
          : selectableProperties.length === 1
          ? selectableProperties[0].id
          : ""
        : assignedPropertyId || properties[0]?.id || "";
    setFormPropertyId(defaultPropId);
    setCategoryName("");
    setCategoryDescription("");
    setCategoryPrice("");
    setCategoryOccupancy("2");
    setSelectedAmenityIds([]);
    setCategoryFieldErrors({});
    setCategoryFormError(null);
    setError(null);
    setIsCategoryDialogOpen(true);
  };

  const openEditCategory = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setFormPropertyId(cat.propertyId || assignedPropertyId || "");
    setCategoryName(cat.name);
    setCategoryDescription(cat.description || "");
    setCategoryPrice(cat.basePrice.toString());
    setCategoryOccupancy(cat.maxOccupancy.toString());
    setSelectedAmenityIds(cat.amenities.map((a) => a.amenity.id));
    setCategoryFieldErrors({});
    setCategoryFormError(null);
    setError(null);
    setIsCategoryDialogOpen(true);
  };

  const toggleAmenity = (id: string) => {
    setSelectedAmenityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryFormError(null);

    if (userRole !== "SUPER_ADMIN" && !assignedPropertyId && !formPropertyId) {
      setCategoryFormError("Your account is not assigned to a hotel. Contact a platform administrator.");
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!editingCategory && !formPropertyId) {
      nextErrors.propertyId =
        properties.length === 0
          ? "No hotels available. Create a hotel first before adding a room category."
          : "Hotel selection is required.";
    }
    if (!categoryName.trim()) {
      nextErrors.name = "Category name is required.";
    }
    const parsedPrice = Number(categoryPrice);
    if (!categoryPrice.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      nextErrors.basePrice = "Base nightly rate must be 0 or greater.";
    }
    const parsedOcc = Number(categoryOccupancy);
    if (!categoryOccupancy.trim() || !Number.isInteger(parsedOcc) || parsedOcc < 1) {
      nextErrors.maxOccupancy = "Max occupancy must be at least 1 guest.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setCategoryFieldErrors(nextErrors);
      return;
    }
    setCategoryFieldErrors({});

    setLoading(true);
    setError(null);

    try {
      const payload = {
        ...(editingCategory ? {} : { propertyId: formPropertyId }),
        name: categoryName.trim(),
        description: categoryDescription.trim() || null,
        basePrice: parsedPrice,
        maxOccupancy: parsedOcc,
        amenityIds: selectedAmenityIds,
      };

      const url = editingCategory
        ? `/api/room-categories/${editingCategory.id}`
        : "/api/room-categories";
      const method = editingCategory ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(data, "Failed to save room category.");
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setCategoryFieldErrors(parsed.fieldErrors);
        } else {
          setCategoryFormError(parsed.message);
        }
        return;
      }

      setIsCategoryDialogOpen(false);
      toast.success(
        editingCategory
          ? `Category "${data.category.name}" updated`
          : `Category "${data.category.name}" created`
      );
      router.refresh();

      if (editingCategory) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingCategory.id ? data.category : c))
        );
      } else if (propertyFilter === "ALL" || data.category.propertyId === propertyFilter) {
        setCategories((prev) => [...prev, data.category]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error saving category";
      setCategoryFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!categoryToDelete) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/room-categories/${categoryToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete category");
      }

      setCategories((prev) => prev.filter((c) => c.id !== categoryToDelete.id));
      toast.success(`Category "${categoryToDelete.name}" deleted`);
      setCategoryToDelete(null);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error deleting category";
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    setAmenityFormError(null);
    if (!amenityName.trim()) {
      setAmenityFieldError("Amenity name is required.");
      return;
    }
    setAmenityFieldError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/amenities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: amenityName.trim(),
          description: amenityDescription.trim() || null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(data, "Failed to create amenity.");
        if (parsed.fieldErrors.name) {
          setAmenityFieldError(parsed.fieldErrors.name);
        } else {
          setAmenityFormError(parsed.message);
        }
        return;
      }

      setAllAmenities((prev) => [...prev, data.amenity]);
      // Automatically add new amenity to selected amenities in category modal if open
      if (isCategoryDialogOpen) {
        setSelectedAmenityIds((prev) => [...prev, data.amenity.id]);
      }
      setAmenityName("");
      setAmenityDescription("");
      setIsAmenityDialogOpen(false);
      toast.success(`Amenity "${data.amenity.name}" created`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error creating amenity";
      setAmenityFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = categories;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Room categories"
        description="Define room category specifications, base nightly rates, occupancy limits, and attached amenities."
        action={
          isAdmin ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setAmenityName("");
                  setAmenityDescription("");
                  setAmenityFieldError(null);
                  setAmenityFormError(null);
                  setIsAmenityDialogOpen(true);
                }}
                className="gap-1.5"
              >
                <Sparkles className="size-3.5" />
                <span>Add amenity</span>
              </Button>
              <Button onClick={openCreateCategory} className="gap-1.5">
                <Plus className="size-4" />
                <span>Add category</span>
              </Button>
            </div>
          ) : undefined
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive font-medium flex items-center justify-between"
        >
          <span>{error}</span>
          <Button variant="ghost" size="xs" onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search categories by name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-9"
            maxLength={100}
          />
        </div>

        {userRole === "SUPER_ADMIN" && properties.length > 1 && (
          <select
            aria-label="Filter categories by hotel"
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="ALL">All Hotels</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}

        {(search || (userRole === "SUPER_ADMIN" && propertyFilter !== "ALL")) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setPropertyFilter("ALL");
            }}
            className="text-xs h-9 text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="size-3.5" />
            <span>Clear filters</span>
          </Button>
        )}
      </div>

      {/* Categories Grid */}
      {filteredCategories.length === 0 ? (
        <EmptyState
          icon={<Tag className="size-6" />}
          title={categories.length === 0 ? "No categories configured" : "No matching categories"}
          description={
            categories.length === 0 && !search && propertyFilter === "ALL"
              ? "Create room categories with base pricing and occupancy limits to begin setting up rooms."
              : "No categories match the current filters. Try clearing filters or adding one for this hotel."
          }
          action={
            isAdmin && (categories.length === 0 || propertyFilter !== "ALL") ? (
              <Button onClick={openCreateCategory} size="sm">
                <Plus className="size-4 mr-1.5" />
                Add first category
              </Button>
            ) : search || propertyFilter !== "ALL" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setPropertyFilter("ALL");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const hasRooms = cat._count.rooms > 0;
            const hasCustomDescription = !isGenericCategoryDescription(cat.description);

            return (
              <Card
                key={cat.id}
                className="flex flex-col justify-between shadow-2xs hover:border-foreground/30 hover:shadow-xs transition-all group rounded-xl border border-border/80 bg-card p-4 gap-3.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <h3
                      className="font-bold text-base text-foreground tracking-tight line-clamp-2 leading-snug min-w-0 flex-1 break-words"
                      title={cat.name}
                    >
                      {cat.name}
                    </h3>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px] sm:text-[11px] text-muted-foreground font-medium px-1.5 py-0 border-border/70 bg-muted/30"
                      >
                        {cat._count.rooms} {cat._count.rooms === 1 ? "room" : "rooms"}
                      </Badge>

                      {isAdmin && (
                        <RowActionsMenu
                          items={[
                            {
                              label: "Edit category",
                              icon: <Pencil className="size-3.5" />,
                              onClick: () => openEditCategory(cat),
                            },
                            {
                              label: "Delete category",
                              icon: <Trash2 className="size-3.5" />,
                              variant: "destructive",
                              disabled: hasRooms,
                              onClick: () => {
                                if (!hasRooms) setCategoryToDelete(cat);
                              },
                            },
                          ]}
                        />
                      )}
                    </div>
                  </div>

                  {userRole === "SUPER_ADMIN" && properties.length > 1 && cat.propertyId && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                      <Building2 className="size-3 shrink-0" />
                      <span className="truncate">{propertyNameMap.get(cat.propertyId) ?? "Assigned Hotel"}</span>
                    </div>
                  )}

                  {hasCustomDescription && (
                    <p
                      className="text-xs text-muted-foreground truncate"
                      title={cat.description!}
                    >
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-0">
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/30 p-2.5 text-xs border border-border/50">
                    <div className="space-y-0.5">
                      <span className="text-muted-foreground text-[11px] flex items-center gap-1 font-medium">
                        <IndianRupee className="size-3 text-muted-foreground/70" /> Base Rate
                      </span>
                      <div className="flex items-baseline gap-1 font-mono">
                        <MoneyText
                          value={cat.basePrice}
                          className="text-sm sm:text-base font-bold text-foreground tabular-nums"
                        />
                        <span className="text-[10px] text-muted-foreground/70 font-normal">/night</span>
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-muted-foreground text-[11px] flex items-center gap-1 font-medium">
                        <Users className="size-3 text-muted-foreground/70" /> Max Capacity
                      </span>
                      <span className="font-semibold text-xs sm:text-sm text-foreground font-mono tabular-nums block pt-0.5">
                        {cat.maxOccupancy} {cat.maxOccupancy === 1 ? "Guest" : "Guests"}
                      </span>
                    </div>
                  </div>

                  {cat.amenities.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider block font-mono">
                        Amenities
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {cat.amenities.slice(0, 3).map(({ amenity }) => (
                          <Badge
                            key={amenity.id}
                            variant="secondary"
                            className="text-[10px] py-0 px-2 font-normal"
                          >
                            {amenity.name}
                          </Badge>
                        ))}
                        {cat.amenities.length > 3 && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Badge
                                  variant="outline"
                                  className="text-[10px] py-0 px-1.5 font-mono font-normal text-muted-foreground hover:text-foreground cursor-help"
                                >
                                  +{cat.amenities.length - 3} more
                                </Badge>
                              }
                            />
                            <TooltipContent>
                              <div className="text-xs space-y-0.5">
                                {cat.amenities.slice(3).map(({ amenity }) => (
                                  <div key={amenity.id}>{amenity.name}</div>
                                ))}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs mt-auto">
                      <button
                        type="button"
                        onClick={() => openEditCategory(cat)}
                        className="text-primary hover:underline text-xs font-medium cursor-pointer"
                      >
                        Edit category
                      </button>
                      {hasRooms && (
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {cat._count.rooms} assigned
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={categoryToDelete !== null}
        onOpenChange={(open) => !open && setCategoryToDelete(null)}
        title="Delete Room Category"
        description={`Are you sure you want to delete category "${categoryToDelete?.name}"? This action cannot be undone.`}
        confirmText="Delete Category"
        variant="destructive"
        isPending={isDeleting}
        onConfirm={handleDeleteCategory}
      />

      {/* Create / Edit Category Modal */}
      <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Room Category" : "Add Room Category"}
            </DialogTitle>
            <DialogDescription>
              Configure category details, base nightly rate, and occupancy limit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} noValidate className="space-y-4">
            <FormErrorBanner message={categoryFormError} />

            <FormSection
              title="Basics"
              description="Hotel assignment, name, and detailed description for this category"
            >
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="catProperty">Hotel / Property *</Label>
                  <select
                    id="catProperty"
                    value={formPropertyId}
                    onChange={(e) => {
                      setFormPropertyId(e.target.value);
                      if (categoryFieldErrors.propertyId) {
                        setCategoryFieldErrors((prev) => ({ ...prev, propertyId: "" }));
                      }
                    }}
                    aria-invalid={!!categoryFieldErrors.propertyId}
                    disabled={loading || Boolean(editingCategory) || userRole !== "SUPER_ADMIN"}
                    className={cn(
                      "w-full h-9 rounded-md border bg-background px-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-70",
                      categoryFieldErrors.propertyId ? "border-destructive" : "border-input"
                    )}
                  >
                    {editingCategory ? (
                      <option value={formPropertyId}>
                        {formPropertyId
                          ? propertyNameMap.get(formPropertyId) || "Assigned Hotel"
                          : "Global (Platform Default)"}
                      </option>
                    ) : properties.length === 0 ? (
                      <option value="">
                        {userRole === "SUPER_ADMIN"
                          ? "No hotels available"
                          : "No hotel assigned to account"}
                      </option>
                    ) : (
                      <>
                        {userRole === "SUPER_ADMIN" && selectableProperties.length > 1 && (
                          <option value="">Select a hotel...</option>
                        )}
                        {(userRole === "SUPER_ADMIN" ? selectableProperties : properties).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <FieldError message={categoryFieldErrors.propertyId} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="catName">Category Name *</Label>
                  <Input
                    id="catName"
                    required
                    placeholder="e.g. Deluxe Double Room"
                    maxLength={100}
                    value={categoryName}
                    onChange={(e) => {
                      setCategoryName(e.target.value);
                      if (categoryFieldErrors.name) {
                        setCategoryFieldErrors((prev) => ({ ...prev, name: "" }));
                      }
                    }}
                    aria-invalid={!!categoryFieldErrors.name}
                    disabled={loading}
                    className="text-xs"
                  />
                  <FieldError message={categoryFieldErrors.name} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="catDesc">Description</Label>
                  <Textarea
                    id="catDesc"
                    rows={2}
                    maxLength={255}
                    placeholder="Features, bed configurations, view description..."
                    value={categoryDescription}
                    onChange={(e) => setCategoryDescription(e.target.value)}
                    disabled={loading}
                    className="text-xs"
                  />
                </div>
              </div>
            </FormSection>

            <FormSection
              title="Pricing & Capacity"
              description="Base price per night and maximum guest occupancy"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="catPrice">Base Nightly Rate *</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground select-none">
                      ₹
                    </span>
                    <Input
                      id="catPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="e.g. 1500"
                      value={categoryPrice}
                      onChange={(e) => {
                        setCategoryPrice(e.target.value);
                        if (categoryFieldErrors.basePrice) {
                          setCategoryFieldErrors((prev) => ({ ...prev, basePrice: "" }));
                        }
                      }}
                      aria-invalid={!!categoryFieldErrors.basePrice}
                      disabled={loading}
                      className="pl-7 font-mono text-xs"
                    />
                  </div>
                  <FieldError message={categoryFieldErrors.basePrice} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="catOccupancy">Max Occupancy *</Label>
                  <Input
                    id="catOccupancy"
                    type="number"
                    min="1"
                    required
                    placeholder="2"
                    value={categoryOccupancy}
                    onChange={(e) => {
                      setCategoryOccupancy(e.target.value);
                      if (categoryFieldErrors.maxOccupancy) {
                        setCategoryFieldErrors((prev) => ({ ...prev, maxOccupancy: "" }));
                      }
                    }}
                    aria-invalid={!!categoryFieldErrors.maxOccupancy}
                    disabled={loading}
                    className="text-xs"
                  />
                  <FieldError message={categoryFieldErrors.maxOccupancy} />
                </div>
              </div>
            </FormSection>

            <FormSection
              title="Amenities"
              description="Select all included amenities for this room category"
            >
              <div className="flex flex-wrap gap-2 pt-1">
                {allAmenities.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-1">No amenities created yet.</p>
                ) : (
                  allAmenities.map((amenity) => {
                    const isSelected = selectedAmenityIds.includes(amenity.id);
                    return (
                      <button
                        key={amenity.id}
                        type="button"
                        onClick={() => toggleAmenity(amenity.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer",
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-muted/40 hover:bg-muted text-foreground border-border/60"
                        )}
                      >
                        {isSelected && <Check className="size-3.5 shrink-0" />}
                        <span>{amenity.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </FormSection>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCategoryDialogOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={loading}>
                {loading ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Amenity Modal */}
      <Dialog open={isAmenityDialogOpen} onOpenChange={setIsAmenityDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Amenity</DialogTitle>
            <DialogDescription>
              Create a reusable amenity (e.g. Balcony, Mini Bar, Ocean View).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAmenity} noValidate className="space-y-3">
            <FormErrorBanner message={amenityFormError} />

            <div className="space-y-1.5">
              <Label htmlFor="amenityName">Amenity Name *</Label>
              <Input
                id="amenityName"
                required
                placeholder="e.g. Free High-Speed Wi-Fi"
                maxLength={100}
                value={amenityName}
                onChange={(e) => {
                  setAmenityName(e.target.value);
                  if (amenityFieldError) setAmenityFieldError(null);
                }}
                aria-invalid={!!amenityFieldError}
                disabled={loading}
                className="text-xs"
              />
              <FieldError message={amenityFieldError} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="amenityDesc">Description</Label>
              <Input
                id="amenityDesc"
                placeholder="Optional description"
                maxLength={255}
                value={amenityDescription}
                onChange={(e) => setAmenityDescription(e.target.value)}
                disabled={loading}
                className="text-xs"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAmenityDialogOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={loading}>
                {loading ? "Saving..." : "Add Amenity"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
