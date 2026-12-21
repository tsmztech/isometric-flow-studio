import { createContext, useContext, type ReactNode } from 'react';

/**
 * How solids are drawn. A render style is independent of the theme: any style
 * works in any theme, and a single element can override the stage's style.
 *
 * solid: filled faces separated by tone, no outlines.
 * hollow: faces emptied to a faint tint of their colour, edges drawn as lines.
 */
export type RenderStyle = 'solid' | 'hollow';

export const RENDER_STYLES: { id: RenderStyle; name: string; summary: string }[] = [
  { id: 'solid', name: 'Solid', summary: 'Filled faces separated by tone. No outlines.' },
  {
    id: 'hollow',
    name: 'Hollow',
    summary: 'Faces emptied to a faint tint, with every visible edge drawn as a line.',
  },
];

const RenderStyleContext = createContext<RenderStyle>('solid');

export function RenderStyleProvider({
  style,
  children,
}: {
  style: RenderStyle;
  children: ReactNode;
}) {
  return <RenderStyleContext.Provider value={style}>{children}</RenderStyleContext.Provider>;
}

export const useRenderStyle = () => useContext(RenderStyleContext);
