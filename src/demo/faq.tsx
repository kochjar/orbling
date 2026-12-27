import type { ReactNode } from "react";
import { Orbling, type Kind } from "../orbling";
import { REPO } from "./nav";

type Entry = { question: string; answer: string; extra?: ReactNode };

const PYRAMIDS: Kind[] = ["clay", "ice", "plush", "nova", "glow"];

function Pyramids() {
  return (
    <div className="pyramids">
      <p>Make it a pyramid</p>
      <div>
        {PYRAMIDS.map((kind) => (
          <Orbling key={kind} kind={kind} shape="pyramid" size={48} />
        ))}
      </div>
      <code>{`<Orbling shape="pyramid" />`}</code>
    </div>
  );
}

const ENTRIES: Entry[] = [
  {
    question: "What is orbling?",
    answer:
      "An animated AI avatar, or mascot, for your chatbot or AI assistant. It shows what the AI is doing, such as thinking, typing, working or asking a question. Use it in place of a loading spinner.",
  },
  {
    question: "Can I make my own?",
    answer:
      "Yes. The code is copied into your project, so you can ask Claude for a new color, material or shape. We asked for a pyramid:",
    extra: <Pyramids />,
  },
  {
    question: "Is it free?",
    answer: "Yes. There is nothing to pay and no account to create.",
  },
  {
    question: "Can I use it at work?",
    answer:
      "Yes, also in products you charge for. Change it as much as you like, and keep the license file with the code.",
  },
  {
    question: "Can I resell it?",
    answer:
      "No. You can't sell orbling itself, for example as an avatar pack, a template or a paid component. Tim Kochjar owns the copyright. The license is MIT with the Commons Clause.",
    extra: <a href={`${REPO}/blob/main/LICENSE`}>Read the license</a>,
  },
  {
    question: "What does it work with?",
    answer:
      "React 18 and newer, including Next.js. It works with any AI model, because your app tells it what to show. This page draws its orblings with vgpu, Vercel's WebGPU library, and falls back to WebGL in older browsers.",
  },
  {
    question: "Does it keep running in the background?",
    answer: "No. It stops when you scroll past it or switch tabs, and holds still for people who prefer less motion.",
  },
];

const SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ENTRIES.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
});

export function Faq() {
  return (
    <section className="section faq" id="faq">
      <h2>Questions</h2>
      <div>
        {ENTRIES.map(({ question, answer, extra }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
            {extra}
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SCHEMA }} />
    </section>
  );
}
