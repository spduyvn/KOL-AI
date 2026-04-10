import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  console.log("NanoBanana callback received", payload);

  return NextResponse.json({ status: "received" });
}
