export type Booking = {
  id: string;
  salonId: string;
  salon: string;
  service: string;
  date: string;
  time: string;
  price: number;
  duration: number;
  createdAt: string;
};

export const demoSlots = [
  "09:00",
  "10:00",
  "11:30",
  "13:00",
  "14:30",
  "16:00",
  "17:30",
];

export function asDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (name: string) => parts.find((p) => p.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function calendarDays(now: Date, count: number): string[] {
  const first = new Date(asDate(now) + "T12:00:00Z");
  return Array.from({ length: count }, (_, i) =>
    new Date(first.getTime() + i * 86400000).toISOString().slice(0, 10),
  );
}

// Interpret the displayed appointment in Bulgaria, regardless of the device zone.
export function sofiaInstant(date: string, time: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || minutes(time) === null)
    return new Date(NaN);
  const target = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(target)) return new Date(NaN);
  if (new Date(target).toISOString().slice(0, 10) !== date)
    return new Date(NaN);
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let candidate = target;
  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(candidate));
    const part = (name: string) => parts.find((p) => p.type === name)?.value;
    const local = Date.parse(
      `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:00Z`,
    );
    if (local === target) return new Date(candidate);
    candidate += target - local;
  }
  return new Date(NaN);
}

function minutes(time: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  return hours < 24 && mins < 60 ? hours * 60 + mins : null;
}

export function availableSlots(options: {
  salonId: string;
  hours: string;
  date: string;
  duration: number;
  bookings: Booking[];
  now: Date;
}): string[] {
  const { salonId, hours, date, duration, bookings, now } = options;
  const [opening, closing] = hours.split(/\s*[–-]\s*/);
  const open = minutes(opening || "");
  const close = minutes(closing || "");
  if (open === null || close === null || close <= open || duration <= 0)
    return [];
  return demoSlots.filter((slot) => {
    const start = minutes(slot)!;
    const at = sofiaInstant(date, slot).getTime();
    if (
      !Number.isFinite(at) ||
      at <= now.getTime() ||
      start < open ||
      start + duration > close
    )
      return false;
    return !bookings.some((booking) => {
      if (booking.salonId !== salonId || booking.date !== date) return false;
      const bookedStart = minutes(booking.time);
      return (
        bookedStart !== null &&
        start < bookedStart + booking.duration &&
        bookedStart < start + duration
      );
    });
  });
}
