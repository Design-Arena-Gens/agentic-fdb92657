"use client";

import { useEffect, useMemo, useState } from "react";
import Editor, { type OnChange } from "@monaco-editor/react";
import { Loader2, Save, Undo } from "lucide-react";
import { useIDEStore } from "@/store/ide-store";
import { cn } from "@/lib/utils";

async function saveFile(path: string, content: string) {
  const response = await fetch("/api/files/write", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content }),
  });
  const json = await response.json();
  if (!json.ok) {
    throw new Error(json.error ?? "Dosya kaydedilemedi");
  }
  return json.data as { bytesWritten: number; created: boolean };
}

export function CodeEditor() {
  const {
    editorContent,
    updateEditorContent,
    selectedPath,
    isDirty,
    markSaved,
    originalContent,
  } = useIDEStore();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    setError(undefined);
  }, [selectedPath]);

  const handleChange: OnChange = (value) => {
    updateEditorContent(value ?? "");
  };

  const handleSave = async () => {
    if (!selectedPath) return;
    setSaving(true);
    setError(undefined);
    try {
      const result = await saveFile(selectedPath, editorContent);
      markSaved(editorContent);
      console.info("Dosya kaydedildi", result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleRevert = () => {
    updateEditorContent(originalContent);
  };

  const language = useMemo(() => {
    if (!selectedPath) return "typescript";
    if (selectedPath.endsWith(".tsx")) return "typescript";
    if (selectedPath.endsWith(".ts")) return "typescript";
    if (selectedPath.endsWith(".js")) return "javascript";
    if (selectedPath.endsWith(".json")) return "json";
    if (selectedPath.endsWith(".css")) return "css";
    if (selectedPath.endsWith(".md")) return "markdown";
    if (selectedPath.endsWith(".html")) return "html";
    return "plaintext";
  }, [selectedPath]);

  return (
    <div className="glass-panel flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800/60 px-4 py-3">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-slate-500">
            Monaco Editor
          </span>
          <span className="font-mono text-sm text-slate-300">
            {selectedPath ?? "Dosya seçilmedi"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            className={cn(
              "inline-flex items-center gap-2 rounded-md border border-slate-700/60 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider",
              isDirty
                ? "bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                : "bg-slate-800/60 text-slate-500",
              saving && "opacity-70"
            )}
            disabled={!isDirty || saving}
            onClick={() => void handleSave()}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Kaydet
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-md border border-slate-700/60 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:bg-slate-800/50"
            onClick={handleRevert}
            disabled={!isDirty}
          >
            <Undo className="size-4" />
            Geri Al
          </button>
        </div>
      </div>
      {error && (
        <div className="border-b border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}
      <div className="flex-1">
        <Editor
          theme="vs-dark"
          language={language}
          value={editorContent}
          onChange={handleChange}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            smoothScrolling: true,
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}

