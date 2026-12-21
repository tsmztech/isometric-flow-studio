import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { mix } from '../color';
import { playroom } from './themes';
import type { Theme, ToneFamily, ToneName } from './types';

const ThemeContext = createContext<Theme>(playroom);

export function ThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/**
 * Element states as amounts from 0 to 1, so a later animation layer can blend
 * between states as a pure function of time.
 */
export interface StateMix {
  highlight: number;
  dim: number;
  fail: number;
}

export type ElementState = 'normal' | 'highlighted' | 'dimmed' | 'failed';

export const STATE_MIX: Record<ElementState, StateMix> = {
  normal: { highlight: 0, dim: 0, fail: 0 },
  highlighted: { highlight: 1, dim: 0, fail: 0 },
  dimmed: { highlight: 0, dim: 1, fail: 0 },
  failed: { highlight: 0, dim: 0, fail: 1 },
};

export function resolveState(state: ElementState | Partial<StateMix> | undefined): StateMix {
  if (!state) return STATE_MIX.normal;
  if (typeof state === 'string') return STATE_MIX[state];
  return { ...STATE_MIX.normal, ...state };
}

/** How far a fully dimmed element fades into the floor. */
export const DIM_STRENGTH = 0.7;

export const PaintContext = createContext<StateMix>(STATE_MIX.normal);

const KEYS: (keyof ToneFamily)[] = ['top', 'left', 'right', 'rim', 'detail', 'accent', 'line'];

/** The colour family a primitive should paint with, after the element's state is applied. */
export function usePaint(tone: ToneName): ToneFamily {
  const theme = useTheme();
  const state = useContext(PaintContext);
  return useMemo(() => {
    const base = theme.tones[tone];
    if (state.fail === 0 && state.dim === 0) return base;
    const out = { ...base };
    for (const k of KEYS) {
      let c = mix(base[k], theme.state.failed[k], state.fail);
      c = mix(c, theme.floor, state.dim * DIM_STRENGTH);
      out[k] = c;
    }
    return out;
  }, [theme, tone, state.fail, state.dim]);
}
