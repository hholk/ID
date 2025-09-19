"use client";

import type { JSX } from "react";
import { useMemo, useState } from "react";
import useSWR from "swr";
import styles from "./page.module.css";
import type { RsvpEntry, RsvpListResponse } from "@/lib/types";

interface SessionResponse {
  authenticated: boolean;
}

const jsonFetcher = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, {
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload?.error === "string" ? payload.error : "Anfrage fehlgeschlagen";
    throw new Error(message);
  }
  return payload as T;
};

const numberFormatter = new Intl.NumberFormat("de-DE");
const dateTimeFormatter = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "short",
  timeStyle: "short",
});

function LoadingDots(): JSX.Element {
  return (
    <div className={styles.loadingIndicator} role="status" aria-live="polite">
      <span className="visually-hidden">Lädt…</span>
      <span />
      <span />
      <span />
    </div>
  );
}

function LoginPanel({ onSuccess }: { onSuccess: () => void }): JSX.Element {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setError("Bitte Passwort eingeben.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Login fehlgeschlagen.");
      }

      setPassword("");
      onSuccess();
    } catch (loginError) {
      const message =
        loginError instanceof Error ? loginError.message : "Login fehlgeschlagen.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.loginCard} onSubmit={handleSubmit}>
      <h2>Admin Bereich</h2>
      <p>Gib das geheime Party-Passwort ein, um die Gästeliste einzusehen.</p>
      <input
        type="password"
        name="password"
        autoComplete="current-password"
        className={styles.passwordInput}
        placeholder="Passwort"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={submitting}
      />
      {error ? <span className={styles.errorText}>{error}</span> : null}
      <button type="submit" className={styles.loginButton} disabled={submitting}>
        {submitting ? "Wird geprüft..." : "Anmelden"}
      </button>
    </form>
  );
}

function StatusBadge({ status }: { status: RsvpEntry["status"] }): JSX.Element {
  const className = `${styles.badge} ${status === "yes" ? styles.badgeYes : styles.badgeNo}`;
  return <span className={className}>{status === "yes" ? "Zusagen" : "Absage"}</span>;
}

function AdminDashboard({
  data,
  onRefresh,
}: {
  data: RsvpListResponse;
  onRefresh: () => Promise<void>;
}): JSX.Element {
  const [logoutPending, setLogoutPending] = useState(false);

  const accepted = useMemo(() => data.entries.filter((entry) => entry.status === "yes"), [data]);
  const declined = useMemo(() => data.entries.filter((entry) => entry.status === "no"), [data]);
  const lastUpdated = useMemo(() => {
    if (!data.entries.length) {
      return null;
    }
    const latest = data.entries.reduce((prev, current) =>
      prev.updatedAt > current.updatedAt ? prev : current,
    );
    return dateTimeFormatter.format(new Date(latest.updatedAt));
  }, [data.entries]);

  const handleLogout = async () => {
    setLogoutPending(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      await onRefresh();
    } finally {
      setLogoutPending(false);
    }
  };

  return (
    <div className={styles.adminShell}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.headline}>Gästeliste</h1>
          <p className={styles.subline}>
            Überblick über alle Zu- und Absagen. Die Liste aktualisiert sich automatisch.
          </p>
          {lastUpdated ? (
            <p className={styles.timestamp}>Letztes Update: {lastUpdated} Uhr</p>
          ) : null}
        </div>
        <button
          type="button"
          className={styles.logoutButton}
          onClick={handleLogout}
          disabled={logoutPending}
        >
          {logoutPending ? "Abmeldung..." : "Logout"}
        </button>
      </header>

      <section className={styles.cards}>
        <div className={styles.card}>
          <span className={styles.cardLabel}>Bestätigt</span>
          <span className={styles.cardValue}>{numberFormatter.format(accepted.length)}</span>
          <span className={styles.cardLabel}>Gäste</span>
          <strong>
            {numberFormatter.format(data.totals.confirmedGuests)} Personen ({numberFormatter.format(
              data.totals.confirmedAdults,
            )} Erwachsene / {numberFormatter.format(data.totals.confirmedChildren)} Kinder)
          </strong>
        </div>
        <div className={styles.card}>
          <span className={styles.cardLabel}>Absagen</span>
          <span className={styles.cardValue}>{numberFormatter.format(declined.length)}</span>
        </div>
      </section>

      <section className={styles.listCard}>
        <div className={styles.tableHeader}>
          <span>Name</span>
          <span>Erw.</span>
          <span>Kinder</span>
          <span>Status</span>
          <span>Zuletzt</span>
        </div>
        {data.entries.length === 0 ? (
          <div className={styles.emptyState}>
            Noch keine Antworten. Link verschickt? 😉
          </div>
        ) : (
          data.entries.map((entry) => (
            <div className={styles.tableRow} key={entry.id}>
              <span>{entry.name}</span>
              <span>{entry.status === "yes" ? numberFormatter.format(entry.adults) : "-"}</span>
              <span>{entry.status === "yes" ? numberFormatter.format(entry.children) : "-"}</span>
              <StatusBadge status={entry.status} />
              <span>{dateTimeFormatter.format(new Date(entry.updatedAt))}</span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default function AdminPage(): JSX.Element {
  const {
    data: session,
    error: sessionError,
    isLoading: sessionLoading,
    mutate: mutateSession,
  } = useSWR<SessionResponse>("/api/admin/session", jsonFetcher, {
    revalidateOnFocus: false,
  });

  const shouldLoadData = Boolean(session?.authenticated);

  const {
    data,
    error,
    isLoading,
    mutate,
  } = useSWR<RsvpListResponse>(shouldLoadData ? "/api/rsvps" : null, jsonFetcher, {
    refreshInterval: shouldLoadData ? 20000 : 0,
    revalidateOnFocus: false,
  });

  if (sessionLoading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  if (sessionError) {
    return (
      <main>
        <p className={styles.errorText}>Session konnte nicht geladen werden.</p>
      </main>
    );
  }

  if (!session?.authenticated) {
    return (
      <main>
        <LoginPanel onSuccess={() => mutateSession()} />
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <div className={styles.adminShell}>
          <p className={styles.errorText}>RSVPs konnten nicht geladen werden: {error.message}</p>
        </div>
      </main>
    );
  }

  if (!data || isLoading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  return (
    <main>
      <AdminDashboard
        data={data}
        onRefresh={async () => {
          await mutateSession();
          await mutate();
        }}
      />
    </main>
  );
}
