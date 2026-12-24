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
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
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
    const at = new Date(`${date}T${slot}:00`).getTime();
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
