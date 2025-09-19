import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth";
import { listRsvps, saveRsvp } from "@/lib/rsvp-store";
import { ValidationError, validateRsvpPayload } from "@/lib/validation";

export async function GET(request: NextRequest) {
  if (!isAuthenticatedRequest(request)) {
    return NextResponse.json({ error: "Nicht autorisiert" }, { status: 401 });
  }

  try {
    const payload = await listRsvps();
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Teilnehmer konnten nicht geladen werden.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => {
      throw new ValidationError("Ungültige Daten – bitte Formular erneut absenden.");
    });
    const validated = validateRsvpPayload(json);
    const entry = await saveRsvp(validated);
    const statusCode = entry.createdAt === entry.updatedAt ? 201 : 200;
    return NextResponse.json(
      { entry },
      {
        status: statusCode,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Die Anmeldung konnte nicht gespeichert werden.";
    const status = error instanceof ValidationError ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
