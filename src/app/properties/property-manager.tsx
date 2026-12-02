"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Search,
  Pencil,
  Layers,
  Power,
  ArrowUpRight,
  RotateCcw,
  Users,
  Phone,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import { RoleName } from "@prisma/client";
import type { SessionPayload } from "@/modules/auth/auth.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui-kit/status-badge";
import { EmptyState } from "@/components/ui-kit/empty-state";
import { RowActionsMenu, type ActionItem } from "@/components/ui-kit/row-actions-menu";
import { PropertyFormDialog } from "./property-form-dialog";
import { PropertyStructureSheet } from "./property-structure-sheet";
import type { PropertyItemDTO } from "./property-types";

interface PropertyManagerProps {
  session: SessionPayload;
  initialProperties: PropertyItemDTO[];
}

function formatLocation(prop: PropertyItemDTO): string {
  const parts = [prop.city, prop.state, prop.country].filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  if (prop.address) return prop.address;
  return "Location not set";
}

export function PropertyManager({
  session,
  initialProperties,
}: PropertyManagerProps) {
  const router = useRouter();
  const isSuperAdmin = session.role === RoleName.SUPER_ADMIN;

  const [properties, setProperties] = React.useState<PropertyItemDTO[]>(initialProperties);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingProperty, setEditingProperty] = React.useState<PropertyItemDTO | null>(null);
  const [structurePropertyId, setStructurePropertyId] = React.useState<string | null>(null);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const refreshProperties = React.useCallback(async () => {
    try {
      const res = await fetch("/api/properties", { cache: "no-store" });
      const json = (await res.json()) as {
        success?: boolean;
        properties?: PropertyItemDTO[];
      };
      if (res.ok && json.success && Array.isArray(json.properties)) {
        setProperties(json.properties);
      }
    } catch (err) {
      console.error("Failed to refresh properties:", err);
    }
    router.refresh();
  }, [router]);

  const filteredProperties = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.city?.toLowerCase().includes(q) ?? false) ||
        (p.state?.toLowerCase().includes(q) ?? false) ||
        (p.country?.toLowerCase().includes(q) ?? false) ||
        (p.email?.toLowerCase().includes(q) ?? false) ||
        (p.phone?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [properties, search, statusFilter]);

  const stats = React.useMemo(() => {
    let active = 0;
    let inactive = 0;
    let buildings = 0;
    let rooms = 0;
    for (const p of properties) {
      if (p.status === "ACTIVE") active++;
      else inactive++;
      buildings += p.buildings.length;
      rooms += p._count.rooms;
    }
    return {
      total: properties.length,
      active,
      inactive,
      buildings,
      rooms,
    };
  }, [properties]);

  const structureProperty = React.useMemo(
    () => properties.find((p) => p.id === structurePropertyId) ?? null,
    [properties, structurePropertyId]
  );

  const openCreate = () => {
    setEditingProperty(null);
    setFormOpen(true);
  };

  const openEdit = (prop: PropertyItemDTO) => {
    setEditingProperty(prop);
    setFormOpen(true);
  };

  const handleToggleStatus = async (prop: PropertyItemDTO) => {
    if (!isSuperAdmin) return;
    const nextStatus = prop.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setTogglingId(prop.id);
    try {
      const res = await fetch(`/api/properties/${prop.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to update hotel status");
      }

      toast.success(
        nextStatus === "ACTIVE"
          ? `${prop.name} is now active.`
          : `${prop.name} marked inactive.`
      );
      await refreshProperties();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  const hasFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  const buildRowActions = (prop: PropertyItemDTO): ActionItem[] => {
    const isActive = prop.status === "ACTIVE";
    const items: ActionItem[] = [
      {
        label: "Buildings & Floors",
        icon: <Layers className="size-3.5" />,
        onClick: () => setStructurePropertyId(prop.id),
      },
      {
        label: "Edit Hotel",
        icon: <Pencil className="size-3.5" />,
        onClick: () => openEdit(prop),
      },
      {
        label: "Manage Staff",
        icon: <Users className="size-3.5" />,
        onClick: () => router.push(`/users?propertyId=${prop.id}`),
      },
    ];

    if (isSuperAdmin) {
      items.push(
        {
          label: "Inspect Dashboard",
          icon: <ArrowUpRight className="size-3.5" />,
          onClick: () => router.push(`/?propertyId=${prop.id}`),
        },
        {
          label: isActive ? "Mark Inactive" : "Activate Hotel",
          icon: <Power className="size-3.5" />,
          disabled: togglingId === prop.id,
          variant: isActive ? "destructive" : "default",
          onClick: () => {
            void handleToggleStatus(prop);
          },
        }
      );
    }

    return items;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hotels & Properties
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isSuperAdmin
              ? "Manage hotel portfolio, physical building & floor hierarchy, and operational status."
              : `Manage property details, buildings, and floor setup for ${
                  session.property?.name || "your hotel"
                }.`}
          </p>
        </div>

        {isSuperAdmin && (
          <Button onClick={openCreate} className="gap-2 shadow-xs self-start sm:self-auto">
            <Plus className="size-4" />
            <span>Add Hotel</span>
          </Button>
        )}
      </div>

      {/* Inline Stat Summary Row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground">
        <span className="whitespace-nowrap">
          <strong className="font-bold font-mono text-foreground tabular-nums">
            {stats.total}
          </strong>{" "}
          {stats.total === 1 ? "hotel" : "hotels"}
        </span>
        <span className="whitespace-nowrap">
          <strong className="font-bold font-mono text-foreground tabular-nums">
            {stats.active}
          </strong>{" "}
          active
        </span>
        <span className="whitespace-nowrap">
          <strong className="font-bold font-mono text-foreground tabular-nums">
            {stats.inactive}
          </strong>{" "}
          inactive
        </span>
        <span className="whitespace-nowrap">
          <strong className="font-bold font-mono text-foreground tabular-nums">
            {stats.buildings}
          </strong>{" "}
          {stats.buildings === 1 ? "building" : "buildings"}
        </span>
        <span className="whitespace-nowrap">
          <strong className="font-bold font-mono text-foreground tabular-nums">
            {stats.rooms}
          </strong>{" "}
          {stats.rooms === 1 ? "room" : "rooms"}
        </span>
      </div>

      {/* Hotels Directory Card */}
      {properties.length === 0 ? (
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="No hotels configured"
          description="Register your first hotel property to set up buildings, floors, room inventory, and assign staff."
          action={
            isSuperAdmin ? (
              <Button onClick={openCreate} size="sm" className="gap-1.5">
                <Plus className="size-4" />
                Add First Hotel
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="p-0 gap-0 border border-border/80 shadow-2xs overflow-hidden">
          {/* Toolbar */}
          <div className="p-3 sm:p-4 border-b border-border/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-card">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by hotel name, city, or email..."
                maxLength={100}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by hotel status"
                className="h-9 w-full sm:w-auto sm:min-w-[136px] rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                  }}
                  className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground shrink-0"
                >
                  <RotateCcw className="size-3.5 mr-1" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {filteredProperties.length === 0 ? (
            <div className="py-12 px-4 text-center text-muted-foreground">
              <Building2 className="size-8 mx-auto mb-2 text-muted-foreground/40" />
              <p className="font-medium text-foreground">No matching hotels found</p>
              <p className="text-xs text-muted-foreground mt-1">
                Try clearing your search or status filter.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/80 bg-muted/40 text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 pl-4 pr-2.5">Hotel</th>
                      <th className="py-3 px-2.5 hidden xl:table-cell">Contact</th>
                      <th className="py-3 px-2.5">Structure</th>
                      <th className="py-3 px-2.5 text-center">Staff</th>
                      <th className="py-3 px-2.5">Status</th>
                      <th className="py-3 pl-2 pr-4 text-right w-12">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-sm">
                    {filteredProperties.map((prop) => {
                      const floorCount = prop.buildings.reduce(
                        (acc, b) => acc + b.floors.length,
                        0
                      );

                      return (
                        <tr
                          key={prop.id}
                          className="hover:bg-muted/30 transition-colors group"
                        >
                          {/* Hotel Name & Location */}
                          <td className="py-3.5 pl-4 pr-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="size-8 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary border border-primary/20">
                                <Building2 className="size-4" />
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setStructurePropertyId(prop.id)}
                                  className="font-semibold text-foreground hover:text-primary transition-colors text-left truncate block max-w-[200px] lg:max-w-[240px] xl:max-w-[215px] 2xl:max-w-[290px]"
                                  title={prop.name}
                                >
                                  {prop.name}
                                </button>
                                <p className="text-xs text-muted-foreground truncate max-w-[200px] lg:max-w-[240px] xl:max-w-[215px] 2xl:max-w-[290px]">
                                  {formatLocation(prop)}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Contact */}
                          <td className="py-3.5 px-2.5 text-xs hidden xl:table-cell">
                            {prop.phone || prop.email ? (
                              <div className="space-y-0.5">
                                {prop.phone && (
                                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-foreground tabular-nums whitespace-nowrap">
                                    <Phone className="size-3 text-muted-foreground shrink-0" />
                                    <span>{prop.phone}</span>
                                  </div>
                                )}
                                {prop.email && (
                                  <div
                                    className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground truncate max-w-[155px] 2xl:max-w-[210px]"
                                    title={prop.email}
                                  >
                                    <Mail className="size-3 text-muted-foreground shrink-0" />
                                    <span className="truncate">{prop.email}</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground italic">No contact set</span>
                            )}
                          </td>

                          {/* Structure */}
                          <td className="py-3.5 px-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setStructurePropertyId(prop.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/30 hover:border-primary/40 hover:bg-muted/60 px-2 py-1 text-[11px] transition-colors whitespace-nowrap"
                              title="Manage buildings and floors"
                            >
                              <Layers className="size-3 text-primary shrink-0" />
                              <span className="font-mono tabular-nums text-foreground font-medium">
                                {prop.buildings.length} bldg · {floorCount} flr · {prop._count.rooms} rm
                              </span>
                            </button>
                          </td>

                          {/* Staff */}
                          <td className="py-3.5 px-2.5 text-center whitespace-nowrap">
                            <Link
                              href={`/users?propertyId=${prop.id}`}
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground hover:text-primary tabular-nums transition-colors"
                              title="View staff for this hotel"
                            >
                              <Users className="size-3.5 text-muted-foreground" />
                              <span>{prop._count.users}</span>
                            </Link>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-2.5 whitespace-nowrap">
                            <StatusBadge status={prop.status} size="sm" />
                          </td>

                          {/* Actions (3-dot menu) */}
                          <td className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">
                            <RowActionsMenu
                              items={buildRowActions(prop)}
                              className="w-48"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-border/60">
                {filteredProperties.map((prop) => {
                  const floorCount = prop.buildings.reduce(
                    (acc, b) => acc + b.floors.length,
                    0
                  );
                  return (
                    <div key={prop.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="size-8 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary border border-primary/20 mt-0.5">
                            <Building2 className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setStructurePropertyId(prop.id)}
                              className="font-semibold text-sm text-foreground hover:text-primary leading-snug text-left"
                            >
                              {prop.name}
                            </button>
                            <p className="text-xs text-muted-foreground truncate">
                              {formatLocation(prop)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <StatusBadge status={prop.status} size="sm" />
                          <RowActionsMenu
                            items={buildRowActions(prop)}
                            className="w-48"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setStructurePropertyId(prop.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/30 px-2.5 py-1 font-mono tabular-nums text-foreground font-medium"
                        >
                          <Layers className="size-3 text-primary shrink-0" />
                          <span>
                            {prop.buildings.length} bldg · {floorCount} flr · {prop._count.rooms} rm
                          </span>
                        </button>

                        <Link
                          href={`/users?propertyId=${prop.id}`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-primary tabular-nums"
                        >
                          <Users className="size-3.5" />
                          <span>{prop._count.users} staff</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Create / Edit Hotel Dialog */}
      <PropertyFormDialog
        key={`${editingProperty?.id ?? "new"}-${formOpen ? "open" : "closed"}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingProperty={editingProperty}
        canEditStatus={isSuperAdmin}
        onSuccess={refreshProperties}
      />

      {/* Buildings & Floors Slide-Over Sheet */}
      <PropertyStructureSheet
        key={structureProperty?.id ?? "none"}
        property={structureProperty}
        open={structureProperty !== null}
        onOpenChange={(open) => {
          if (!open) setStructurePropertyId(null);
        }}
        isSuperAdmin={isSuperAdmin}
        onStructureUpdated={refreshProperties}
      />
    </div>
  );
}
