"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Volume2 } from "lucide-react";

type Props = {
  ready: boolean;
  leaving: boolean;
  motion: boolean;
  onEnter: (sound: boolean) => void;
  onEntered: () => void;
};

// A tiny crescent made from the same kind of marks as the particle illustrations.
const moon = Array.from({ length: 19 * 19 }, (_, index) => {
  const x = 9 + index % 19 * 3, y = 9 + Math.floor(index / 19) * 3;
  return { x, y, inside: Math.hypot(x - 36, y - 36) < 27 && Math.hypot(x - 47, y - 29) > 24 };
}).filter(point => point.inside);

export default function IntroScreen({ ready, leaving, motion, onEnter, onEntered }: Props) {
  const screen = useRef<HTMLDivElement>(null);
  const soundButton = useRef<HTMLButtonElement>(null);
  const silentButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    screen.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onEntered, motion ? 750 : 100);
    return () => window.clearTimeout(timer);
  }, [leaving, motion, onEntered]);

  const enter = (sound: boolean) => { if (ready && !leaving) onEnter(sound); };
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && ready) { event.preventDefault(); enter(false); }
    if (event.key !== "Tab") return;
    if (!ready || leaving) { event.preventDefault(); return; }
    if (event.shiftKey && (document.activeElement === soundButton.current || document.activeElement === screen.current)) {
      event.preventDefault(); silentButton.current?.focus();
    } else if (!event.shiftKey && document.activeElement === silentButton.current) {
      event.preventDefault(); soundButton.current?.focus();
    }
  };

  return (
    <div ref={screen} className="intro-screen" role="dialog" aria-modal="true" aria-labelledby="intro-title" aria-describedby="intro-status" aria-busy={!ready} tabIndex={-1} data-leaving={leaving} onKeyDown={handleKey}>
      <div className="intro-content">
        <svg className="intro-moon" viewBox="0 0 84 80" aria-hidden="true">
          <g fill="currentColor" fontFamily="monospace" fontSize="4" textAnchor="middle">
            {moon.map(({ x, y }, index) => <text key={index} x={x} y={y}>{index % 7 === 0 ? "+" : "·"}</text>)}
            <text x="62" y="20" fontSize="13">✧</text><text x="73" y="39" fontSize="7">+</text>
          </g>
        </svg>
        <p className="intro-name micro">Wai Yee / the reading</p>
        <h1 id="intro-title">welcome to my<br />little world.</h1>
        <button ref={soundButton} type="button" className="intro-enter" disabled={!ready || leaving} onClick={() => enter(true)}>enter with sound <Volume2 size={13} strokeWidth={1.5} aria-hidden="true" /></button>
        <p id="intro-status" className="intro-status micro" role="status"><span className="intro-status-dot" data-ready={ready} aria-hidden="true" />{ready ? "ready when you are" : "gathering the details"}</p>
      </div>
      <button ref={silentButton} type="button" className="intro-silent" disabled={!ready || leaving} onClick={() => enter(false)}>enter without sound</button>
    </div>
  );
}
