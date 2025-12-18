import { listFilesTree, readFileContent, writeFileContent, executeShellCommand, browserSearch } from "@/server/tools";
import type { AgentEvent, AgentResult, AgentToolName, AgentWorkspaceDiff } from "@/lib/types";

interface ParsedWriteRequest {
  path: string;
  content: string;
}

type AgentEventPayload =
  | { type: "thought"; content: string }
  | { type: "observation"; content: string }
  | { type: "action"; tool: AgentToolName; input: string };

function makeEvent(event: AgentEventPayload): AgentEvent {
  return { ...event, timestamp: Date.now() };
}

function extractWriteRequests(message: string): ParsedWriteRequest[] {
  const regex = /```path=([^\n`]+)\n([\s\S]*?)```/g;
  const matches: ParsedWriteRequest[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(message))) {
    matches.push({ path: match[1].trim(), content: match[2].trimEnd() });
  }

  return matches;
}

function needsFileTree(message: string) {
  return /(dosya|list|structure|filesystem|ağacı|tree)/i.test(message);
}

function extractReadRequests(message: string) {
  const regex = /read\(([^)]+)\)|oku\(([^)]+)\)/gi;
  const paths: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(message))) {
    const path = (match[1] ?? match[2] ?? "").replace(/['"`]/g, "").trim();
    if (path) paths.push(path);
  }

  return paths;
}

function shouldSearchWeb(message: string) {
  return /(ara\b|search|googl|stackoverflow|araştır)/i.test(message);
}

export async function runAgentLoop(prompt: string): Promise<AgentResult> {
  const events: AgentEvent[] = [];
  const diff: AgentWorkspaceDiff = {
    writes: [],
    reads: [],
    commands: [],
  };

  events.push(
    makeEvent({
      type: "thought",
      content: `İstek alındı: "${prompt.slice(0, 160)}". Önceliklendirme yapıyorum.`,
    })
  );

  if (needsFileTree(prompt)) {
    events.push(
      makeEvent({
        type: "thought",
        content: "Dosya yapısını analiz etmek için list_files aracını kullanmalıyım.",
      })
    );
    events.push(
      makeEvent({
        type: "action",
        tool: "list_files",
        input: ".",
      })
    );
    try {
      const tree = await listFilesTree(".");
      diff.reads.push("./");
      events.push(
        makeEvent({
          type: "observation",
          content: JSON.stringify(tree.slice(0, 20), null, 2),
        })
      );
    } catch (error) {
      events.push(
        makeEvent({
          type: "observation",
          content: `Dosya ağacı okunamadı: ${(error as Error).message}`,
        })
      );
    }
  }

  const readRequests = extractReadRequests(prompt);
  for (const path of readRequests.slice(0, 10)) {
    events.push(
      makeEvent({
        type: "thought",
        content: `${path} dosyasının içeriğine ihtiyacım var.`,
      })
    );
    events.push(
      makeEvent({ type: "action", tool: "read_file", input: path })
    );
    try {
      const content = await readFileContent(path);
      diff.reads.push(path);
      events.push(
        makeEvent({
          type: "observation",
          content: content.slice(0, 1500) + (content.length > 1500 ? "\n..." : ""),
        })
      );
    } catch (error) {
      events.push(
        makeEvent({
          type: "observation",
          content: `Dosya okunamadı (${path}): ${(error as Error).message}`,
        })
      );
    }
  }

  const writes = extractWriteRequests(prompt);
  for (const writeRequest of writes.slice(0, 10)) {
    events.push(
      makeEvent({
        type: "thought",
        content: `${writeRequest.path} dosyasını güncellemem gerekiyor.`,
      })
    );
    events.push(
      makeEvent({
        type: "action",
        tool: "write_file",
        input: JSON.stringify({ path: writeRequest.path, bytes: writeRequest.content.length }),
      })
    );
    try {
      const result = await writeFileContent(writeRequest.path, writeRequest.content);
      diff.writes.push({
        path: writeRequest.path,
        created: result.created,
        updated: true,
      });
      events.push(
        makeEvent({
          type: "observation",
          content: `${writeRequest.path} kaydedildi (${result.bytesWritten} bayt).`,
        })
      );

      events.push(
        makeEvent({
          type: "thought",
          content: "Yeni kodu doğrulamak için lint çalıştırmalıyım.",
        })
      );

      events.push(
        makeEvent({
          type: "action",
          tool: "execute_command",
          input: "npm run lint",
        })
      );
      const lintResult = await executeShellCommand("npm run lint");
      diff.commands.push({ command: "npm run lint", success: lintResult.exitCode === 0 });
      const lintOutput =
        (lintResult.stdout + "\n" + lintResult.stderr).trim().slice(0, 2000) ||
        "Çıktı yok.";
      events.push(
        makeEvent({
          type: "observation",
          content: lintResult.exitCode === 0
            ? `Lint başarılı. Süre: ${lintResult.durationMs}ms.\n${lintOutput}`
            : `Lint hatayla sonuçlandı (kod ${lintResult.exitCode}).\n${lintOutput}`,
        })
      );
    } catch (error) {
      events.push(
        makeEvent({
          type: "observation",
          content: `Yazma başarısız (${writeRequest.path}): ${(error as Error).message}`,
        })
      );
    }
  }

  if (shouldSearchWeb(prompt)) {
    events.push(
      makeEvent({
        type: "thought",
        content: "Dış kaynaklardan bilgi toplamak için arama yapıyorum.",
      })
    );
    events.push(
      makeEvent({ type: "action", tool: "browser_search", input: prompt })
    );
    try {
      const results = await browserSearch(prompt);
      const formatted = results.summaries
        .map((res) => `• ${res.title}\n  ${res.url}\n  ${res.snippet}`)
        .join("\n\n");
      events.push(
        makeEvent({
          type: "observation",
          content: formatted || "Anlamlı sonuç bulunamadı.",
        })
      );
    } catch (error) {
      events.push(
        makeEvent({
          type: "observation",
          content: `Arama başarısız: ${(error as Error).message}`,
        })
      );
    }
  }

  events.push(
    makeEvent({
      type: "thought",
      content: "İstek tamamlandı. Özet hazırlıyorum.",
    })
  );

  const summaryLines = ["Ajan döngüsü tamamlandı."];
  if (diff.writes.length) {
    summaryLines.push(`Güncellenen dosyalar: ${diff.writes
      .map((write) => write.path)
      .join(", ")}`);
  }
  if (diff.reads.length) {
    summaryLines.push(`Okunan dosyalar: ${diff.reads.join(", ")}`);
  }
  if (diff.commands.length) {
    summaryLines.push(
      `Çalıştırılan komutlar: ${diff.commands
        .map((cmd) => `${cmd.command} (${cmd.success ? "başarılı" : "hatalı"})`)
        .join(", " )}`
    );
  }

  const summary = summaryLines.join("\n");

  return {
    summary,
    events,
    workspaceDiff: diff,
  } satisfies AgentResult;
}
