import { useCallback, useEffect, useRef, useState } from 'react';
import type { SceneAnimation } from '../lib';

/**
 * What the viewer is doing: showing a finished picture, playing a step, or,
 * while every step is played in a row, resting on a finished picture before
 * the next one.
 */
type Phase = 'still' | 'playing' | 'resting';

interface Where {
  /** -1 before the first step. */
  step: number;
  phase: Phase;
  /** Seconds into the timeline. Only read while a step is playing. */
  time: number;
  /** Every step is being played in a row. */
  all: boolean;
}

/**
 * Where a viewer is in a guided flow, and the viewer's clock.
 *
 * The diagram is a pure function of the scene and a time, so the whole job
 * here is to choose that time. Going to a step plays it from its first beat to
 * its finished picture and stops there. Going back shows the finished picture
 * of the step before, at once. Playing all goes on from step to step, resting
 * on each finished picture for as long as `rest` says. With motion off, every
 * step is shown as its finished picture.
 */
export function useGuide(
  film: SceneAnimation,
  motion: boolean,
  /** Seconds a finished step rests before the next one, while every step is played. */
  rest: (step: number) => number,
  /** The step to open on, as its finished picture. */
  startAt = -1,
) {
  const last = film.steps.length - 1;
  const within = useCallback(
    (k: number) => (Number.isFinite(k) ? Math.min(last, Math.max(-1, Math.round(k))) : -1),
    [last],
  );

  /** Where the viewer is once they have gone to a step. */
  const begin = useCallback(
    (to: number, all: boolean, still = false): Where => {
      const step = within(to);
      if (step < 0) return { step, phase: 'still', time: 0, all: false };
      if (still || !motion) {
        const on = all && step < last;
        return { step, phase: on ? 'resting' : 'still', time: 0, all: on };
      }
      return { step, phase: 'playing', time: film.steps[step].start, all };
    },
    [film, motion, last, within],
  );

  const [where, setWhere] = useState<Where>(() => begin(startAt, false, true));
  const now = useRef(where);
  now.current = where;
  const resting = useRef(rest);
  resting.current = rest;

  /** A step that is playing, a moment later. */
  const later = useCallback(
    (w: Where, passed: number): Where => {
      const time = w.time + passed;
      if (time < film.steps[w.step].end) return { ...w, time };
      if (w.all && w.step < last) return { ...w, phase: 'resting' };
      return { ...w, phase: 'still', all: false };
    },
    [film, last],
  );

  const running = where.phase !== 'still';
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let before = performance.now();
    let waiting: Where | undefined;
    let rested = 0;
    const tick = (stamp: number) => {
      // A page that was hidden for a while carries on from where it was.
      const passed = Math.min(0.5, (stamp - before) / 1000);
      before = stamp;
      const w = now.current;
      if (w.phase === 'playing') {
        // Worked out from the state as it is then: whatever the viewer has
        // just pressed comes first, and is not overwritten.
        setWhere((is) => (is.phase === 'playing' ? later(is, passed) : is));
      } else if (w.phase === 'resting') {
        if (waiting !== w) {
          waiting = w;
          rested = 0;
        }
        rested += passed;
        if (rested >= resting.current(w.step)) {
          rested = 0;
          setWhere((is) => (is === w ? begin(w.step + 1, true) : is));
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, later, begin]);

  // Asked from outside for another step, by the address for instance: show it.
  const asked = useRef(startAt);
  useEffect(() => {
    if (asked.current === startAt) return;
    asked.current = startAt;
    setWhere((is) => (within(startAt) === is.step ? is : begin(startAt, false, true)));
  }, [startAt, begin, within]);

  const { step, phase, all } = where;
  const times = step >= 0 ? film.steps[step] : undefined;
  const time = !times
    ? 0
    : phase === 'playing'
      ? Math.min(times.end, Math.max(times.start, where.time))
      : times.end;

  return {
    step,
    time,
    playing: phase === 'playing',
    /** Every step is being played in a row. */
    all,
    atStart: step < 0,
    atEnd: step === last,
    /** Play a step from its first beat. */
    go: (to: number) => setWhere(begin(to, false)),
    next: () => setWhere((is) => begin(is.step + 1, false)),
    /** The finished picture of the step before: nothing is played backwards. */
    back: () => setWhere((is) => begin(is.step - 1, false, true)),
    replay: () => setWhere((is) => begin(is.step, false)),
    /**
     * Play every step from here to the last, or stop doing so. From the last
     * step it begins again at the first.
     */
    playAll: () =>
      setWhere((is) => {
        if (is.all) return { ...is, phase: 'still', all: false };
        if (is.phase === 'playing' && is.step < last) return { ...is, all: true };
        return begin(is.step >= last ? 0 : is.step + 1, true);
      }),
  };
}
