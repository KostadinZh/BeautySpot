import { describe, expect, it } from "vitest";
import { asDate, availableSlots, type Booking } from "../src/booking";

const now = new Date(2026, 11, 24, 10, 15);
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
  it("uses the local date", () => {
    expect(asDate(new Date(2026, 0, 3, 23, 45))).toBe("2026-01-03");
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
