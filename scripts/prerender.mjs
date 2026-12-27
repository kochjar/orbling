import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const PAGE = new URL("../site/index.html", import.meta.url);
const ROOT = '<div id="root">';

const vite = await createServer({ appType: "custom", server: { middlewareMode: true, ws: false } });
const { App } = await vite.ssrLoadModule("/src/demo/app.tsx");
const body = renderToString(createElement(App));
await vite.close();

const page = await readFile(PAGE, "utf8");
if (!page.includes(`${ROOT}</div>`)) throw new Error("No empty root in the page");
await writeFile(PAGE, page.replace(ROOT, () => ROOT + body));
