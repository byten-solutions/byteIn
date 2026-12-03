import { NextRequest, NextResponse } from "next/server";
import { requireAuth, requireHotelContext } from "@/lib/auth-guard";
import { ReservationService } from "@/modules/reservations/reservation.service";
import { checkAvailabilitySchema } from "@/modules/reservations/reservation.validation";
import { handleApiError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(undefined, req);
    const searchParams = req.nextUrl.searchParams;

    const roomIdsParam = searchParams.get("roomIds");
    const requestedPropertyId = searchParams.get("propertyId") || undefined;
    const effectivePropertyId = requireHotelContext(session, requestedPropertyId, {
      allowSuperAdminGlobal: true,
    });

    if (roomIdsParam !== null) {
      const roomIds = roomIdsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      const fromParam = searchParams.get("from") || undefined;
      if (fromParam && !/^\d{4}-\d{2}-\d{2}$/.test(fromParam)) {
        return NextResponse.json(
          { error: "Invalid from date format. Expected YYYY-MM-DD" },
          { status: 400 }
        );
      }

      const bookedRanges = await ReservationService.getBookedRangesForRooms({
        roomIds,
        propertyId: effectivePropertyId || undefined,
        fromDate: fromParam,
      });

      return NextResponse.json({
        success: true,
        bookedRanges,
      });
    }

    const arrivalDate = searchParams.get("arrivalDate");
    const departureDate = searchParams.get("departureDate");
    const roomCategoryId = searchParams.get("roomCategoryId") || undefined;
    const minCapacity = searchParams.get("minCapacity") || undefined;
    const limitParam = searchParams.get("limit") || undefined;
    const search = searchParams.get("search") || undefined;

    if (!arrivalDate || !departureDate) {
      return NextResponse.json(
        { error: "Both arrivalDate and departureDate query parameters are required" },
        { status: 400 }
      );
    }

    const validated = checkAvailabilitySchema.parse({
      arrivalDate,
      departureDate,
      propertyId: effectivePropertyId || undefined,
      roomCategoryId,
      minCapacity,
      limit: limitParam,
      search,
    });

    const rooms = await ReservationService.checkAvailability(validated);

    return NextResponse.json({
      success: true,
      count: rooms.length,
      rooms,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
