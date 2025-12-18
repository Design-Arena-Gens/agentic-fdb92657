"use client";

import { FormEvent, useState } from "react";
import { TerminalSquare } from "lucide-react";
import { useIDEStore } from "@/store/ide-store";
import type { TerminalHistoryEntry } from "@/lib/types";

async function runCommand(command: string) {
  const response = await fetch("/api/tools/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ command }),
  });
  const json = await response.json();
  if (!json.ok) {
    throw new Error(json.error ?? "Komut çalıştırılamadı");
  }
  return json.data as {
    command: string;
    stdout: string;
    stderr: string;
    exitCode: number;
    durationMs: number;
  };
}

export function TerminalConsole() {
  const { terminalHistory, appendTerminalEntry } = useIDEStore();
  const [command, setCommand] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!command.trim() || running) return;

    setRunning(true);
    setError(undefined);
    const startedAt = Date.now();

    try {
      const output = await runCommand(command.trim());
      const entry: TerminalHistoryEntry = {
        id: crypto.randomUUID(),
        command: command.trim(),
        output: (output.stdout + "\n" + output.stderr).trim(),
        success: output.exitCode === 0,
        startedAt,
        finishedAt: Date.now(),
      };
      appendTerminalEntry(entry);
      setCommand("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="glass-panel flex h-full flex-col">
      <div className="border-b border-slate-800/60 px-4 py-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400">
          <TerminalSquare className="size-4 text-emerald-300" />
          Terminal
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-auto px-4 py-4 font-mono text-xs text-slate-200 soft-scrollbar">
        {terminalHistory.length === 0 && (
          <p className="text-slate-500">Komut çıktıları burada gözükecek.</p>
        )}
        {terminalHistory.map((entry) => (
          <div
            key={entry.id}
            className="rounded-lg border border-slate-800/60 bg-slate-950/60 p-3"
          >
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-widest">
              <span className="text-slate-400">$ {entry.command}</span>
              <span className={entry.success ? "text-emerald-300" : "text-rose-300"}>
                {entry.success ? "Başarılı" : "Hata"}
              </span>
            </div>
            <pre className="whitespace-pre-wrap text-[11px] leading-relaxed">{entry.output || "(çıktı yok)"}</pre>
          </div>
        ))}
      </div>
      {error && (
        <div className="border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="border-t border-slate-800/60 bg-slate-900/80 px-4 py-3">
        <input
          className="w-full rounded-lg border border-slate-700/60 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400"
          placeholder="npm test"
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          disabled={running}
        />
      </form>
    </div>
  );
}

