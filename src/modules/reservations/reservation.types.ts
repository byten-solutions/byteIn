import { ReservationStatus, AllocationStatus } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import type { CreateCustomerInput } from "../customers/customer.types";

export { ReservationStatus, AllocationStatus };

export interface CheckAvailabilityInput {
  arrivalDate: string | Date;
  departureDate: string | Date;
  propertyId?: string;
  roomCategoryId?: string;
  minCapacity?: number;
  limit?: number;
  search?: string;
}

export interface RoomAllocationInput {
  roomId: string;
  roomCategoryId?: string;
  arrivalDate: string | Date;
  departureDate: string | Date;
  bookedNightlyRate?: number | string | Decimal;
  rateOverrideReason?: string;
  adults?: number;
  children?: number;
}

export interface CreateReservationInput {
  customerId?: string;
  newCustomer?: CreateCustomerInput;
  specialRequests?: string | null;
  allocations: RoomAllocationInput[];
  autoCreateInvoice?: boolean;
}

export interface ReservationFilterOptions {
  search?: string;
  status?: ReservationStatus;
  propertyId?: string;
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface BookedRoomRange {
  roomId: string;
  roomNo: string;
  arrivalDate: string;
  departureDate: string;
}

export interface AvailableRoomResult {
  id: string;
  roomNo: string;
  displayName: string | null;
  capacity: number;
  status: string;
  building: {
    id: string;
    name: string;
  };
  floor: {
    id: string;
    floorNo: number;
    name: string | null;
  };
  category: {
    id: string;
    name: string;
    basePrice: Decimal;
    maxOccupancy: number;
    amenities: {
      amenity: {
        id: string;
        name: string;
      };
    }[];
  };
  effectiveRate: Decimal;
}

export interface CancelReservationInput {
  reason?: string;
}

export interface CancelAllocationInput {
  reason?: string;
}

export interface MarkNoShowInput {
  notes?: string;
}

export interface ExtendStayInput {
  newDepartureDate: string | Date;
  reason?: string;
}

export interface ChangeRoomInput {
  newRoomId: string;
  reason?: string;
}
