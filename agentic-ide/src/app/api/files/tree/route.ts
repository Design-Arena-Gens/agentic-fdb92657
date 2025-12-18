import { NextResponse } from "next/server";
import { listFilesTree } from "@/server/tools";

export async function GET() {
  try {
    const tree = await listFilesTree(".");
    return NextResponse.json({ ok: true, data: tree });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: (error as Error).message,
      },
      { status: 500 }
    );
  }
}

