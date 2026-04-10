import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createKol, listKols } from "@/services/kols";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = await listKols(Object.fromEntries(searchParams.entries()));
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = await createKol(body);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

function handleApiError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return NextResponse.json(
      { message: "Yeu cau co so du lieu that bai", code: error.code },
      { status: 400 }
    );
  }

  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json({ message: "Du lieu gui len khong hop le", error }, { status: 422 });
  }

  return NextResponse.json({ message: "Loi may chu khong xac dinh" }, { status: 500 });
}