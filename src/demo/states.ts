import type { Mood } from "../orbling";

export type Step = { mood: Mood; seconds: number };

export const REEL: Step[] = [
  { mood: "idle", seconds: 6 },
  { mood: "thinking", seconds: 6.1 },
  { mood: "working", seconds: 4 },
  { mood: "spinning", seconds: 5 },
  { mood: "twirling", seconds: 6.4 },
  { mood: "checking", seconds: 4.8 },
  { mood: "typing", seconds: 4.6 },
  { mood: "asking", seconds: 8.4 },
  { mood: "surprised", seconds: 2.6 },
  { mood: "waiting", seconds: 4.2 },
  { mood: "sleepy", seconds: 5.6 },
  { mood: "error", seconds: 4.8 },
  { mood: "reading", seconds: 3.6 },
  { mood: "rolling", seconds: 6.2 },
];

export const ABOUT: Record<Mood, { name: string; line: string }> = {
  idle: { name: "Idle", line: "Breathes, blinks and looks around." },
  thinking: { name: "Thinking", line: "Spins, then looks around while a dot circles it." },
  working: { name: "Working", line: "Turns into a gear." },
  spinning: { name: "Spin", line: "Winds up and spins round once." },
  twirling: { name: "Double spin", line: "Spins round twice in one go." },
  checking: { name: "Checklist", line: "Ticks things off, one at a time." },
  typing: { name: "Typing", line: "Turns into three dots." },
  asking: { name: "Asking", line: "Shows a question mark, then one lands on its head." },
  surprised: { name: "Surprised", line: "Jumps." },
  waiting: { name: "Waiting", line: "Looks down and waits for an answer." },
  sleepy: { name: "Sleepy", line: "Nods off." },
  error: { name: "Error", line: "Shakes its head and glows red." },
  reading: { name: "Reading", line: "Reads line by line." },
  rolling: { name: "Roll", line: "Rolls on the spot." },
  watching: { name: "Watching", line: "Follows your pointer with its eyes." },
};

export const ALL_MOODS = Object.keys(ABOUT) as Mood[];
