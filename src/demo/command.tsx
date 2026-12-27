import { Check, Copy } from "lucide-react";
import { useCopyFeedback } from "@/components/arc/lib/use-copy-feedback";
import { COMMAND } from "./prompt";

export function Command() {
  const { state, copy } = useCopyFeedback();
  const Icon = state === "copied" ? Check : Copy;

  return (
    <button className="command" aria-label="Copy the command" onClick={() => copy(COMMAND)}>
      <code>{COMMAND}</code>
      <Icon size={15} strokeWidth={1.8} />
    </button>
  );
}
