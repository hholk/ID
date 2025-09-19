export type RsvpStatus = "yes" | "no";

export interface RsvpPayload {
  name: string;
  adults: number;
  children: number;
  status: RsvpStatus;
}

export interface RsvpEntry extends RsvpPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface RsvpTotals {
  confirmedAdults: number;
  confirmedChildren: number;
  confirmedGuests: number;
  declinedResponses: number;
}

export interface RsvpListResponse {
  entries: RsvpEntry[];
  totals: RsvpTotals;
}
