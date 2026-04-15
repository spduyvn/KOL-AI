import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { CONTENT_DISABLED, ContentDisabledError } from "@/lib/features";
import { createContent, listContents } from "@/services/kols";

export async function GET(request: Request) {
  if (CONTENT_DISABLED) {
    return NextResponse.json({ message: "Content features are temporarily disabled" }, { status: 404 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const data = await listContents(Object.fromEntries(searchParams.entries()));
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  if (CONTENT_DISABLED) {
    return NextResponse.json({ message: "Content features are temporarily disabled" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const data = await createContent(body);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

function handleApiError(error: unknown) {
  if (error instanceof ContentDisabledError) {
    return NextResponse.json({ message: error.message }, { status: 404 });
  }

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
