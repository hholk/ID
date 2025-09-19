import Link from "next/link";
import type { JSX } from "react";
import styles from "./page.module.css";
import { createCalendarEventDataUrl } from "@/lib/ics";

type SearchParams = Record<string, string | string[] | undefined>;

type PageProps = {
  searchParams?: Promise<SearchParams>;
};

type ParsedStatus = "yes" | "no";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://henriks-neon-night.vercel.app";
const eventStart = new Date(Date.UTC(2025, 5, 21, 17, 0));
const eventEnd = new Date(Date.UTC(2025, 5, 21, 23, 0));
const numberFormatter = new Intl.NumberFormat("de-DE");

function getSingleParam(params: SearchParams | undefined, key: string): string | null {
  const value = params?.[key];
  if (!value) {
    return null;
  }
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value;
}

function decodeParam(value: string | null): string {
  if (!value) {
    return "";
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function sanitizeName(value: string): string {
  return value.trim().slice(0, 80);
}

function parseStatus(value: string | null): ParsedStatus | null {
  if (value === "yes" || value === "no") {
    return value;
  }
  return null;
}

function parseCount(value: string | null): number {
  if (!value) {
    return 0;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) {
    return 0;
  }
  return Math.max(0, parsed);
}

export default async function DankePage({ searchParams }: PageProps): Promise<JSX.Element> {
  const resolvedParams = (await searchParams) ?? {};
  const status = parseStatus(getSingleParam(resolvedParams, "status"));
  const rawName = sanitizeName(decodeParam(getSingleParam(resolvedParams, "name")));

  if (!status || !rawName) {
    return (
      <main>
        <div className={styles.container}>
          <h1 className={styles.headline}>Hier stimmt etwas nicht</h1>
          <p className={styles.message}>
            Wir konnten deine Rückmeldung nicht finden. Bitte gehe zurück zum Formular und sende deine
            Antwort erneut.
          </p>
          <Link href="/" className={`${styles.actionButton} ${styles.secondaryAction}`}>
            Zum Formular
          </Link>
        </div>
      </main>
    );
  }

  const isAttending = status === "yes";
  const adults = isAttending ? parseCount(getSingleParam(resolvedParams, "adults")) : 0;
  const children = isAttending ? parseCount(getSingleParam(resolvedParams, "children")) : 0;
  const totalGuests = isAttending ? Math.max(1, adults + children) : 0;
  const isUpdate = getSingleParam(resolvedParams, "mode") === "update";
  const adultsLabel = adults === 1 ? "Erwachsener" : "Erwachsene";
  const childrenLabel = children === 1 ? "Kind" : "Kinder";
  const childrenFragment = children ? ` + ${numberFormatter.format(children)} ${childrenLabel}` : "";
  const attendanceSummary = isAttending
    ? `${numberFormatter.format(totalGuests)} ${totalGuests === 1 ? "Person" : "Personen"} (${numberFormatter.format(adults)} ${adultsLabel}${childrenFragment})`
    : "";
  const summaryText = isAttending
    ? `Wir planen mit ${attendanceSummary}.`
    : "Danke für deine Rückmeldung – falls sich doch etwas ändert, sag einfach kurz Bescheid.";

  const calendarUrl = isAttending
    ? createCalendarEventDataUrl({
        title: "Henriks Neon Night",
        description: `${rawName} ist dabei! Glow, Drinks & Beats ab 19:00 Uhr. Mehr Infos: ${siteUrl}`,
        location: "Secret Loft, Hamburg",
        start: eventStart,
        end: eventEnd,
        url: siteUrl,
      })
    : null;

  const modifyParams = new URLSearchParams({
    name: rawName,
    adults: String(isAttending ? adults : 0),
    children: String(isAttending ? children : 0),
  });
  const modifyHref = `/?${modifyParams.toString()}`;

  return (
    <main>
      <div className={styles.container}>
        <div className={`${styles.backgroundGlow} ${styles.glowPink}`} aria-hidden="true" />
        <div className={`${styles.backgroundGlow} ${styles.glowCyan}`} aria-hidden="true" />
        <header className={styles.header}>
          <span className={styles.eyebrow}>Henriks Neon Night</span>
          <h1 className={styles.headline}>
            {isAttending ? `Yeah, ${rawName}!` : `Danke dir, ${rawName}.`}
          </h1>
          <p className={styles.message}>
            {isAttending
              ? `Deine ${isUpdate ? "aktualisierte" : "frische"} Zusage ist angekommen. ${summaryText}`
              : "Schade, dass du diesmal nicht kannst. Wir hoffen, dich bald wiederzusehen."}
          </p>
          {isUpdate ? <span className={styles.updateBadge}>Eintrag aktualisiert</span> : null}
        </header>

        <section className={styles.infoCard} aria-label="Party Details">
          <ul className={styles.infoList}>
            <li>
              <strong>Wann?</strong>
              <span>21. Juni 2025 · ab 19:00 Uhr</span>
            </li>
            <li>
              <strong>Wo?</strong>
              <span>Secret Loft · Hamburg</span>
            </li>
            {isAttending ? (
              <li>
                <strong>Wir rechnen mit</strong>
                <span>{attendanceSummary}</span>
              </li>
            ) : null}
          </ul>
        </section>

        <div className={styles.actions}>
          {calendarUrl ? (
            <a
              className={`${styles.actionButton} ${styles.primaryAction}`}
              href={calendarUrl}
              download="henriks-neon-night.ics"
            >
              Kalendereintrag hinzufügen
            </a>
          ) : null}
          <Link href={modifyHref} className={`${styles.actionButton} ${styles.secondaryAction}`}>
            Eintrag ändern
          </Link>
        </div>
      </div>
    </main>
  );
}
