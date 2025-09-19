import { randomUUID } from "node:crypto";

export interface CalendarEventInput {
  title: string;
  description: string;
  location: string;
  start: Date;
  end: Date;
  url: string;
}

function formatDateTimeUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\r?\n/g, "\\n");
}

export function createCalendarEvent({
  title,
  description,
  location,
  start,
  end,
  url,
}: CalendarEventInput): string {
  const dtStamp = formatDateTimeUtc(new Date());
  const dtStart = formatDateTimeUtc(start);
  const dtEnd = formatDateTimeUtc(end);
  const uid = `${randomUUID()}@henriks-neon-night`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Henriks Neon Night//RSVP//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(location)}`,
    `URL:${escapeText(url)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return lines.join("\r\n");
}

export function createCalendarEventDataUrl(input: CalendarEventInput): string {
  const ics = createCalendarEvent(input);
  const encoded = encodeURIComponent(ics);
  return `data:text/calendar;charset=utf-8,${encoded}`;
}
