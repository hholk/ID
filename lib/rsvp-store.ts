import { kv } from "@vercel/kv";
import { randomUUID } from "crypto";
import type { RsvpEntry, RsvpListResponse, RsvpTotals } from "./types";
import type { ValidatedRsvpPayload } from "./validation";

const RSVP_ENTRY_PREFIX = "rsvp:entry:";
const RSVP_INDEX_KEY = "rsvp:index";
const RSVP_NAME_INDEX_KEY = "rsvp:names";

interface MemoryStore {
  entries: Map<string, RsvpEntry>;
  nameIndex: Map<string, string>;
}

const memoryStoreSymbol = Symbol.for("henrik.party.rsvp-store");

type GlobalWithStore = typeof globalThis & {
  [memoryStoreSymbol]?: MemoryStore;
};

function getMemoryStore(): MemoryStore {
  const globalWithStore = globalThis as GlobalWithStore;
  if (!globalWithStore[memoryStoreSymbol]) {
    globalWithStore[memoryStoreSymbol] = {
      entries: new Map<string, RsvpEntry>(),
      nameIndex: new Map<string, string>(),
    };
  }
  return globalWithStore[memoryStoreSymbol]!;
}

function isKvConfigured(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

export function computeTotals(entries: RsvpEntry[]): RsvpTotals {
  return entries.reduce<RsvpTotals>(
    (totals, entry) => {
      if (entry.status === "yes") {
        totals.confirmedAdults += entry.adults;
        totals.confirmedChildren += entry.children;
        totals.confirmedGuests += entry.adults + entry.children;
      } else {
        totals.declinedResponses += 1;
      }
      return totals;
    },
    { confirmedAdults: 0, confirmedChildren: 0, confirmedGuests: 0, declinedResponses: 0 },
  );
}

export async function saveRsvp({ payload, normalizedName }: ValidatedRsvpPayload): Promise<RsvpEntry> {
  if (isKvConfigured()) {
    return saveRsvpWithKv({ payload, normalizedName });
  }
  return saveRsvpInMemory({ payload, normalizedName });
}

async function saveRsvpWithKv({
  payload,
  normalizedName,
}: ValidatedRsvpPayload): Promise<RsvpEntry> {
  const existingId = await kv.hget<string>(RSVP_NAME_INDEX_KEY, normalizedName);
  const now = new Date().toISOString();
  const id = existingId ?? randomUUID();
  let createdAt = now;

  if (existingId) {
    const existingEntry = await kv.get<RsvpEntry>(RSVP_ENTRY_PREFIX + existingId);
    if (existingEntry) {
      createdAt = existingEntry.createdAt;
    }
  }

  const entry: RsvpEntry = {
    ...payload,
    id,
    createdAt,
    updatedAt: now,
  };

  await kv.set(RSVP_ENTRY_PREFIX + id, entry);
  await kv.zadd(RSVP_INDEX_KEY, { score: new Date(createdAt).getTime(), member: id });
  await kv.hset(RSVP_NAME_INDEX_KEY, { [normalizedName]: id });

  return entry;
}

function saveRsvpInMemory({ payload, normalizedName }: ValidatedRsvpPayload): RsvpEntry {
  const store = getMemoryStore();
  const now = new Date().toISOString();
  const existingId = store.nameIndex.get(normalizedName);
  const id = existingId ?? randomUUID();
  let createdAt = now;

  if (existingId) {
    const existing = store.entries.get(existingId);
    if (existing) {
      createdAt = existing.createdAt;
    }
  }

  const entry: RsvpEntry = {
    ...payload,
    id,
    createdAt,
    updatedAt: now,
  };

  store.entries.set(id, entry);
  store.nameIndex.set(normalizedName, id);

  return entry;
}

export async function listRsvps(): Promise<RsvpListResponse> {
  const entries = isKvConfigured() ? await listRsvpsFromKv() : listRsvpsFromMemory();
  entries.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  const totals = computeTotals(entries);
  return { entries, totals };
}

async function listRsvpsFromKv(): Promise<RsvpEntry[]> {
  const ids = (await kv.zrange(RSVP_INDEX_KEY, 0, -1)) as string[];
  if (!ids?.length) {
    return [];
  }
  const results = await Promise.all(ids.map((id) => kv.get<RsvpEntry>(RSVP_ENTRY_PREFIX + id)));
  return results.filter((entry): entry is RsvpEntry => Boolean(entry));
}

function listRsvpsFromMemory(): RsvpEntry[] {
  const store = getMemoryStore();
  return Array.from(store.entries.values());
}
