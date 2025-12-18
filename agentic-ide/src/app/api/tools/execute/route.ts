import { NextResponse } from "next/server";
import { executeShellCommand } from "@/server/tools";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const command = body?.command;

    if (!command || typeof command !== "string") {
      return NextResponse.json(
        { ok: false, error: "Komut parametresi zorunlu." },
        { status: 400 }
      );
    }

    const result = await executeShellCommand(command);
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

