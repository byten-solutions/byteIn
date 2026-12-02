import { redirect } from "next/navigation";
import { RoleName } from "@prisma/client";
import { getSession } from "@/lib/auth-guard";
import { PropertyService } from "@/modules/properties/property.service";
import { AppShell } from "@/components/app-shell";
import { PropertyManager } from "./property-manager";
import type { PropertyItemDTO } from "./property-types";

export default async function PropertiesPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.mustChangePassword) {
    redirect("/change-password");
  }

  if (
    session.role !== RoleName.SUPER_ADMIN &&
    session.role !== RoleName.ADMIN
  ) {
    redirect("/");
  }

  let rawProperties: Awaited<ReturnType<typeof PropertyService.getProperties>> = [];
  try {
    if (session.role === RoleName.SUPER_ADMIN) {
      rawProperties = await PropertyService.getProperties();
    } else if (session.propertyId) {
      const own = await PropertyService.getPropertyById(session.propertyId);
      if (own) {
        rawProperties = [
          {
            id: own.id,
            name: own.name,
            address: own.address,
            city: own.city,
            state: own.state,
            country: own.country,
            phone: own.phone,
            email: own.email,
            status: own.status,
            createdAt: own.createdAt,
            updatedAt: own.updatedAt,
            buildings: own.buildings,
            _count: own._count,
          },
        ];
      }
    }
  } catch (err) {
    console.error("Failed to fetch properties in PropertiesPage:", err);
  }

  const serializedProperties: PropertyItemDTO[] = rawProperties.map((p) => ({
    id: p.id,
    name: p.name,
    address: p.address,
    city: p.city,
    state: p.state,
    country: p.country,
    phone: p.phone,
    email: p.email,
    status: p.status,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    buildings: p.buildings.map((b) => ({
      id: b.id,
      propertyId: b.propertyId,
      name: b.name,
      description: b.description,
      floors: b.floors.map((f) => ({
        id: f.id,
        buildingId: f.buildingId,
        floorNo: f.floorNo,
        name: f.name,
        _count: {
          rooms: f._count.rooms,
        },
      })),
      _count: {
        rooms: b._count.rooms,
      },
    })),
    _count: {
      rooms: p._count.rooms,
      roomCategories: p._count.roomCategories,
      users: p._count.users,
    },
  }));

  return (
    <AppShell session={session}>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PropertyManager
          session={session}
          initialProperties={serializedProperties}
        />
      </div>
    </AppShell>
  );
}
