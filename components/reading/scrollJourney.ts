export type JourneyAnchors = {
  story: number;
  work: number;
  workEnd: number;
  skills: number;
  about: number;
  connect: number;
};
export type JourneyStop = { scroll: number; phase: number };
export type PhaseFollower = { value: number; velocity: number };

/** Zero velocity and acceleration at either end of a camera handoff. */
export function smoothUnit(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function createJourneyStops(anchors: JourneyAnchors, viewport: number): JourneyStop[] {
  const stops = [
    { scroll: 0, phase: 0 },
    { scroll: anchors.story, phase: 1 },
    { scroll: Math.min(anchors.story + viewport * .35, anchors.work - viewport * .45), phase: 1 },
    { scroll: anchors.work, phase: 2 },
    { scroll: anchors.workEnd, phase: 2 },
    { scroll: anchors.skills + viewport * .12, phase: 3 },
    { scroll: anchors.about - viewport * .12, phase: 4 },
    { scroll: anchors.connect - viewport * .75, phase: 4 },
    { scroll: anchors.connect - viewport * .12, phase: 5 },
  ];
  // Short viewports and the pre-WebGL fallback can have different section heights.
  for (let i = 1; i < stops.length; i++) stops[i].scroll = Math.max(stops[i].scroll, stops[i - 1].scroll + 1);
  return stops;
}

export function phaseAtScroll(scroll: number, stops: readonly JourneyStop[]) {
  if (!stops.length || scroll <= stops[0].scroll) return 0;
  for (let i = 1; i < stops.length; i++) {
    const end = stops[i], start = stops[i - 1];
    if (scroll <= end.scroll) {
      const t = smoothUnit((scroll - start.scroll) / (end.scroll - start.scroll));
      return start.phase + (end.phase - start.phase) * t;
    }
  }
  return stops[stops.length - 1].phase;
}

/** Exact critically damped response to a fixed target, independent of frame rate. */
export function followPhase(follower: PhaseFollower, target: number, delta: number) {
  const dt = Math.max(0, Math.min(delta, .1)), omega = 2 / .24;
  const offset = follower.value - target, impulse = follower.velocity + omega * offset;
  const decay = Math.exp(-omega * dt);
  follower.value = target + (offset + impulse * dt) * decay;
  follower.velocity = (follower.velocity - omega * impulse * dt) * decay;
  if (Math.abs(follower.value - target) < .00001 && Math.abs(follower.velocity) < .0001) {
    follower.value = target; follower.velocity = 0;
  }
  if (follower.value < 0 || follower.value > 5) {
    follower.value = Math.max(0, Math.min(5, follower.value)); follower.velocity = 0;
  }
  return follower.value;
}

/** Adjacent forms overlap; culling happens only after a form has dissolved. */
export function chapterVisibility(phase: number, chapter: number) {
  return 1 - smoothUnit((Math.abs(phase - chapter) - .15) / .7);
}
