"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, FileText, Folder, RefreshCw } from "lucide-react";
import type { FileNode } from "@/lib/types";
import { useIDEStore } from "@/store/ide-store";
import { cn } from "@/lib/utils";

async function fetchFileTree(): Promise<FileNode[]> {
  const response = await fetch("/api/files/tree", { cache: "no-store" });
  const json = await response.json();
  if (!json.ok) {
    throw new Error(json.error ?? "Dosya ağacı alınamadı");
  }
  return json.data as FileNode[];
}

async function fetchFileContent(path: string) {
  const response = await fetch("/api/files/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  const json = await response.json();
  if (!json.ok) {
    throw new Error(json.error ?? "Dosya okunamadı");
  }
  return json.data as string;
}

export function FileExplorer() {
  const { fileTree, setFileTree, selectFile, selectedPath } = useIDEStore();
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({ "./": true });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const toggleNode = (nodePath: string) => {
    setExpandedNodes((prev) => ({ ...prev, [nodePath]: !prev[nodePath] }));
  };

  const loadTree = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const tree = await fetchFileTree();
      setFileTree(tree);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [setFileTree]);

  const handleOpenFile = async (node: FileNode) => {
    try {
      const content = await fetchFileContent(node.path);
      selectFile(node.path, content);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  const treeMemo = useMemo(() => fileTree, [fileTree]);

  return (
    <div className="glass-panel flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800/60 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-300">
          Dosya Gezgini
        </h2>
        <button
          type="button"
          className="rounded-md border border-slate-700/60 bg-slate-800/70 p-2 text-slate-300 transition hover:bg-slate-700/60"
          onClick={() => void loadTree()}
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
        </button>
      </div>
      <div className="flex-1 overflow-auto px-3 py-4 soft-scrollbar">
        {error ? (
          <p className="text-sm text-rose-300">{error}</p>
        ) : (
          <FileTree
            nodes={treeMemo}
            expanded={expandedNodes}
            onToggle={toggleNode}
            onOpen={handleOpenFile}
            selectedPath={selectedPath}
          />
        )}
      </div>
    </div>
  );
}

interface FileTreeProps {
  nodes: FileNode[];
  expanded: Record<string, boolean>;
  onToggle: (path: string) => void;
  onOpen: (node: FileNode) => void;
  selectedPath?: string;
}

function FileTree({ nodes, expanded, onToggle, onOpen, selectedPath }: FileTreeProps) {
  return (
    <ul className="space-y-1 text-sm">
      {nodes.map((node) => (
        <li key={node.path}>
          {node.type === "directory" ? (
            <DirectoryNode
              node={node}
              expanded={!!expanded[node.path]}
              onToggle={onToggle}
              onOpen={onOpen}
              selectedPath={selectedPath}
              expandedMap={expanded}
            />
          ) : (
            <FileNodeItem
              node={node}
              onOpen={onOpen}
              isSelected={selectedPath === node.path}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

interface DirectoryNodeProps {
  node: FileNode;
  expanded: boolean;
  onToggle: (path: string) => void;
  onOpen: (node: FileNode) => void;
  selectedPath?: string;
  expandedMap: Record<string, boolean>;
}

function DirectoryNode({ node, expanded, onToggle, onOpen, selectedPath, expandedMap }: DirectoryNodeProps) {
  return (
    <div>
      <button
        type="button"
        onClick={() => onToggle(node.path)}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-slate-300 transition hover:bg-slate-800/50"
      >
        {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        <Folder className="size-4 text-amber-300" />
        <span className="truncate text-[13px]">{node.name}</span>
      </button>
      {expanded && node.children && node.children.length > 0 && (
        <div className="pl-4">
          <FileTree
            nodes={node.children}
            expanded={expandedMap}
            onToggle={onToggle}
            onOpen={onOpen}
            selectedPath={selectedPath}
          />
        </div>
      )}
    </div>
  );
}

interface FileNodeProps {
  node: FileNode;
  onOpen: (node: FileNode) => void;
  isSelected: boolean;
}

function FileNodeItem({ node, onOpen, isSelected }: FileNodeProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(node)}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-slate-300 transition",
        "hover:bg-slate-800/50",
        isSelected && "bg-slate-700/70 text-sky-200"
      )}
    >
      <FileText className="size-4 text-sky-300" />
      <span className="truncate text-[13px]">{node.name}</span>
    </button>
  );
}
