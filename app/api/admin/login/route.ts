import { NextRequest, NextResponse } from "next/server";
import { attachAdminSession, verifyAdminPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { password?: unknown };
    const password = typeof body.password === "string" ? body.password : "";

    if (!password) {
      return NextResponse.json({ error: "Passwort fehlt." }, { status: 400 });
    }

    if (!verifyAdminPassword(password)) {
      return NextResponse.json({ error: "Falsches Passwort." }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    attachAdminSession(response);
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Login derzeit nicht möglich.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
