"use client";

import { useEffect, useState } from "react";
import { BrainCircuit, HardDriveDownload, Radar } from "lucide-react";
import { cn } from "@/lib/utils";

export function IDEHeader() {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setClock(new Date()), 1_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="glass-panel flex items-center justify-between px-6 py-4">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-200">
          <BrainCircuit className="size-6" />
        </span>
        <div>
          <p className="text-sm uppercase tracking-wider text-slate-400">Agentic IDE</p>
          <h1 className="text-xl font-semibold text-slate-100">Otonom AI Geliştirme Platformu</h1>
        </div>
      </div>

      <div className="flex items-center gap-6 text-xs">
        <StatusPill
          icon={<Radar className="size-3" />}
          label="Agent Loop"
          value="ReAct"
          tone="emerald"
        />
        <StatusPill
          icon={<HardDriveDownload className="size-3" />}
          label="Workspace"
          value="Yerel Disk"
          tone="sky"
        />
        <div className="rounded-lg border border-slate-700/60 bg-slate-800/60 px-3 py-2 font-mono text-[11px] text-slate-300">
          {clock.toLocaleTimeString("tr-TR")}
        </div>
      </div>
    </header>
  );
}

interface StatusPillProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "emerald" | "sky" | "amber" | "rose";
}

function StatusPill({ icon, label, value, tone }: StatusPillProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-2",
        "border-slate-700/60 bg-slate-800/60",
        {
          "text-emerald-300": tone === "emerald",
          "text-sky-300": tone === "sky",
          "text-amber-300": tone === "amber",
          "text-rose-300": tone === "rose",
        }
      )}
    >
      <span className="text-slate-400">{icon}</span>
      <div className="flex flex-col text-[11px] uppercase tracking-widest text-slate-400">
        <span>{label}</span>
        <span className="font-semibold text-[12px] normal-case text-slate-200">
          {value}
        </span>
      </div>
    </div>
  );
}

