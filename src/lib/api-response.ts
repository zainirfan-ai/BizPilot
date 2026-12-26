import { NextResponse } from "next/server";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    { data, error: null },
    { status, headers: { "Cache-Control": "private, no-store, max-age=0" } }
  );
}

export function apiError(message: string, code: string, status = 400) {
  return NextResponse.json(
    { data: null, error: { message, code } },
    { status, headers: { "Cache-Control": "private, no-store, max-age=0" } }
  );
}
