export type Mood =
  | "idle"
  | "thinking"
  | "working"
  | "spinning"
  | "twirling"
  | "checking"
  | "typing"
  | "asking"
  | "surprised"
  | "waiting"
  | "sleepy"
  | "error"
  | "reading"
  | "rolling"
  | "watching";

export type Act =
  | "idle"
  | "spin"
  | "ponder"
  | "gear"
  | "whirl"
  | "twirl"
  | "tick"
  | "dots"
  | "wonder"
  | "stamp"
  | "surprise"
  | "down"
  | "sleep"
  | "shake"
  | "read"
  | "roll"
  | "watch";

type MoodSpec = { label: string; loop: Act[]; intro?: Act };

export const MOODS: Record<Mood, MoodSpec> = {
  idle: { label: "Idle", loop: ["idle"] },
  thinking: { label: "Thinking…", intro: "spin", loop: ["ponder"] },
  working: { label: "Working…", loop: ["gear"] },
  spinning: { label: "Looking into it…", loop: ["whirl"] },
  twirling: { label: "Looking into it…", loop: ["twirl"] },
  checking: { label: "Working through the list…", loop: ["tick"] },
  typing: { label: "Typing…", loop: ["dots"] },
  asking: { label: "Asking a question…", loop: ["wonder", "stamp"] },
  surprised: { label: "Found something…", loop: ["surprise"] },
  waiting: { label: "Waiting for your answer…", loop: ["down"] },
  sleepy: { label: "Waiting…", loop: ["sleep"] },
  error: { label: "Something went wrong", loop: ["shake"] },
  reading: { label: "Reading…", loop: ["read"] },
  rolling: { label: "Thinking…", loop: ["roll"] },
  watching: { label: "Watching…", loop: ["watch"] },
};

export const MOOD_NAMES = Object.keys(MOODS) as Mood[];
