import { NextResponse } from "next/server";
import { runAgentLoop } from "@/server/agent";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt: string | undefined = body?.prompt;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { ok: false, error: "Ajan isteği için prompt zorunludur." },
        { status: 400 }
      );
    }

    const result = await runAgentLoop(prompt.trim());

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

