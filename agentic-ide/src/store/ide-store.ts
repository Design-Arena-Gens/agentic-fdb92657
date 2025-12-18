import { create } from "zustand";
import type {
  AgentMessage,
  AgentResult,
  FileNode,
  TerminalHistoryEntry,
} from "@/lib/types";

interface IDEState {
  fileTree: FileNode[];
  selectedPath?: string;
  editorContent: string;
  originalContent: string;
  isDirty: boolean;
  isSaving: boolean;
  agentMessages: AgentMessage[];
  agentRunning: boolean;
  terminalHistory: TerminalHistoryEntry[];
  terminalStreaming?: TerminalHistoryEntry;
  setFileTree: (tree: FileNode[]) => void;
  selectFile: (path: string, content: string) => void;
  updateEditorContent: (content: string) => void;
  markSaved: (content: string) => void;
  pushAgentMessage: (message: AgentMessage) => void;
  updateAgentResult: (messageId: string, result: AgentResult) => void;
  setAgentRunning: (value: boolean) => void;
  appendTerminalEntry: (entry: TerminalHistoryEntry) => void;
}

export const useIDEStore = create<IDEState>((set) => ({
  fileTree: [],
  editorContent: "",
  originalContent: "",
  isDirty: false,
  isSaving: false,
  agentMessages: [],
  agentRunning: false,
  terminalHistory: [],
  setFileTree: (tree) => set({ fileTree: tree }),
  selectFile: (path, content) =>
    set({ selectedPath: path, editorContent: content, originalContent: content, isDirty: false }),
  updateEditorContent: (content) =>
    set((state) => ({ editorContent: content, isDirty: content !== state.originalContent })),
  markSaved: (content) => set({ originalContent: content, isDirty: false }),
  pushAgentMessage: (message) =>
    set((state) => ({ agentMessages: [...state.agentMessages, message] })),
  updateAgentResult: (messageId, result) =>
    set((state) => ({
      agentMessages: state.agentMessages.map((message) =>
        message.id === messageId
          ? {
              ...message,
              events: result.events,
              content: result.summary,
            }
          : message
      ),
    })),
  setAgentRunning: (value) => set({ agentRunning: value }),
  appendTerminalEntry: (entry) =>
    set((state) => ({ terminalHistory: [entry, ...state.terminalHistory].slice(0, 20) })),
}));

