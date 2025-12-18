import { NextResponse } from "next/server";
import { readFileContent } from "@/server/tools";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const path = body?.path;
    if (!path || typeof path !== "string") {
      return NextResponse.json({ ok: false, error: "Geçerli bir dosya yolu gerekli." }, { status: 400 });
    }

    const content = await readFileContent(path);
    return NextResponse.json({ ok: true, data: content });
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

