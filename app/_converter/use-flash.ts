import { useEffect, useRef, useState } from "react";

/** A boolean that turns on and switches itself off after `ms`. */
export function useFlash(ms = 2000) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function flash() {
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), ms);
  }
  return [on, flash] as const;
}
