"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Layers,
  Plus,
  BedDouble,
  Users,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusBadge } from "@/components/ui-kit/status-badge";
import { FieldError, FormErrorBanner } from "@/components/ui-kit/field-error";
import { parseApiFormError } from "@/lib/form-errors";
import type { PropertyItemDTO } from "./property-types";

interface PropertyStructureSheetProps {
  property: PropertyItemDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSuperAdmin: boolean;
  onStructureUpdated: () => Promise<void> | void;
}

export function PropertyStructureSheet({
  property,
  open,
  onOpenChange,
  isSuperAdmin,
  onStructureUpdated,
}: PropertyStructureSheetProps) {
  const [isAddingBuilding, setIsAddingBuilding] = React.useState(false);
  const [buildingName, setBuildingName] = React.useState("");
  const [buildingDesc, setBuildingDesc] = React.useState("");
  const [buildingFieldError, setBuildingFieldError] = React.useState<string | null>(null);
  const [buildingFormError, setBuildingFormError] = React.useState<string | null>(null);
  const [savingBuilding, setSavingBuilding] = React.useState(false);

  const [addingFloorBuildingId, setAddingFloorBuildingId] = React.useState<string | null>(null);
  const [floorNo, setFloorNo] = React.useState("1");
  const [floorName, setFloorName] = React.useState("");
  const [floorFieldError, setFloorFieldError] = React.useState<string | null>(null);
  const [floorFormError, setFloorFormError] = React.useState<string | null>(null);
  const [savingFloor, setSavingFloor] = React.useState(false);

  const handleSheetOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setIsAddingBuilding(false);
      setAddingFloorBuildingId(null);
      setBuildingName("");
      setBuildingDesc("");
      setBuildingFieldError(null);
      setBuildingFormError(null);
      setFloorName("");
      setFloorFieldError(null);
      setFloorFormError(null);
    }
    onOpenChange(nextOpen);
  };

  if (!property) {
    return null;
  }

  const totalFloors = property.buildings.reduce((acc, b) => acc + b.floors.length, 0);

  const handleAddBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setBuildingFormError(null);
    if (!buildingName.trim()) {
      setBuildingFieldError("Building name is required.");
      return;
    }
    setBuildingFieldError(null);

    setSavingBuilding(true);
    try {
      const res = await fetch(`/api/properties/${property.id}/buildings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: buildingName.trim(),
          description: buildingDesc.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(json, "Failed to add building.");
        if (parsed.fieldErrors.name) {
          setBuildingFieldError(parsed.fieldErrors.name);
        } else {
          setBuildingFormError(parsed.message);
        }
        return;
      }

      toast.success(`Building "${buildingName.trim()}" added.`);
      setBuildingName("");
      setBuildingDesc("");
      setIsAddingBuilding(false);
      await onStructureUpdated();
    } catch (err: unknown) {
      setBuildingFormError(err instanceof Error ? err.message : "Failed to add building.");
    } finally {
      setSavingBuilding(false);
    }
  };

  const openAddFloor = (buildingId: string, existingFloorNos: number[]) => {
    const nextFloorNo =
      existingFloorNos.length > 0 ? Math.max(...existingFloorNos) + 1 : 1;
    setAddingFloorBuildingId(buildingId);
    setFloorNo(String(nextFloorNo));
    setFloorName(`Floor ${nextFloorNo}`);
    setFloorFieldError(null);
    setFloorFormError(null);
  };

  const handleAddFloor = async (e: React.FormEvent, buildingId: string) => {
    e.preventDefault();
    setFloorFormError(null);
    const parsedFloorNo = Number(floorNo);
    if (!floorNo.trim() || !Number.isInteger(parsedFloorNo)) {
      setFloorFieldError("Floor number must be a valid integer.");
      return;
    }
    setFloorFieldError(null);

    setSavingFloor(true);
    try {
      const res = await fetch(`/api/buildings/${buildingId}/floors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          floorNo: parsedFloorNo,
          name: floorName.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const parsed = parseApiFormError(json, "Failed to add floor.");
        if (parsed.fieldErrors.floorNo) {
          setFloorFieldError(parsed.fieldErrors.floorNo);
        } else {
          setFloorFormError(parsed.message);
        }
        return;
      }

      toast.success(`Floor ${parsedFloorNo} added.`);
      setAddingFloorBuildingId(null);
      setFloorName("");
      await onStructureUpdated();
    } catch (err: unknown) {
      setFloorFormError(err instanceof Error ? err.message : "Failed to add floor.");
    } finally {
      setSavingFloor(false);
    }
  };

  const locationLine = [property.city, property.state, property.country]
    .filter(Boolean)
    .join(", ");

  return (
    <Sheet open={open} onOpenChange={handleSheetOpenChange}>
      <SheetContent side="right" className="w-full data-[side=right]:sm:max-w-lg p-0 gap-0">
        <SheetHeader className="p-5 border-b border-border/80 space-y-2">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <SheetTitle className="text-lg font-bold tracking-tight truncate">
                  {property.name}
                </SheetTitle>
                <StatusBadge status={property.status} size="sm" />
              </div>
              <SheetDescription className="text-xs">
                {locationLine || property.address || "Physical structure & floor hierarchy"}
              </SheetDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
            <span>
              <strong className="font-mono font-bold text-foreground tabular-nums">
                {property.buildings.length}
              </strong>{" "}
              {property.buildings.length === 1 ? "building" : "buildings"}
            </span>
            <span aria-hidden="true" className="text-muted-foreground/40">·</span>
            <span>
              <strong className="font-mono font-bold text-foreground tabular-nums">
                {totalFloors}
              </strong>{" "}
              {totalFloors === 1 ? "floor" : "floors"}
            </span>
            <span aria-hidden="true" className="text-muted-foreground/40">·</span>
            <span>
              <strong className="font-mono font-bold text-foreground tabular-nums">
                {property._count.rooms}
              </strong>{" "}
              {property._count.rooms === 1 ? "room" : "rooms"}
            </span>
            <span aria-hidden="true" className="text-muted-foreground/40">·</span>
            <span>
              <strong className="font-mono font-bold text-foreground tabular-nums">
                {property._count.users}
              </strong>{" "}
              staff
            </span>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Buildings & Floors
            </h3>
            {!isAddingBuilding && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddingBuilding(true)}
                className="h-8 text-xs gap-1.5"
              >
                <Plus className="size-3.5" />
                Add Building
              </Button>
            )}
          </div>

          {isAddingBuilding && (
            <form
              onSubmit={handleAddBuilding}
              noValidate
              className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-3"
            >
              <FormErrorBanner message={buildingFormError} />
              <div className="space-y-1.5">
                <Label htmlFor="new-building-name" className="text-xs">
                  Building / Wing Name *
                </Label>
                <Input
                  id="new-building-name"
                  required
                  maxLength={100}
                  value={buildingName}
                  onChange={(e) => {
                    setBuildingName(e.target.value);
                    if (buildingFieldError) setBuildingFieldError(null);
                  }}
                  aria-invalid={!!buildingFieldError}
                  placeholder="e.g. Main Tower, East Wing"
                  className="h-8 text-xs bg-background"
                />
                <FieldError message={buildingFieldError} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-building-desc" className="text-xs">
                  Description (Optional)
                </Label>
                <Input
                  id="new-building-desc"
                  maxLength={255}
                  value={buildingDesc}
                  onChange={(e) => setBuildingDesc(e.target.value)}
                  placeholder="e.g. Primary guest rooms & suites"
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsAddingBuilding(false);
                    setBuildingName("");
                    setBuildingDesc("");
                  }}
                  disabled={savingBuilding}
                  className="h-7 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingBuilding}
                  className="h-7 text-xs"
                >
                  {savingBuilding && <Loader2 className="size-3 mr-1.5 animate-spin" />}
                  Save Building
                </Button>
              </div>
            </form>
          )}

          {property.buildings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-6 text-center space-y-2">
              <Layers className="size-6 mx-auto text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">No buildings configured</p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Add at least one building and floor before creating physical rooms for this hotel.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {property.buildings.map((building) => {
                const isAddingFloorHere = addingFloorBuildingId === building.id;
                return (
                  <div
                    key={building.id}
                    className="rounded-xl border border-border/80 bg-card p-3.5 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Building2 className="size-3.5 text-primary shrink-0" />
                          <span className="font-semibold text-sm text-foreground truncate">
                            {building.name}
                          </span>
                        </div>
                        {building.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                            {building.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] px-1.5 py-0 border-border/70 bg-muted/30"
                        >
                          {building._count.rooms}{" "}
                          {building._count.rooms === 1 ? "room" : "rooms"}
                        </Badge>
                        {!isAddingFloorHere && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              openAddFloor(
                                building.id,
                                building.floors.map((f) => f.floorNo)
                              )
                            }
                            className="h-7 px-2 text-xs text-primary hover:text-primary"
                          >
                            <Plus className="size-3 mr-1" />
                            Floor
                          </Button>
                        )}
                      </div>
                    </div>

                    {isAddingFloorHere && (
                      <form
                        onSubmit={(e) => handleAddFloor(e, building.id)}
                        noValidate
                        className="rounded-lg border border-border/70 bg-muted/30 p-2.5 space-y-2.5"
                      >
                        <FormErrorBanner message={floorFormError} />
                        <div className="grid grid-cols-3 gap-2">
                          <div className="space-y-1">
                            <Label htmlFor={`floor-no-${building.id}`} className="text-[11px]">
                              Floor # *
                            </Label>
                            <Input
                              id={`floor-no-${building.id}`}
                              type="number"
                              required
                              value={floorNo}
                              onChange={(e) => {
                                setFloorNo(e.target.value);
                                if (floorFieldError) setFloorFieldError(null);
                              }}
                              aria-invalid={!!floorFieldError}
                              className="h-8 text-xs font-mono bg-background"
                            />
                            <FieldError message={floorFieldError} />
                          </div>
                          <div className="col-span-2 space-y-1">
                            <Label htmlFor={`floor-name-${building.id}`} className="text-[11px]">
                              Floor Label
                            </Label>
                            <Input
                              id={`floor-name-${building.id}`}
                              maxLength={100}
                              value={floorName}
                              onChange={(e) => setFloorName(e.target.value)}
                              placeholder="e.g. Ground Floor"
                              className="h-8 text-xs bg-background"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAddingFloorBuildingId(null)}
                            disabled={savingFloor}
                            className="h-7 text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={savingFloor}
                            className="h-7 text-xs"
                          >
                            {savingFloor && <Loader2 className="size-3 mr-1 animate-spin" />}
                            Add Floor
                          </Button>
                        </div>
                      </form>
                    )}

                    {building.floors.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic">
                        No floors added yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {building.floors.map((floor) => (
                          <div
                            key={floor.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/30 px-2.5 py-1 text-xs"
                          >
                            <span className="font-mono font-semibold text-foreground tabular-nums">
                              F{floor.floorNo}
                            </span>
                            {floor.name && (
                              <span className="text-muted-foreground truncate max-w-[120px]">
                                · {floor.name}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-muted-foreground/70 tabular-nums">
                              ({floor._count.rooms})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <SheetFooter className="p-4 border-t border-border/80 bg-muted/20 flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/rooms?propertyId=${property.id}`}>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                <BedDouble className="size-3.5" />
                Rooms
              </Button>
            </Link>
            <Link href={`/users?propertyId=${property.id}`}>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                <Users className="size-3.5" />
                Staff
              </Button>
            </Link>
          </div>

          {isSuperAdmin && (
            <Link href={`/?propertyId=${property.id}`}>
              <Button size="sm" className="h-8 text-xs gap-1.5">
                Inspect Hotel
                <ArrowUpRight className="size-3.5" />
              </Button>
            </Link>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
