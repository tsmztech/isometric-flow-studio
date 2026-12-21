import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import type { View } from '../lib';

/** How much closer or further one press of a zoom button goes. */
const PRESS = 1.5;
/** The least a viewer can close in to, in screen units: about two tiles across. */
const CLOSEST = { width: 5, height: 3.2 };
/** How far a pointer travels, in pixels, before a press counts as a drag and not a pick. */
const SLACK = 4;

interface Place {
  x: number;
  y: number;
}

const widthOf = (v: View) => v.maxX - v.minX;
const heightOf = (v: View) => v.maxY - v.minY;
const same = (a: View, b: View) =>
  Math.abs(a.minX - b.minX) +
    Math.abs(a.minY - b.minY) +
    Math.abs(a.maxX - b.maxX) +
    Math.abs(a.maxY - b.maxY) <
  1e-9;

/** The narrowest and the widest a view of this diagram may be. */
function limits(whole: View) {
  const widest = widthOf(whole);
  const shape = widest / heightOf(whole);
  return { widest, least: Math.min(widest, Math.max(CLOSEST.width, CLOSEST.height * shape)) };
}

/** A view of the given width around a middle, which is kept inside the diagram. */
function around(middle: Place, width: number, shape: number, whole: View): View {
  const x = Math.min(whole.maxX, Math.max(whole.minX, middle.x));
  const y = Math.min(whole.maxY, Math.max(whole.minY, middle.y));
  const height = width / shape;
  return { minX: x - width / 2, minY: y - height / 2, maxX: x + width / 2, maxY: y + height / 2 };
}

/** Pixels for one screen unit, when the view is fitted inside the box. */
const scaleOf = (v: View, box: DOMRect) =>
  Math.min(box.width / widthOf(v), box.height / heightOf(v));

/**
 * The view that is `factor` times closer than `from`, with the place that was
 * under the pointer at `was` now under the pointer at `is`. One function does
 * dragging (factor 1), zooming about a pointer (`was` and `is` alike) and a
 * pinch (both at once).
 */
function moved(from: View, whole: View, box: DOMRect, factor: number, was: Place, is: Place): View {
  const { widest, least } = limits(whole);
  const shape = widthOf(from) / heightOf(from);
  const before = scaleOf(from, box);
  const held = {
    x: (from.minX + from.maxX) / 2 + (was.x - box.left - box.width / 2) / before,
    y: (from.minY + from.maxY) / 2 + (was.y - box.top - box.height / 2) / before,
  };
  const width = Math.min(widest, Math.max(least, widthOf(from) / factor));
  const after = before * (widthOf(from) / width);
  return around(
    {
      x: held.x - (is.x - box.left - box.width / 2) / after,
      y: held.y - (is.y - box.top - box.height / 2) / after,
    },
    width,
    shape,
    whole,
  );
}

/**
 * The viewer's own view of a diagram: dragging, zooming and fitting.
 *
 * It holds one thing, the area of screen in view, and only while the viewer
 * has moved it. Until then, and again after Fit, the view is the one the
 * diagram gives (`shown`). The diagram stays a pure function of its inputs:
 * this view is one of them.
 */
export function useView(
  /** The box the diagram fills. */
  box: RefObject<HTMLElement | null>,
  /** What the diagram shows when the viewer has not moved it. */
  shown: View,
  /** The whole diagram: the furthest out a viewer can go. */
  whole: View,
  /** Whether turning the wheel zooms. A pinch always does. */
  wheel: boolean,
) {
  const [own, setOwn] = useState<View>();
  const [dragging, setDragging] = useState(false);
  const now = useRef({ shown, whole, wheel });
  now.current = { shown, whole, wheel };

  // A diagram laid out again, for a box of another shape, is shown as it comes.
  useEffect(() => setOwn(undefined), [whole]);

  /** Changes the view, leaving it alone when nothing would change. */
  const change = (to: (from: View) => View) =>
    setOwn((is) => {
      const from = is ?? now.current.shown;
      const next = to(from);
      return same(next, from) ? is : next;
    });

  // The wheel has to be listened to directly: only then can it be kept from scrolling the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // A pinch on a trackpad arrives as a wheel with the control key down.
      if (!now.current.wheel && !e.ctrlKey) return;
      e.preventDefault();
      const lines = e.deltaMode === 1 ? 16 : 1;
      const factor = Math.exp(-e.deltaY * lines * (e.ctrlKey ? 0.01 : 0.0018));
      const at = { x: e.clientX, y: e.clientY };
      const rect = el.getBoundingClientRect();
      change((from) => moved(from, now.current.whole, rect, factor, at, at));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [box]);

  // Pointers that are down, and where the view was when the last of them changed.
  const pointers = useRef(new Map<number, Place>());
  const grip = useRef<{ view: View; at: Place; spread: number } | null>(null);
  const dragged = useRef(false);

  const hold = () => {
    const pts = [...pointers.current.values()];
    const at = {
      x: pts.reduce((sum, p) => sum + p.x, 0) / pts.length,
      y: pts.reduce((sum, p) => sum + p.y, 0) / pts.length,
    };
    const spread = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    return { at, spread };
  };
  const take = (view: View) => {
    grip.current = pointers.current.size > 0 ? { view, ...hold() } : null;
  };

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (pointers.current.size === 0) dragged.current = false;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      take(own ?? shown);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (!pointers.current.has(e.pointerId) || !grip.current) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const from = grip.current;
      const { at, spread } = hold();
      if (!dragged.current) {
        const far = Math.hypot(at.x - from.at.x, at.y - from.at.y);
        if (far < SLACK && Math.abs(spread - from.spread) < SLACK) return;
        dragged.current = true;
        setDragging(true);
        // From here on the pointer is followed even when it leaves the box.
        for (const id of pointers.current.keys()) {
          try {
            e.currentTarget.setPointerCapture(id);
          } catch {
            // A pointer that is already gone cannot be followed.
          }
        }
      }
      const factor = from.spread > 0 && spread > 0 ? spread / from.spread : 1;
      const rect = e.currentTarget.getBoundingClientRect();
      const next = moved(from.view, whole, rect, factor, from.at, at);
      setOwn((is) => (same(next, is ?? shown) ? is : next));
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      pointers.current.delete(e.pointerId);
      take(own ?? shown);
      if (pointers.current.size === 0) setDragging(false);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
      pointers.current.delete(e.pointerId);
      take(own ?? shown);
      if (pointers.current.size === 0) setDragging(false);
    },
    // The click that ends a drag picks nothing.
    onClickCapture: (e: ReactMouseEvent<HTMLElement>) => {
      if (!dragged.current) return;
      dragged.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };

  const press = (factor: number) =>
    change((from) => {
      const { widest, least } = limits(now.current.whole);
      const width = Math.min(widest, Math.max(least, widthOf(from) / factor));
      return around(
        { x: (from.minX + from.maxX) / 2, y: (from.minY + from.maxY) / 2 },
        width,
        widthOf(from) / heightOf(from),
        now.current.whole,
      );
    });

  const { widest, least } = limits(whole);
  const width = widthOf(own ?? shown);

  return {
    /** The view the viewer has chosen. Unset while the diagram's own view is shown. */
    view: own,
    handlers,
    dragging,
    zoomIn: () => press(PRESS),
    zoomOut: () => press(1 / PRESS),
    /** Back to the view the diagram gives. */
    fit: () => setOwn(undefined),
    canZoomIn: width > least + 1e-6,
    canZoomOut: width < widest - 1e-6,
  };
}
