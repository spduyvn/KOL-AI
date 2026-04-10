import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createReview } from "@/services/kols";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = await createReview(body);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

function handleApiError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return NextResponse.json(
      { message: "Database request failed", code: error.code },
      { status: 400 }
    );
  }

  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json({ message: "Invalid request payload", error }, { status: 422 });
  }

  return NextResponse.json({ message: "Unexpected server error" }, { status: 500 });
}
