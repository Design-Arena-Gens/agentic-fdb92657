import { exec } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { load as loadHtml } from "cheerio";
import type { FileNode } from "@/lib/types";

const asyncExec = promisify(exec);
const BASE_DIR = process.env.IDE_ROOT
  ? path.resolve(process.env.IDE_ROOT)
  : path.resolve(process.cwd());
const MAX_TREE_DEPTH = Number(process.env.IDE_MAX_DEPTH ?? 4);
const MAX_TREE_CHILDREN = Number(process.env.IDE_MAX_CHILDREN ?? 250);

function assertInsideWorkspace(fullPath: string) {
  if (!fullPath.startsWith(BASE_DIR)) {
    throw new Error("Güvenlik ihlali: Dizin sınırlarının dışına çıkılamaz");
  }
}

function resolveWorkspacePath(targetPath: string) {
  const fullPath = path.resolve(BASE_DIR, targetPath);
  assertInsideWorkspace(fullPath);
  return fullPath;
}

export async function listFilesTree(
  targetPath = ".",
  depth = 0
): Promise<FileNode[]> {
  const fullPath = resolveWorkspacePath(targetPath);
  const entries = await fs.readdir(fullPath, { withFileTypes: true });
  const limited = entries.slice(0, MAX_TREE_CHILDREN);

  const nodes = await Promise.all(
    limited.map(async (entry) => {
      const entryPath = path.join(targetPath, entry.name);
      if (entry.isDirectory()) {
        const children =
          depth < MAX_TREE_DEPTH - 1
            ? await listFilesTree(entryPath, depth + 1)
            : undefined;
        return {
          name: entry.name,
          path: entryPath,
          type: "directory" as const,
          children,
        } satisfies FileNode;
      }

      const extension = entry.name.includes(".")
        ? entry.name.split(".").pop()
        : undefined;

      return {
        name: entry.name,
        path: entryPath,
        type: "file" as const,
        extension,
      } satisfies FileNode;
    })
  );

  return nodes.sort((a, b) => a.name.localeCompare(b.name));
}

export async function readFileContent(targetPath: string) {
  const fullPath = resolveWorkspacePath(targetPath);
  const content = await fs.readFile(fullPath, "utf-8");
  return content;
}

export interface WriteFileResult {
  bytesWritten: number;
  created: boolean;
}

export async function writeFileContent(targetPath: string, content: string) {
  const fullPath = resolveWorkspacePath(targetPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  let created = false;
  try {
    await fs.access(fullPath);
  } catch {
    created = true;
  }
  await fs.writeFile(fullPath, content, "utf-8");
  return { bytesWritten: Buffer.byteLength(content, "utf-8"), created } satisfies WriteFileResult;
}

export interface CommandResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
}

export async function executeShellCommand(command: string): Promise<CommandResult> {
  const started = Date.now();
  try {
    const { stdout, stderr } = await asyncExec(command, {
      cwd: BASE_DIR,
      shell: process.env.SHELL ?? "/bin/bash",
      maxBuffer: 1024 * 1024 * 10,
    });
    return {
      command,
      stdout,
      stderr,
      exitCode: 0,
      durationMs: Date.now() - started,
    };
  } catch (error) {
    const execError = error as Error & {
      stdout?: string;
      stderr?: string;
      code?: number;
    };
    return {
      command,
      stdout: execError.stdout ?? "",
      stderr: execError.stderr ?? execError.message,
      exitCode: typeof execError.code === "number" ? execError.code : 1,
      durationMs: Date.now() - started,
    };
  }
}

export interface BrowserSearchResult {
  query: string;
  summaries: Array<{ title: string; url: string; snippet: string }>;
  rawHtmlLength: number;
}

export async function browserSearch(query: string): Promise<BrowserSearchResult> {
  const response = await fetch(
    `https://r.jina.ai/https://duckduckgo.com/?q=${encodeURIComponent(query)}&va=u`
  );

  if (!response.ok) {
    throw new Error(`Arama başarısız oldu: ${response.status}`);
  }

  const html = await response.text();
  const $ = loadHtml(html);
  const results: BrowserSearchResult["summaries"] = [];

  $("a.result__a").each((_, element) => {
    const title = $(element).text().trim();
    const url = $(element).attr("href") ?? "";
    const snippet = $(element).parent().find(".result__snippet").text().trim();
    if (title) {
      results.push({ title, url, snippet });
    }
  });

  return {
    query,
    summaries: results.slice(0, 5),
    rawHtmlLength: html.length,
  } satisfies BrowserSearchResult;
}

export function getWorkspaceRoot() {
  return BASE_DIR;
}

