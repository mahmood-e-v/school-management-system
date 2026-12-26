import { NextResponse } from "next/server";

// This address used to create or reset an administrator account without any sign-in.
// It is switched off. Passwords are changed on the Teachers page.
export function GET() {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
}
