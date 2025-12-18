"use client";

import { FormEvent, useMemo, useState } from "react";
import { Bot, Send, User, Workflow } from "lucide-react";
import { useIDEStore } from "@/store/ide-store";
import type { AgentEvent } from "@/lib/types";

export function AIConsole() {
  const {
    agentMessages,
    pushAgentMessage,
    updateAgentResult,
    agentRunning,
    setAgentRunning,
  } = useIDEStore();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || agentRunning) return;

    setError(undefined);
    const userMessageId = crypto.randomUUID();
    pushAgentMessage({
      id: userMessageId,
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    });

    const agentMessageId = crypto.randomUUID();
    pushAgentMessage({
      id: agentMessageId,
      role: "assistant",
      content: "Ajan döngüsü başlatılıyor...",
      createdAt: Date.now(),
      events: [
        {
          type: "thought",
          content: "Gelen isteği analiz ediyorum...",
          timestamp: Date.now(),
        },
      ],
    });

    setAgentRunning(true);
    setInput("");

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const json = await response.json();

      if (!json.ok) {
        throw new Error(json.error ?? "Ajan isteği başarısız");
      }

      updateAgentResult(agentMessageId, json.data);
    } catch (err) {
      setError((err as Error).message);
      updateAgentResult(agentMessageId, {
        summary: `Hata: ${(err as Error).message}`,
        events: [
          {
            type: "observation",
            content: "Ajan isteği tamamlanamadı.",
            timestamp: Date.now(),
          },
        ] as AgentEvent[],
        workspaceDiff: { commands: [], writes: [], reads: [] },
      });
    } finally {
      setAgentRunning(false);
    }
  };

  const orderedMessages = useMemo(
    () => [...agentMessages].sort((a, b) => a.createdAt - b.createdAt),
    [agentMessages]
  );

  return (
    <div className="glass-panel flex h-full flex-col">
      <div className="border-b border-slate-800/60 px-4 py-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400">
          <Workflow className="size-4 text-sky-300" />
          AI Sohbet & Ajan Döngüsü
        </div>
      </div>
      <div className="flex-1 space-y-4 overflow-auto px-4 py-4 soft-scrollbar">
        {orderedMessages.length === 0 && (
          <p className="text-sm text-slate-400">
            Yeni bir görev girin. Ajan ReAct döngüsüyle araçları kullanarak görevi tamamlayacaktır.
          </p>
        )}
        {orderedMessages.map((message) => (
          <ChatMessage key={message.id} {...message} />
        ))}
      </div>
      {error && (
        <div className="border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="border-t border-slate-800/60 bg-slate-900/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            className="flex-1 rounded-lg border border-slate-700/60 bg-slate-800/80 px-3 py-2 text-sm text-slate-200 outline-none transition focus:border-sky-400"
            placeholder="Ajan'a talimat verin..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={agentRunning}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/60 bg-sky-500/20 px-3 py-2 text-sm font-medium text-sky-100 transition hover:bg-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={agentRunning || !input.trim()}
          >
            <Send className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

interface ChatMessageProps {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
  events?: AgentEvent[];
}

function ChatMessage({ role, content, events }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className="space-y-3 rounded-lg border border-slate-800/60 bg-slate-900/60 p-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400">
        {isUser ? (
          <User className="size-4 text-sky-300" />
        ) : (
          <Bot className="size-4 text-emerald-300" />
        )}
        {isUser ? "Kullanıcı" : "Ajan"}
      </div>
      <p className="whitespace-pre-wrap text-sm text-slate-200">{content}</p>
      {events && events.length > 0 && (
        <div className="rounded-md border border-slate-800/60 bg-slate-900/80 p-3">
          <p className="mb-2 text-xs uppercase tracking-widest text-slate-500">
            ReAct Adımları
          </p>
          <ul className="space-y-2 text-xs text-slate-300">
            {events.map((event, index) => (
              <li key={`${event.timestamp}-${index}`} className="rounded border border-slate-800/60 bg-slate-950/60 p-2">
                <EventBadge type={event.type} />
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-200">
                  {event.type === "action"
                    ? `${event.tool}: ${event.input}`
                    : event.content}
                </pre>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function EventBadge({ type }: { type: AgentEvent["type"] }) {
  const label =
    type === "thought" ? "Thought" : type === "action" ? "Action" : "Observation";
  return (
    <span className="mb-2 inline-flex items-center rounded-full bg-slate-800/70 px-2 py-1 text-[10px] uppercase tracking-widest text-slate-300">
      {label}
    </span>
  );
}
