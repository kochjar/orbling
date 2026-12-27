import { OrblingStatus } from "../orbling";
import { findPick, type Pick } from "./gallery";
import type { Step } from "./states";
import { useReel } from "./use-reel";

type Talk = { pick: Pick; question: string; reel: Step[] };

const TALKS: Talk[] = [
  {
    pick: findPick("glow")!,
    question: "Can you help me with this?",
    reel: [
      { mood: "thinking", seconds: 6.1 },
      { mood: "asking", seconds: 8.4 },
      { mood: "waiting", seconds: 4.2 },
    ],
  },
  {
    pick: findPick("plush")!,
    question: "Can you look this up?",
    reel: [
      { mood: "reading", seconds: 7.2 },
      { mood: "surprised", seconds: 2.6 },
      { mood: "typing", seconds: 4.6 },
    ],
  },
  {
    pick: findPick("ice-cube")!,
    question: "Can you check it again?",
    reel: [
      { mood: "working", seconds: 8 },
      { mood: "checking", seconds: 6.4 },
      { mood: "typing", seconds: 4.6 },
    ],
  },
];

function ChatCard({ pick, question, reel }: Talk) {
  const mood = useReel(reel);

  return (
    <div className="talk">
      <p>{question}</p>
      <OrblingStatus kind={pick.kind} shape={pick.shape} mood={mood} size={32} />
    </div>
  );
}

export function ChatSection() {
  return (
    <section className="section">
      <h2>In the chat</h2>
      <div className="talks">
        {TALKS.map((talk) => (
          <ChatCard key={talk.pick.id} {...talk} />
        ))}
      </div>
    </section>
  );
}
