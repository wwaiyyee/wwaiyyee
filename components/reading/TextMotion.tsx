"use client";

import { createElement, Fragment, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

type Mode = "flow" | "hero" | "narrative" | "stage";
type Props = {
  as?: "p" | "h1" | "h2" | "h3" | "span" | "div";
  text: string | readonly string[];
  motion: boolean;
  id?: string;
  className?: string;
  mode?: Mode;
  trigger?: string;
  detail?: "lines" | "words" | "chars";
};

/** A reversible entrance, readable hold, and exit, with responsive line masks and a single accessible text label. */
export default function TextMotion({ as = "p", text, motion, id, className = "", mode = "flow", trigger, detail = "lines" }: Props) {
  const element = useRef<HTMLElement>(null);
  const textKey = typeof text === "string" ? text : text.join(" ");
  useGSAP(() => {
    if (!motion || !element.current) return;
    // Resolve section ancestors before entering GSAP's element-scoped selector context.
    const scrollTarget = trigger ? document.querySelector<HTMLElement>(trigger) : mode === "hero" ? document.getElementById("home") : element.current;
    if (!scrollTarget) return;
    const split = SplitText.create(element.current, {
      type: detail === "chars" ? "lines,words,chars" : "lines,words",
      linesClass: "motion-line",
      wordsClass: "motion-word",
      charsClass: "motion-char",
      mask: "lines",
      autoSplit: true,
      aria: "auto",
      onSplit(self) {
        const targets = self[detail];
        if (mode === "hero") {
          return gsap.to(targets, {
            yPercent: -125, opacity: 0, rotationX: 28,
            stagger: { amount: .18 }, ease: "power2.in",
            scrollTrigger: { trigger: scrollTarget, start: "top -8%", end: "top -65%", scrub: .55 },
          });
        }
        const desktop = window.matchMedia("(min-width: 900px)").matches;
        const staged = mode === "stage" && desktop, narrative = mode === "narrative" && desktop;
        const short = (element.current?.offsetHeight ?? 0) < 80;
        const entrance = staged ? .12 : .18, stagger = staged ? .05 : .08;
        const exitAt = staged ? .87 : narrative ? .8 : short ? .9 : .77;
        const exitDuration = staged ? .08 : narrative ? .12 : short ? .06 : .15;
        const exitStagger = staged ? .05 : short ? .04 : .08;
        const sequence = gsap.timeline({
          scrollTrigger: {
            trigger: !desktop && (mode === "stage" || mode === "narrative") ? element.current : scrollTarget,
            start: staged ? "top 85%" : narrative ? "top 72%" : "top 94%",
            end: staged || narrative ? "bottom top" : "bottom 4%",
            scrub: .45,
            invalidateOnRefresh: true,
          },
        });
        sequence.fromTo(targets,
          { yPercent: 115, opacity: .05, rotationX: -28, filter: "blur(2px)" },
          { yPercent: 0, opacity: 1, rotationX: 0, filter: "blur(0px)", duration: entrance, stagger: { amount: stagger }, ease: "power2.out" }, 0);
        sequence.to(targets, {
          yPercent: -120, opacity: 0, rotationX: 24, filter: "blur(2px)",
          duration: exitDuration, stagger: { amount: exitStagger }, ease: "power2.in",
        }, exitAt);
        return sequence;
      },
    });
    return () => split.revert();
  }, { scope: element, dependencies: [motion, textKey, mode, trigger, detail], revertOnUpdate: true });

  const content = typeof text === "string" ? text : text.map((line, index) => createElement(Fragment, { key: index }, index > 0 ? createElement("br") : null, index > 0 ? " " : null, line));
  return createElement(as, { key: textKey, ref: element, id, className: `motion-copy ${className}`.trim(), "data-text-mode": mode }, content);
}
