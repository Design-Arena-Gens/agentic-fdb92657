import { NextResponse } from "next/server";
import { writeFileContent } from "@/server/tools";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const path = body?.path;
    const content = body?.content;

    if (!path || typeof path !== "string") {
      return NextResponse.json({ ok: false, error: "Dosya yolu gerekli." }, { status: 400 });
    }

    if (typeof content !== "string") {
      return NextResponse.json({ ok: false, error: "Dosya içeriği string olmalı." }, { status: 400 });
    }

    const result = await writeFileContent(path, content);
    return NextResponse.json({ ok: true, data: result });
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

