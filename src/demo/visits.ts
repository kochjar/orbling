import type { BeforeSend } from "@vercel/analytics/react";

const page = new URL(location.href);
const source = page.searchParams.get("s")?.match(/^\w{1,20}$/)?.[0];

if (page.searchParams.has("s")) {
  page.searchParams.delete("s");
  history.replaceState(history.state, "", page);
}

export const withSource: BeforeSend = (event) => {
  if (!source) return event;
  const url = new URL(event.url);
  url.pathname = `/from/${source.toLowerCase()}`;
  return { ...event, url: url.href };
};
