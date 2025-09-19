"use client";

import type { JSX } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./rsvp-form.module.css";
import type { RsvpEntry, RsvpStatus } from "@/lib/types";

type ResultState = { type: "error"; message: string } | null;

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

interface RSVPFormProps {
  initialName?: string;
  initialAdults?: number;
  initialChildren?: number;
}

function clampCount(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback;
  }
  return Math.max(0, Math.floor(value));
}

function buildInitialState({
  initialName,
  initialAdults,
  initialChildren,
}: RSVPFormProps): FormDataState {
  return {
    name: (initialName ?? defaultData.name).trim(),
    adults: clampCount(initialAdults, defaultData.adults),
    children: clampCount(initialChildren, defaultData.children),
  };
}

export function RSVPForm({
  initialName,
  initialAdults,
  initialChildren,
}: RSVPFormProps): JSX.Element {
  const router = useRouter();
  const memoizedInitialState = useMemo(
    () => buildInitialState({ initialName, initialAdults, initialChildren }),
    [initialName, initialAdults, initialChildren],
  );
  const [formData, setFormData] = useState<FormDataState>(memoizedInitialState);
  const [submittingFor, setSubmittingFor] = useState<RsvpStatus | null>(null);
  const [result, setResult] = useState<ResultState>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormData(memoizedInitialState);
    setFormError(null);
    setResult(null);
  }, [memoizedInitialState]);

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
      const params = new URLSearchParams({
        status: intent,
        name: entry.name,
        adults: String(entry.adults),
        children: String(entry.children),
      });

      if (response.status === 200) {
        params.set("mode", "update");
      } else {
        params.set("mode", "create");
      }

      router.push(`/danke?${params.toString()}`);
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
          maxLength={80}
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
