import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authenticated = isAuthenticatedRequest(request);
  return NextResponse.json({ authenticated }, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
