import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  type ReactElement,
  type ReactNode,
} from 'react';
import { depthKey, pathFrom, project, Z_SCALE, type GridPoint } from './projection';
import { RenderStyleProvider, useRenderStyle, type RenderStyle } from './render/style';
import { ThemeProvider, useTheme } from './theme/context';
import type { Theme } from './theme/types';

/**
 * Everything on a stage is drawn in passes, so floor marks never cover solids
 * and labels are never covered by anything:
 * zone (tinted areas and boundaries) → ground (rings, connectors) → shadow →
 * body (sorted back to front) → label (text and badges).
 */
export type Layer = 'zone' | 'ground' | 'shadow' | 'body' | 'label' | 'all';

export interface StageItemProps {
  /** Tile the item stands on. */
  at?: GridPoint;
  /** Set by the Stage. Leave unset when using an element on its own. */
  layer?: Layer;
  /**
   * Draw-order key, larger meaning nearer the viewer. Left unset, it comes
   * from `at`. The scene layer sets it from the floor area each element
   * covers, which matters once elements are wider than a tile.
   */
  depth?: number;
}

/** A rectangle on screen, in screen units. */
export interface View {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface StageInfo {
  /** Pixels per screen unit (half a tile width). */
  unit: number;
}

const StageContext = createContext<StageInfo>({ unit: 40 });
export const useStage = () => useContext(StageContext);

export interface StageProps {
  /** Inclusive tile ranges the picture is made to hold. */
  tiles: { x: readonly [number, number]; y: readonly [number, number] };
  /** Pixels per half tile width: the size of everything on the stage. */
  unit: number;
  theme?: Theme;
  /** How solids are drawn. Defaults to the surrounding setting, or solid. */
  renderStyle?: RenderStyle;
  /**
   * Draw the floor and its grid. The floor has no edge: it fills the picture
   * and runs on past it on every side.
   */
  floor?: boolean;
  /** Space above the floor's back corner, in grid height units. */
  headroom?: number;
  /** Space below the floor's front corner for labels, in screen units. */
  footroom?: number;
  /** Room kept around the outer tiles when the area to show is worked out, in tiles. */
  margin?: number;
  /** The exact area to show, replacing the one worked out from the floor. */
  view?: View;
  /**
   * The part of that area in view, when the picture is closed in on something.
   * The drawing keeps its size on the page: what is in view is drawn larger.
   */
  camera?: View;
  /**
   * Set to true to fill the box the stage is put in, whatever its size. The
   * area in view is fitted inside the box and centred; where the box has
   * another shape, more of the floor shows beside it. Left unset, the drawing
   * has the size `unit` gives it and only shrinks to fit a narrower box.
   */
  fill?: boolean;
  children?: ReactNode;
}

export function Stage({
  tiles,
  unit,
  theme,
  renderStyle,
  floor = true,
  headroom = 1.5,
  footroom = 0.3,
  margin = 0,
  view,
  camera,
  fill = false,
  children,
}: StageProps) {
  const inherited = useTheme();
  const t = theme ?? inherited;
  const inheritedStyle = useRenderStyle();

  const x0 = tiles.x[0] - 0.5 - margin;
  const x1 = tiles.x[1] + 0.5 + margin;
  const y0 = tiles.y[0] - 0.5 - margin;
  const y1 = tiles.y[1] + 0.5 + margin;
  const pad = 0.35;
  const minX = view?.minX ?? project(x0, y1).x - pad;
  const maxX = view?.maxX ?? project(x1, y0).x + pad;
  const minY = view?.minY ?? project(x0, y0).y - headroom * Z_SCALE;
  const maxY = view?.maxY ?? project(x1, y1).y + footroom;
  const width = maxX - minX;
  const height = maxY - minY;

  // The floor has no edge: it and its grid run on past the picture on every
  // side. Both are drawn for what is in view and some way beyond, since a box
  // of another shape shows more than the area asked for.
  const seen = camera ?? { minX, minY, maxX, maxY };
  const spare = fill ? 1 : 0.05;
  const fx0 = seen.minX - (seen.maxX - seen.minX) * spare;
  const fx1 = seen.maxX + (seen.maxX - seen.minX) * spare;
  const fy0 = seen.minY - (seen.maxY - seen.minY) * spare;
  const fy1 = seen.maxY + (seen.maxY - seen.minY) * spare;
  // The grid positions that area reaches: on screen, x is gx - gy and y is (gx + gy) / 2.
  const gx0 = Math.floor(fy0 + fx0 / 2) - 0.5;
  const gx1 = Math.ceil(fy1 + fx1 / 2) + 0.5;
  const gy0 = Math.floor(fy0 - fx1 / 2) - 0.5;
  const gy1 = Math.ceil(fy1 - fx0 / 2) + 0.5;
  // Grid lines run along tile edges.
  const line = Math.max(0.018, 1 / unit);
  const gridLines: string[] = [];
  for (let gx = gx0; gx <= gx1 + 1e-9; gx++) {
    gridLines.push(pathFrom([project(gx, gy0), project(gx, gy1)], false));
  }
  for (let gy = gy0; gy <= gy1 + 1e-9; gy++) {
    gridLines.push(pathFrom([project(gx0, gy), project(gx1, gy)], false));
  }

  const items = Children.toArray(children).filter(isValidElement) as ReactElement<StageItemProps>[];
  const depth = (el: ReactElement<StageItemProps>) =>
    el.props.depth ?? (el.props.at ? depthKey(el.props.at[0], el.props.at[1]) : 0);
  const backToFront = [...items].sort((a, b) => depth(a) - depth(b));
  const pass = (list: ReactElement<StageItemProps>[], layer: Layer) =>
    list.map((el) => cloneElement(el, { layer }));

  return (
    <ThemeProvider theme={t}>
      <RenderStyleProvider style={renderStyle ?? inheritedStyle}>
      <StageContext.Provider value={{ unit }}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={width * unit}
          height={height * unit}
          viewBox={
            camera
              ? `${camera.minX} ${camera.minY} ${camera.maxX - camera.minX} ${camera.maxY - camera.minY}`
              : `${minX} ${minY} ${width} ${height}`
          }
          style={
            fill
              ? { display: 'block', width: '100%', height: '100%' }
              : { display: 'block', maxWidth: '100%', height: 'auto' }
          }
        >
          {floor && (
            <g>
              <rect x={fx0} y={fy0} width={fx1 - fx0} height={fy1 - fy0} fill={t.floor} />
              <path d={gridLines.join('')} fill="none" stroke={t.grid} strokeWidth={line} />
            </g>
          )}
          <g>{pass(items, 'zone')}</g>
          <g>{pass(items, 'ground')}</g>
          <g opacity={t.shadowOpacity}>{pass(items, 'shadow')}</g>
          <g>{pass(backToFront, 'body')}</g>
          <g>{pass(items, 'label')}</g>
        </svg>
      </StageContext.Provider>
      </RenderStyleProvider>
    </ThemeProvider>
  );
}
