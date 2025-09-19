# Henriks Neon Night RSVP

Dark-theme RSVP-Portal für Henriks Party mit öffentlicher Einladung und passwortgeschütztem Admin-Bereich. Die Seite ist auf das Hobby-Tier von Vercel ausgelegt und bietet eine WhatsApp-optimierte Vorschau.

## Features
- Stilvolle Landingpage im Neon-Party-Look mit klarer Call-to-Action
- RSVP-Formular mit Erwachsenen- und Kinderanzahl sowie Absage-Option
- Bestätigung/Fehlerfeedback für Gäste, erneute Übermittlung mit gleichem Namen möglich
- Personalisierte Dankeseite mit ICS-Kalendereintrag und vorausgefüllter Rücksprung-Option
- Admin-Panel (Passwort: `Henrikisawesome`) inklusive Zusammenfassung & Gästeliste
- Speicherung über [Vercel KV](https://vercel.com/docs/storage/vercel-kv) (fällt lokal auf In-Memory zurück)
- OpenGraph/Twitter Image für zuverlässige WhatsApp-Vorschau

## Lokale Entwicklung
```bash
npm install
npm run dev
```
Die Daten werden ohne KV-Konfiguration nur im Speicher gehalten und gehen nach Neustarts verloren.

### Tests & Checks
```bash
npm run test    # Unit-Tests (Vitest)
npm run lint    # ESLint (Next.js Konfiguration)
```

## Umgebungsvariablen
Lokal per `.env.local`, auf Vercel als Environment-Variablen setzen:

```env
ADMIN_PASSWORD=Henrikisawesome
# optional für Links in der Vorschau
NEXT_PUBLIC_SITE_URL=https://deine-vercel-domain.vercel.app

# Vercel KV (REST-Zugriff)
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
KV_REST_API_READ_ONLY_TOKEN=...
```

Ohne die KV-Variablen arbeitet die Anwendung weiterhin, speichert jedoch nicht dauerhaft.

## Deployment auf Vercel
1. Repository mit Vercel verknüpfen.
2. In den Projekteinstellungen die oben genannten Environment-Variablen hinterlegen.
   - KV: im Hobby-Tier einen Vercel-KV-Store anlegen und REST-Zugangsdaten kopieren.
3. Deployment triggern – keine weiteren Build-Schritte nötig (`npm run build` erfolgt automatisch).
4. WhatsApp-Share testen: Link versenden, die OpenGraph-Vorschau nutzt `/opengraph-image`.

### Manueller Build-Test
```bash
npm run build
```
Die `vercel.json` erzwingt dabei das Next.js-Framework und erwartet den Build-Output unter `.vercel/output`, sodass Vercel nicht mehr nach einem `public`-Ordner sucht.

## Nützliche Hinweise
- Für Admin-Zugriff `https://<domain>/admin` öffnen.
- Logout im Admin-Bereich löscht das Session-Cookie.
- Änderungen an Zu-/Absagen können Gäste jederzeit mit identischem Namen erneut einsenden.
- Performance: Alle Aggregationen laufen in O(n) über die gespeicherten Einträge.
