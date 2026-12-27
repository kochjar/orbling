import { useState } from "react";
import { PLAIN, type Color } from "./color";
import { PICKS } from "./gallery";
import { Home } from "./home";
import { Studio } from "./studio";
import { useRoute } from "./use-route";

export function App() {
  const { pick, last, open } = useRoute();
  const [colors, setColors] = useState<Record<string, Color>>({});
  const colorOf = (id: string) => colors[id] ?? PLAIN;

  if (!pick) {
    const chosen = last ?? PICKS[0];
    return <Home last={last} chosen={chosen} color={colorOf(chosen.id)} onOpen={open} />;
  }

  function changeColor(color: Color) {
    setColors((current) => ({ ...current, [pick!.id]: color }));
  }

  return <Studio key={pick.id} pick={pick} color={colorOf(pick.id)} onColor={changeColor} onBack={() => open(null)} />;
}
