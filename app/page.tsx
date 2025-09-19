import type { JSX } from "react";
import styles from "./page.module.css";
import { RSVPForm } from "@/components/rsvp-form";

type SearchParams = Record<string, string | string[] | undefined>;

type PageProps = {
  searchParams?: Promise<SearchParams>;
};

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

function getNumericParam(
  params: SearchParams | undefined,
  key: string,
): number | undefined {
  const value = getSingleParam(params, key);
  if (value === null) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return Math.max(0, parsed);
}

const highlightItems = [
  {
    title: "21. Juni 2025 · 19:00 Uhr",
    description: "Ankommen, Neon-Faces & Welcome Drinks",
  },
  {
    title: "Secret Loft in Hamburg",
    description: "Adresse schicken wir dir direkt nach deiner Zusage",
  },
  {
    title: "Dresscode",
    description: "Glow, Glitter & gute Laune – wir sorgen für Accessoires",
  },
];

export default async function HomePage({ searchParams }: PageProps): Promise<JSX.Element> {
  const resolvedParams = (await searchParams) ?? {};
  const initialName = decodeParam(getSingleParam(resolvedParams, "name"));
  const initialAdults = getNumericParam(resolvedParams, "adults");
  const initialChildren = getNumericParam(resolvedParams, "children");

  return (
    <main>
      <div className={styles.pageShell}>
        <div className={`${styles.backgroundOrb} ${styles.orbPink}`} aria-hidden="true" />
        <div className={`${styles.backgroundOrb} ${styles.orbCyan}`} aria-hidden="true" />

        <section className={styles.hero}>
          <span className={styles.eyebrow}>Henriks Neon Night</span>
          <h1 className={styles.title}>Sag kurz Bescheid, ob du mit uns feierst</h1>
          <p className={styles.lead}>
            Wir verwandeln das Studio in ein leuchtendes Erlebnis. Egal ob du alleine, mit Partner:in
            oder mit Kids kommst – trag dich kurz ein, damit wir genug Drinks, Snacks und Glowsticks
            einplanen können.
          </p>

          <div className={styles.callout}>
            <strong>Programm-Highlights</strong>
            <ul className={styles.highlightList}>
              {highlightItems.map((item) => (
                <li key={item.title} className={styles.highlightItem}>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.formPanel} aria-labelledby="rsvp-heading">
          <h2 id="rsvp-heading" className={styles.formHeadline}>
            Deine Rückmeldung
          </h2>
          <p className={styles.formSubline}>
            Dauert weniger als eine Minute. Du kannst jederzeit mit dem gleichen Namen ändern.
          </p>
          <RSVPForm
            initialName={initialName}
            initialAdults={initialAdults}
            initialChildren={initialChildren}
          />
          <div className={styles.badgeRow}>
            <span className={styles.badge}>Kein Login nötig</span>
            <span className={styles.badge}>Antwort jederzeit änderbar</span>
            <span className={styles.badge}>WhatsApp Share Preview optimiert</span>
          </div>
        </section>
      </div>
    </main>
  );
}
