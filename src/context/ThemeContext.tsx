import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** light | dark | system(운영체제 설정 따름). 선택은 이 브라우저에만 저장한다. */
export type ThemeChoice = "light" | "dark" | "system";

const KEY = "finmate.theme";

function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function systemDark() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}

interface ThemeValue {
  choice: ThemeChoice;
  resolved: "light" | "dark";
  toggle: () => void;
  setChoice: (c: ThemeChoice) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(readChoice);
  const [sysDark, setSysDark] = useState<boolean>(systemDark);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const on = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const resolved: "light" | "dark" = choice === "system" ? (sysDark ? "dark" : "light") : choice;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme-switching", "");
    if (choice === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", choice);
    try {
      if (choice === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch {
      /* 저장소를 못 써도 화면은 바뀐다 */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#0e1014" : "#f2f4f6");
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => root.removeAttribute("data-theme-switching"));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [choice, resolved]);

  const setChoice = useCallback((c: ThemeChoice) => setChoiceState(c), []);
  const toggle = useCallback(() => setChoiceState(resolved === "dark" ? "light" : "dark"), [resolved]);

  const value = useMemo(() => ({ choice, resolved, toggle, setChoice }), [choice, resolved, toggle, setChoice]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("ThemeProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}
