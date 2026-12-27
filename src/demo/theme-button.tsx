import { Moon, Sun } from "lucide-react";
import { setGround, useGround } from "./theme";

export function ThemeButton() {
  const dark = useGround() === "dark";

  function toggle() {
    setGround(dark ? "light" : "dark");
  }

  return (
    <button
      className="theme"
      aria-label="Dark mode"
      title={dark ? "Light mode" : "Dark mode"}
      aria-pressed={dark}
      onClick={toggle}
    >
      <Sun size={17} strokeWidth={1.7} />
      <Moon size={17} strokeWidth={1.7} />
    </button>
  );
}
