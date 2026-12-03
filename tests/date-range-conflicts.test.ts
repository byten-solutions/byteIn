import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { AllocationStatus, ReservationStatus, RoomStatus } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { ReservationService } from "../src/modules/reservations/reservation.service";
import {
  dateRangesOverlap,
  findOverlappingBookedRange,
  getLatestValidCheckoutYmd,
  isDayReservedNight,
} from "../src/lib/date-range-conflicts";

describe("Reservation Date Conflicts & Booked Ranges", () => {
  it("should allow adjacent turnover stays and detect true half-open overlaps", () => {
    const booked = [{ from: "2026-12-10", to: "2026-12-13", roomNo: "101" }];

    // Checkout on Dec 10 when next guest arrives Dec 10 is valid
    assert.equal(dateRangesOverlap("2026-12-08", "2026-12-10", "2026-12-10", "2026-12-13"), false);
    assert.equal(findOverlappingBookedRange("2026-12-08", "2026-12-10", booked), null);

    // Check-in on Dec 13 when previous guest checks out Dec 13 is valid
    assert.equal(dateRangesOverlap("2026-12-13", "2026-12-15", "2026-12-10", "2026-12-13"), false);
    assert.equal(findOverlappingBookedRange("2026-12-13", "2026-12-15", booked), null);

    // Spanning over reserved nights or starting mid-stay conflicts
    assert.equal(findOverlappingBookedRange("2026-12-08", "2026-12-12", booked)?.roomNo, "101");
    assert.equal(findOverlappingBookedRange("2026-12-11", "2026-12-12", booked)?.roomNo, "101");
  });

  it("should mark occupied nights as reserved and cap checkout at earliest subsequent booking", () => {
    const booked = [
      { from: "2026-12-10", to: "2026-12-12" },
      { from: "2026-12-15", to: "2026-12-18" },
    ];

    assert.equal(isDayReservedNight("2026-12-09", booked), false);
    assert.equal(isDayReservedNight("2026-12-10", booked), true);
    assert.equal(isDayReservedNight("2026-12-11", booked), true);
    assert.equal(isDayReservedNight("2026-12-12", booked), false);

    assert.equal(getLatestValidCheckoutYmd("2026-12-07", booked), "2026-12-10");
    assert.equal(getLatestValidCheckoutYmd("2026-12-12", booked), "2026-12-15");
    assert.equal(getLatestValidCheckoutYmd("2026-12-18", booked), null);
  });

  describe("ReservationService.getBookedRangesForRooms", () => {
    let propertyId: string;
    let otherPropertyId: string;
    let roomId: string;
    let customerId: string;

    before(async () => {
      const prop = await prisma.property.create({
        data: { name: "BookedRange Hotel A", status: "ACTIVE" },
      });
      propertyId = prop.id;

      const otherProp = await prisma.property.create({
        data: { name: "BookedRange Hotel B", status: "ACTIVE" },
      });
      otherPropertyId = otherProp.id;

      const bldg = await prisma.building.create({
        data: { propertyId, name: "Tower A" },
      });
      const floor = await prisma.floor.create({
        data: { buildingId: bldg.id, floorNo: 1 },
      });
      const cat = await prisma.roomCategory.create({
        data: { propertyId, name: "Test Range Cat", basePrice: 2000, maxOccupancy: 2 },
      });
      const room = await prisma.room.create({
        data: {
          propertyId,
          buildingId: bldg.id,
          floorId: floor.id,
          roomCategoryId: cat.id,
          roomNo: "BR-101",
          capacity: 2,
          status: RoomStatus.VACANT_CLEAN,
        },
      });
      roomId = room.id;

      const customer = await prisma.customer.create({
        data: { firstName: "Range", lastName: "Guest" },
      });
      customerId = customer.id;

      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) throw new Error("Seeded user required for booking test");

      const activeRes = await prisma.reservation.create({
        data: {
          propertyId,
          reservationNo: `RES-RANGE-ACT-${Date.now()}`,
          customerId,
          status: ReservationStatus.CONFIRMED,
          createdBy: user.id,
        },
      });
      await prisma.reservationRoom.create({
        data: {
          reservationId: activeRes.id,
          roomId,
          roomCategoryId: cat.id,
          arrivalDate: new Date("2026-12-20T00:00:00.000Z"),
          departureDate: new Date("2026-12-23T00:00:00.000Z"),
          bookedNightlyRate: 2000,
          status: AllocationStatus.CONFIRMED,
        },
      });

      const cancelledRes = await prisma.reservation.create({
        data: {
          propertyId,
          reservationNo: `RES-RANGE-CXL-${Date.now()}`,
          customerId,
          status: ReservationStatus.CANCELLED,
          createdBy: user.id,
        },
      });
      await prisma.reservationRoom.create({
        data: {
          reservationId: cancelledRes.id,
          roomId,
          roomCategoryId: cat.id,
          arrivalDate: new Date("2026-12-25T00:00:00.000Z"),
          departureDate: new Date("2026-12-27T00:00:00.000Z"),
          bookedNightlyRate: 2000,
          status: AllocationStatus.CANCELLED,
        },
      });
    });

    after(async () => {
      await prisma.reservationRoom.deleteMany({ where: { roomId } });
      await prisma.reservation.deleteMany({ where: { propertyId } });
      await prisma.customer.deleteMany({ where: { id: customerId } });
      await prisma.room.deleteMany({ where: { propertyId } });
      await prisma.roomCategory.deleteMany({ where: { propertyId } });
      await prisma.floor.deleteMany({ where: { building: { propertyId } } });
      await prisma.building.deleteMany({ where: { propertyId } });
      await prisma.property.deleteMany({ where: { id: { in: [propertyId, otherPropertyId] } } });
    });

    it("returns active booked ranges for selected rooms and excludes cancelled or cross-hotel ranges", async () => {
      const ranges = await ReservationService.getBookedRangesForRooms({
        roomIds: [roomId],
        propertyId,
        fromDate: "2026-12-01",
      });
      assert.equal(ranges.length, 1);
      assert.equal(ranges[0]?.roomId, roomId);
      assert.equal(ranges[0]?.arrivalDate, "2026-12-20");
      assert.equal(ranges[0]?.departureDate, "2026-12-23");

      const wrongHotelRanges = await ReservationService.getBookedRangesForRooms({
        roomIds: [roomId],
        propertyId: otherPropertyId,
        fromDate: "2026-12-01",
      });
      assert.equal(wrongHotelRanges.length, 0);
    });
  });
});
