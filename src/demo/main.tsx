import { Analytics } from "@vercel/analytics/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { followSystem } from "./theme";
import { withSource } from "./visits";
import "@/components/arc/tokens.css";
import "./demo.css";

followSystem();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Analytics beforeSend={withSource} />
  </StrictMode>,
);
