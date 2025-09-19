import type { RsvpPayload, RsvpStatus } from "./types";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export interface ValidatedRsvpPayload {
  payload: RsvpPayload;
  normalizedName: string;
}

const STATUS_VALUES: ReadonlySet<RsvpStatus> = new Set(["yes", "no"]);

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateRsvpPayload(input: unknown): ValidatedRsvpPayload {
  if (!input || typeof input !== "object") {
    throw new ValidationError("Ungültige Daten – bitte Formular erneut absenden.");
  }

  const data = input as Record<string, unknown>;
  const nameValue = typeof data.name === "string" ? data.name : "";
  const normalizedName = normalizeName(nameValue);

  if (!normalizedName) {
    throw new ValidationError("Bitte gib deinen Namen an.");
  }

  const statusValue = data.status;
  if (typeof statusValue !== "string" || !STATUS_VALUES.has(statusValue as RsvpStatus)) {
    throw new ValidationError("Bitte wähle eine gültige Antwort aus.");
  }

  const status = statusValue as RsvpStatus;
  const adultsRaw = Number.parseInt(String(data.adults ?? 0), 10);
  const childrenRaw = Number.parseInt(String(data.children ?? 0), 10);

  if (!Number.isFinite(adultsRaw) || adultsRaw < 0) {
    throw new ValidationError("Die Anzahl der Erwachsenen muss eine positive Zahl sein.");
  }
  if (!Number.isFinite(childrenRaw) || childrenRaw < 0) {
    throw new ValidationError("Die Anzahl der Kinder muss eine positive Zahl sein.");
  }

  const adults = Number.isInteger(adultsRaw) ? adultsRaw : Math.floor(adultsRaw);
  const children = Number.isInteger(childrenRaw) ? childrenRaw : Math.floor(childrenRaw);

  if (status === "yes" && adults + children < 1) {
    throw new ValidationError("Sag uns bitte, mit wie vielen Personen ihr kommt.");
  }

  const sanitizedPayload: RsvpPayload = {
    name: nameValue.trim(),
    status,
    adults: status === "yes" ? adults : 0,
    children: status === "yes" ? children : 0,
  };

  return {
    payload: sanitizedPayload,
    normalizedName,
  };
}
