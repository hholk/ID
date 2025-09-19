"use client";

import type { JSX } from "react";
import { useMemo, useState } from "react";
import styles from "./rsvp-form.module.css";
import type { RsvpEntry, RsvpStatus } from "@/lib/types";

type ResultState =
  | { type: "success"; status: RsvpStatus; entry: RsvpEntry; message: string }
  | { type: "error"; message: string }
  | null;

interface FormDataState {
  name: string;
  adults: number;
  children: number;
}

const defaultData: FormDataState = {
  name: "",
  adults: 1,
  children: 0,
};

const numberFormatter = new Intl.NumberFormat("de-DE");

export function RSVPForm(): JSX.Element {
  const [formData, setFormData] = useState<FormDataState>(defaultData);
  const [submittingFor, setSubmittingFor] = useState<RsvpStatus | null>(null);
  const [result, setResult] = useState<ResultState>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const guestSummary = useMemo(() => {
    if (!result || result.type !== "success") {
      return "";
    }
    if (result.status === "no") {
      return "Wir hoffen dich bald wiederzusehen.";
    }
    const totalGuests = result.entry.adults + result.entry.children;
    const guestLabel = totalGuests === 1 ? "Person" : "Personen";
    const kidsText = result.entry.children
      ? ` · ${numberFormatter.format(result.entry.children)} ${
          result.entry.children === 1 ? "Kind" : "Kinder"
        }`
      : "";
    return `Wir rechnen mit ${numberFormatter.format(totalGuests)} ${guestLabel} (${numberFormatter.format(
      result.entry.adults,
    )} Erw.${kidsText}).`;
  }, [result]);

  const handleCountChange = (key: "adults" | "children") =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseInt(event.target.value, 10);
      if (Number.isNaN(value)) {
        setFormData((prev) => ({ ...prev, [key]: 0 }));
        return;
      }
      const safeValue = Math.max(0, value);
      setFormData((prev) => ({ ...prev, [key]: safeValue }));
    };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, name: event.target.value }));
    if (formError) {
      setFormError(null);
    }
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nativeEvent = event.nativeEvent as SubmitEvent;
    const submitter = nativeEvent.submitter as HTMLElement | null;
    const intent = (submitter?.getAttribute("data-status") as RsvpStatus) ?? "yes";

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setFormError("Bitte gib deinen Namen an.");
      return;
    }

    const intendedAdults = intent === "yes" ? Math.max(1, formData.adults) : 0;
    const intendedChildren = intent === "yes" ? Math.max(0, formData.children) : 0;

    setSubmittingFor(intent);
    setResult(null);
    setFormError(null);

    try {
      const response = await fetch("/api/rsvps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          adults: intendedAdults,
          children: intendedChildren,
          status: intent,
        }),
      });

      const payload = (await response.json()) as
        | { entry: RsvpEntry }
        | { error: string };

      if (!response.ok || "error" in payload) {
        const message = "error" in payload ? payload.error : "Etwas ist schiefgelaufen.";
        throw new Error(message);
      }

      const entry = payload.entry;
      setResult({
        type: "success",
        status: intent,
        entry,
        message:
          intent === "yes"
            ? "Yeah! Deine Zusage ist bei uns angekommen."
            : "Danke fürs kurze Bescheid geben.",
      });
      setFormData(defaultData);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unerwarteter Fehler. Versuch es bitte erneut.";
      setResult({ type: "error", message });
    } finally {
      setSubmittingFor(null);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.fieldGroup}>
        <div className={styles.labelRow}>
          <label htmlFor="name">Dein Name</label>
          <span>Wie dürfen wir dich einplanen?</span>
        </div>
        <input
          id="name"
          name="name"
          required
          minLength={2}
          autoComplete="name"
          className={styles.input}
          placeholder="z. B. Henrik & Crew"
          value={formData.name}
          onChange={handleNameChange}
        />
      </div>

      <div className={styles.fieldGroup}>
        <div className={styles.labelRow}>
          <label htmlFor="adults">Wie viele kommen mit?</label>
          <span>Du kannst es später jederzeit anpassen.</span>
        </div>
        <div className={styles.counterRow}>
          <div className={styles.counterControl}>
            <label htmlFor="adults">Erwachsene</label>
            <input
              id="adults"
              name="adults"
              type="number"
              min={0}
              inputMode="numeric"
              className={styles.counterInput}
              value={formData.adults}
              onChange={handleCountChange("adults")}
            />
          </div>
          <div className={styles.counterControl}>
            <label htmlFor="children">Kinder</label>
            <input
              id="children"
              name="children"
              type="number"
              min={0}
              inputMode="numeric"
              className={styles.counterInput}
              value={formData.children}
              onChange={handleCountChange("children")}
            />
          </div>
        </div>
        <p className={styles.helperText}>
          Kinder zählen natürlich mit. Wenn sich etwas ändert, schick uns die Infos einfach noch
          einmal mit dem gleichen Namen.
        </p>
      </div>

      {formError ? <p className={styles.error}>{formError}</p> : null}

      {result?.type === "error" ? (
        <div className={`${styles.errorCard} ${styles.fadeIn}`} role="alert">
          <span className={styles.statusTitle}>Uups!</span>
          <span>{result.message}</span>
        </div>
      ) : null}

      {result?.type === "success" ? (
        <div className={`${styles.successCard} ${styles.fadeIn}`} role="status">
          <span className={styles.statusTitle}>{result.message}</span>
          <span>{guestSummary}</span>
        </div>
      ) : null}

      <div className={styles.buttonRow}>
        <button
          type="submit"
          className={styles.primaryButton}
          data-status="yes"
          disabled={submittingFor !== null}
        >
          {submittingFor === "yes" ? (
            <span className={styles.loadingDots}>
              <span className={styles.loadingDot} />
              <span className={styles.loadingDot} />
              <span className={styles.loadingDot} />
            </span>
          ) : (
            "Wir sind dabei"
          )}
        </button>
        <button
          type="submit"
          className={styles.secondaryButton}
          data-status="no"
          disabled={submittingFor !== null}
        >
          {submittingFor === "no" ? "Wird aktualisiert..." : "Ich kann leider nicht"}
        </button>
      </div>
    </form>
  );
}
