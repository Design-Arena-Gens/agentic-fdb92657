import { IDEHeader } from "@/components/ide/header";
import { FileExplorer } from "@/components/ide/file-explorer";
import { CodeEditor } from "@/components/ide/code-editor";
import { AIConsole } from "@/components/ide/ai-console";
import { TerminalConsole } from "@/components/ide/terminal-console";
import { Group, Panel, Separator } from "react-resizable-panels";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col gap-6 px-6 py-6">
      <IDEHeader />
      <div className="flex-1">
        <Group orientation="horizontal" className="h-full">
          <Panel defaultSize={20} minSize={16}>
            <FileExplorer />
          </Panel>
          <Separator className="w-px bg-gradient-to-b from-slate-800 via-slate-600 to-slate-800" />
          <Panel defaultSize={45} minSize={30}>
            <CodeEditor />
          </Panel>
          <Separator className="w-px bg-gradient-to-b from-slate-800 via-slate-600 to-slate-800" />
          <Panel defaultSize={35} minSize={24}>
            <Group orientation="vertical" className="h-full">
              <Panel defaultSize={55} minSize={40}>
                <AIConsole />
              </Panel>
              <Separator className="h-px bg-gradient-to-r from-slate-800 via-slate-600 to-slate-800" />
              <Panel defaultSize={45} minSize={30}>
                <TerminalConsole />
              </Panel>
            </Group>
          </Panel>
        </Group>
      </div>
    </main>
  );
}
