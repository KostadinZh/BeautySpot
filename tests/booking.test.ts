import { describe, expect, it } from "vitest";
import {
  asDate,
  availableSlots,
  calendarDays,
  sofiaInstant,
  type Booking,
} from "../src/booking";

const now = new Date("2026-12-24T08:15:00Z");
const options = {
  salonId: "salon-a",
  hours: "09:00 – 18:00",
  date: "2026-12-24",
  duration: 60,
  bookings: [] as Booking[],
  now,
};
const booking: Booking = {
  id: "one",
  salonId: "salon-a",
  salon: "Салон",
  service: "Услуга",
  date: "2026-12-24",
  time: "11:30",
  duration: 120,
  price: 20,
  createdAt: "2026-12-23T12:00:00Z",
};

describe("local demo availability", () => {
  it("uses the Sofia date regardless of the device zone", () => {
    expect(asDate(new Date("2026-01-03T22:15:00Z"))).toBe("2026-01-04");
    expect(calendarDays(new Date("2026-03-28T22:15:00Z"), 3)).toEqual([
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
    ]);
  });
  it("converts Bulgarian appointment times across daylight saving changes", () => {
    expect(sofiaInstant("2026-01-03", "10:00").toISOString()).toBe(
      "2026-01-03T08:00:00.000Z",
    );
    expect(sofiaInstant("2026-07-03", "10:00").toISOString()).toBe(
      "2026-07-03T07:00:00.000Z",
    );
    expect(Number.isNaN(sofiaInstant("2026-03-29", "03:30").getTime())).toBe(
      true,
    );
    expect(Number.isNaN(sofiaInstant("2026-02-31", "10:00").getTime())).toBe(
      true,
    );
  });
  it("removes times that have already passed", () => {
    expect(availableSlots(options)).toEqual(
      ["11:30", "13:00", "14:30", "16:00", "17:30"].filter(
        (slot) => slot !== "17:30",
      ),
    );
  });
  it("requires the whole service to fit opening hours", () => {
    expect(
      availableSlots({
        ...options,
        date: "2026-12-25",
        hours: "10:00 – 13:00",
        duration: 90,
      }),
    ).toEqual(["10:00", "11:30"]);
  });
  it("excludes overlapping bookings for the same salon and date", () => {
    expect(availableSlots({ ...options, bookings: [booking] })).toEqual([
      "14:30",
      "16:00",
    ]);
    expect(
      availableSlots({
        ...options,
        bookings: [{ ...booking, salonId: "salon-b" }],
      }),
    ).toEqual(availableSlots(options));
    expect(
      availableSlots({
        ...options,
        bookings: [{ ...booking, date: "2026-12-25" }],
      }),
    ).toEqual(availableSlots(options));
  });
  it("allows adjacent appointments", () => {
    expect(
      availableSlots({
        ...options,
        date: "2026-12-25",
        bookings: [
          { ...booking, date: "2026-12-25", time: "10:00", duration: 90 },
        ],
      }),
    ).toContain("11:30");
  });
  it("handles invalid schedules and past dates", () => {
    expect(availableSlots({ ...options, hours: "Не е зададено" })).toEqual([]);
    expect(availableSlots({ ...options, hours: "18:00 – 09:00" })).toEqual([]);
    expect(availableSlots({ ...options, date: "2026-12-23" })).toEqual([]);
    expect(availableSlots({ ...options, duration: 0 })).toEqual([]);
  });
});
