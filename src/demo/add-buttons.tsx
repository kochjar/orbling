import type { ReactNode } from "react";
import { useCopyFeedback } from "@/components/arc/lib/use-copy-feedback";
import type { Color } from "./color";
import type { Pick } from "./gallery";
import { ClaudeIcon, CodexIcon, DoneIcon } from "./icons";
import { promptFor } from "./prompt";

function AddButton({ tool, icon, prompt }: { tool: string; icon: ReactNode; prompt: string }) {
  const { state, copy } = useCopyFeedback(2400);

  return (
    <button className="add" data-state={state} onClick={() => copy(prompt)}>
      <span className="add-face">
        {icon}
        Add with {tool}
      </span>
      <span className="add-face add-done" role="status">
        {state === "copied" && <DoneIcon />}
        {state === "copied" && `Paste in ${tool}`}
        {state === "error" && "Could not copy"}
      </span>
    </button>
  );
}

export function AddButtons({ pick, color }: { pick: Pick; color: Color }) {
  const prompt = promptFor(pick, color);

  return (
    <div className="adds">
      <AddButton tool="Claude" icon={<ClaudeIcon />} prompt={prompt} />
      <AddButton tool="Codex" icon={<CodexIcon />} prompt={prompt} />
    </div>
  );
}
