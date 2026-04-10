import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { archiveKol, getKolById, updateKol } from "@/services/kols";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await getKolById(id);
    if (!data) {
      return NextResponse.json({ message: "Khong tim thay KOL" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = await updateKol(id, body);

    if (!data) {
      return NextResponse.json({ message: "Khong tim thay KOL" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await archiveKol(id);
    if (!data) {
      return NextResponse.json({ message: "Khong tim thay KOL" }, { status: 404 });
    }

    return NextResponse.json({ message: "Da luu tru KOL" });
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