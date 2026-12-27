import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  aboutElement,
  animateScene,
  Diagram,
  PACING,
  readable,
  toldLines,
  wholeScene,
  type RenderStyle,
  type Scene,
  type Theme,
} from '../lib';
import { ElementPanel } from './ElementPanel';
import { useGuide } from './useGuide';
import { useView } from './useView';
import './viewer.css';

export interface FlowViewerProps {
  /** A scene with steps. A step's `name`, `title`, `text` and `keyPoint` are what the viewer reads. */
  scene: Scene;
  theme: Theme;
  /** The themes offered in the switcher. Left unset, or with one theme, there is no switcher. */
  themes?: Theme[];
  onTheme?: (theme: Theme) => void;
  renderStyle?: RenderStyle;
  /** Set to true for a page that is only the viewer: it takes the keys wherever the focus is. */
  wholePage?: boolean;
  /** The step to open on, shown as its finished picture: 0 is the first, -1 the picture before it. */
  step?: number;
  /** Called with the step the viewer is on, each time it changes. */
  onStep?: (step: number) => void;
  /** Set to true to open on the whole diagram, in explore mode. */
  explore?: boolean;
  /** Called with whether the viewer is in explore mode, each time that changes. */
  onExplore?: (explore: boolean) => void;
}

/** The size the diagram is laid out for. The picture then fills its box, whatever its size. */
const UNIT = 32;

/** Whether the viewer has asked their device for less motion. */
function useLessMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [less, setLess] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setLess(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return less;
}

/** The shape of a box on the page, as width over height, kept up to date. */
function useShape() {
  const box = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<number>();
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el;
      // Rounded, so that a small change of width does not lay the flow out again.
      if (w > 0 && h > 0) setShape(Math.round((w / h) * 20) / 20);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [box, shape] as const;
}

const paragraphs = (text: string | undefined) =>
  (text ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const words = (...texts: (string | undefined)[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length;

const icon = {
  'aria-hidden': true,
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/**
 * The flow viewer: one scene, read in two ways.
 *
 * Guided: a stepped scene one step at a time. The diagram has the full width,
 * and under it are every step by name, the explanation of the step in view
 * and the buttons that move between steps.
 *
 * Explore: the whole diagram standing still, to move around in. Picking a
 * part says what it is, what it is joined to and which steps it takes part
 * in, and each of those steps can be played from there.
 *
 * In both, the picture can be dragged and zoomed, and Fit gives it back.
 *
 * It has no diagram logic of its own. It holds a step, a time, a view and a
 * picked part, and hands them to `Diagram`. The view that follows what is
 * there, and arrows that turn to point the way the last thing travelled, are
 * settings of the timeline.
 */
export function FlowViewer({
  scene,
  theme,
  themes,
  onTheme,
  renderStyle,
  wholePage = false,
  step: startAt = -1,
  onStep,
  explore = false,
  onExplore,
}: FlowViewerProps) {
  const [frame, shape] = useShape();
  const film = useMemo(
    () => animateScene(scene, { unit: UNIT }, { cameraFollows: true, shape }),
    [scene, shape],
  );
  const motion = !useLessMotion();
  const steps = scene.steps ?? [];
  const total = steps.length;

  // Playing every step: each is given time to be read, counted from when it begins.
  const rest = useCallback(
    (k: number) => {
      const s = steps[k];
      const read = Math.min(
        PACING.read.most,
        PACING.read.base + PACING.read.perWord * words(s?.title, s?.text, s?.keyPoint),
      );
      const played = motion ? film.steps[k].end - film.steps[k].start : 0;
      return Math.max(PACING.restAtLeast, read - played);
    },
    [steps, film, motion],
  );
  const guide = useGuide(film, motion, rest, startAt);
  const { step } = guide;
  const current = step >= 0 ? steps[step] : undefined;
  const coming = step < total - 1 ? steps[step + 1] : undefined;

  const told = useRef(onStep);
  told.current = onStep;
  useEffect(() => told.current?.(step), [step]);

  // --- Explore -------------------------------------------------------------------
  const [mode, setMode] = useState<'guided' | 'explore'>(explore ? 'explore' : 'guided');
  // A scene without steps has nothing to guide through.
  const exploring = total === 0 || mode === 'explore';
  const askedMode = useRef(explore);
  useEffect(() => {
    if (askedMode.current === explore) return;
    askedMode.current = explore;
    setMode(explore ? 'explore' : 'guided');
  }, [explore]);
  const toldMode = useRef(onExplore);
  toldMode.current = onExplore;
  useEffect(() => toldMode.current?.(exploring), [exploring]);

  const whole = useMemo(() => wholeScene(scene), [scene]);
  const map = useMemo(
    () =>
      exploring ? animateScene(whole, { unit: UNIT }, { cameraFollows: true, shape }) : undefined,
    [whole, shape, exploring],
  );
  const [picked, setPicked] = useState<string>();
  const parts = useMemo(() => {
    const drawn = new Set(map?.layouts[0].elements.map((l) => l.element.id));
    return whole.elements.filter((e) => drawn.has(e.id));
  }, [map, whole]);
  const facts = useMemo(
    () => (picked !== undefined ? aboutElement(scene, picked) : undefined),
    [scene, picked],
  );
  /** The lines with their text written: those of the picked part. */
  const written = useMemo(() => toldLines(scene, picked), [scene, picked]);
  /** Leave the whole diagram and play a step. */
  const play = (k: number) => {
    setMode('guided');
    guide.go(k);
  };

  // --- The viewer's own view -------------------------------------------------------
  const drawn = map ?? film;
  const view = useView(
    frame,
    map ? map.at(0).camera : film.at(guide.time).camera,
    drawn.view,
    exploring,
  );
  // A step that begins is shown the way the flow frames it, whatever the viewer had in view.
  const { fit } = view;
  useEffect(() => fit(), [exploring, step]);
  useEffect(() => {
    if (guide.playing) fit();
  }, [guide.playing]);

  const onKey = (e: { key: string; target: EventTarget | null }): boolean => {
    const tag = (e.target as HTMLElement | null)?.tagName ?? '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return false;
    if (e.key === '+' || e.key === '=') {
      view.zoomIn();
    } else if (e.key === '-') {
      view.zoomOut();
    } else if (e.key === '0') {
      view.fit();
    } else if (exploring) {
      if (e.key !== 'Escape' || picked === undefined) return false;
      setPicked(undefined);
    } else if (e.key === 'ArrowRight') {
      if (!guide.atEnd) guide.next();
    } else if (e.key === 'ArrowLeft') {
      if (!guide.atStart) guide.back();
    } else if (e.key === 'Home') {
      guide.go(-1);
    } else if (e.key === 'r' || e.key === 'R') {
      if (!guide.atStart && motion) guide.replay();
    } else if (e.key === ' ') {
      // On a button or a link, Space presses it.
      if (tag === 'BUTTON' || tag === 'A') return false;
      if (total > 0) guide.playAll();
    } else {
      return false;
    }
    return true;
  };
  const pressed = (e: KeyboardEvent | ReactKeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (onKey(e)) e.preventDefault();
  };

  // A page that is only the viewer takes the keys wherever the focus is.
  useEffect(() => {
    if (!wholePage) return;
    const listen = (e: KeyboardEvent) => pressed(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  });

  const accent = theme.state.highlight;
  const vars = {
    '--fv-page': theme.page,
    '--fv-stage': theme.background,
    '--fv-panel': theme.floor,
    '--fv-text': theme.text,
    '--fv-muted': theme.textMuted,
    '--fv-border': theme.border,
    '--fv-accent': accent,
    // Text on the main button: whichever of the theme's two extremes reads better on it.
    '--fv-on-accent': readable(accent, theme.text, theme.page),
    '--fv-font': theme.font,
  } as CSSProperties;

  const Title = wholePage ? 'h1' : 'h3';
  const Heading = wholePage ? 'h2' : 'h4';
  const body = paragraphs(current ? current.text : scene.intro);
  const picking = themes && themes.length > 1 && onTheme ? themes : undefined;

  /** Every step as a numbered dot with its name. */
  const strip = (mark: (k: number) => string, say: (k: number) => string, go: (k: number) => void) => (
    <nav aria-label="All steps">
      <ol className="fv-steps">
        {steps.map((s, k) => (
          <li key={k} className={mark(k)}>
            <button
              type="button"
              aria-current={!exploring && k === step ? 'step' : undefined}
              aria-label={`Step ${k + 1}${s.name || s.title ? `: ${s.name ?? s.title}` : ''}${say(k)}`}
              title={s.title}
              onClick={() => go(k)}
            >
              <b>{k + 1}</b>
              {s.name && <span>{s.name}</span>}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );

  return (
    <div className="fv" style={vars} onKeyDown={wholePage ? undefined : pressed}>
      <header className="fv-head">
        <div className="fv-titles">
          <Title>{scene.title ?? 'Untitled'}</Title>
          {scene.subtitle && <p>{scene.subtitle}</p>}
        </div>
        {total > 0 && (
          <div className="fv-mode" role="group" aria-label="How to read this flow">
            <button
              type="button"
              aria-pressed={!exploring}
              className={exploring ? '' : 'on'}
              onClick={() => setMode('guided')}
            >
              Guided
            </button>
            <button
              type="button"
              aria-pressed={exploring}
              className={exploring ? 'on' : ''}
              onClick={() => setMode('explore')}
            >
              Explore
            </button>
          </div>
        )}
        {picking && onTheme && (
          <>
            <div className="fv-themes" role="radiogroup" aria-label="Theme">
              {picking.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === theme.id}
                  className={t.id === theme.id ? 'on' : ''}
                  onClick={() => onTheme(t)}
                >
                  <i aria-hidden="true" style={{ background: t.tones.compute.top }} />
                  {t.name}
                </button>
              ))}
            </div>
            <label className="fv-theme-pick">
              <i aria-hidden="true" style={{ background: theme.tones.compute.top }} />
              <span className="fv-unseen">Theme</span>
              <select
                value={theme.id}
                onChange={(e) => {
                  const picked = picking.find((t) => t.id === e.target.value);
                  if (picked) onTheme(picked);
                }}
              >
                {picking.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </header>

      <section className={`fv-stage${exploring ? ' exploring' : ''}`} aria-label="Diagram">
        <div className="fv-view">
          <div
            className={`fv-frame${view.dragging ? ' dragging' : ''}`}
            ref={frame}
            // A phone's page still scrolls past a guided diagram nobody has zoomed.
            style={{ touchAction: exploring || view.view ? 'none' : 'pan-y' }}
            {...view.handlers}
            onClick={(e) => {
              // A click on the empty floor lets go of the picked part.
              if (exploring && !(e.target as Element).closest('[data-pick]')) setPicked(undefined);
            }}
          >
            {map ? (
              <Diagram
                scene={whole}
                unit={UNIT}
                animation={map}
                theme={theme}
                renderStyle={renderStyle}
                fill
                camera={view.view}
                picked={picked}
                onPick={setPicked}
                told={written}
              />
            ) : (
              <Diagram
                scene={scene}
                unit={UNIT}
                time={guide.time}
                animation={film}
                theme={theme}
                renderStyle={renderStyle}
                fill
                camera={view.view}
              />
            )}
          </div>
          {exploring && (
            <p className="fv-tip">Drag to move · Scroll to zoom · Pick anything to see what it does</p>
          )}
          <div className="fv-zoom" role="group" aria-label="Zoom">
            <button
              type="button"
              className="fv-zoom-step"
              aria-label="Zoom out"
              onClick={view.zoomOut}
              disabled={!view.canZoomOut}
            >
              <svg {...icon} width="18" height="18" viewBox="0 0 18 18" strokeWidth="2.2">
                <path d="M4 9h10" />
              </svg>
            </button>
            <button
              type="button"
              className="fv-zoom-step"
              aria-label="Zoom in"
              onClick={view.zoomIn}
              disabled={!view.canZoomIn}
            >
              <svg {...icon} width="18" height="18" viewBox="0 0 18 18" strokeWidth="2.2">
                <path d="M4 9h10M9 4v10" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={exploring ? 'Fit the whole diagram' : 'Fit this step'}
              onClick={view.fit}
              disabled={!view.view}
            >
              Fit
            </button>
          </div>
        </div>
        {exploring && (
          <ElementPanel
            elements={parts}
            facts={facts}
            steps={steps}
            onPick={setPicked}
            onPlay={play}
            heading={Heading}
          />
        )}
      </section>

      {exploring && total > 0 && (
        <section className="fv-panel fv-jump" aria-label="Steps">
          {strip(
            (k) => (facts?.steps.includes(k) ? 'in' : ''),
            (k) =>
              facts?.steps.includes(k)
                ? `, ${facts.element.label ?? facts.element.id} takes part`
                : '',
            play,
          )}
          <button type="button" className="fv-begin" onClick={() => play(0)}>
            Start the guided flow
          </button>
        </section>
      )}

      {!exploring && (
      <section className="fv-panel" aria-label="Steps and explanation">
        {strip(
          (k) => (k === step ? 'on' : k < step ? 'done' : ''),
          () => '',
          guide.go,
        )}

        <div className="fv-row">
          <div className="fv-read" aria-live="polite">
            <div className="fv-words">
            <p className="fv-count">
              {current
                ? `Step ${step + 1} of ${total}`
                : `Before you start · ${total} ${total === 1 ? 'step' : 'steps'}`}
            </p>
            <Heading>{current ? (current.title ?? `Step ${step + 1}`) : 'What this is about'}</Heading>
            {body.map((p, k) => (
              <p key={`${step}.${k}`}>{p}</p>
            ))}
            {!current && body.length === 0 && total > 0 && (
              <p>Press Start to see the first step.</p>
            )}
            </div>
            {current?.keyPoint && (
              <aside className="fv-key">
                <p className="fv-count">Key point</p>
                <p>{current.keyPoint}</p>
              </aside>
            )}
          </div>

          {total > 0 && (
            <div className="fv-controls">
              <button
                type="button"
                className="fv-next"
                onClick={guide.atEnd ? () => guide.go(-1) : guide.next}
              >
                <span>
                  <b>{guide.atEnd ? 'Start again' : guide.atStart ? 'Start' : 'Next'}</b>
                  <small>
                    {guide.atEnd
                      ? 'Back to the beginning'
                      : (coming?.title ?? coming?.name ?? `Step ${step + 2}`)}
                  </small>
                </span>
                <svg {...icon} width="22" height="22" viewBox="0 0 22 22" strokeWidth="2.4">
                  <path d={guide.atEnd ? 'M4 11a7 7 0 1 0 2.2-5.1M4 3.6v4h4' : 'M4 11h14M12 5l6 6-6 6'} />
                </svg>
              </button>
              <div className={`fv-more${guide.atStart ? ' at-start' : ''}`}>
                <button
                  type="button"
                  className="fv-stepping"
                  onClick={guide.back}
                  disabled={guide.atStart}
                  aria-label={guide.atStart ? 'Back' : step === 0 ? 'Back to the start' : `Back to step ${step}`}
                >
                  <svg {...icon} width="16" height="16" viewBox="0 0 16 16" strokeWidth="2">
                    <path d="M13 8H3M7 4L3 8l4 4" />
                  </svg>
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  className="fv-stepping"
                  onClick={guide.replay}
                  disabled={guide.atStart || !motion}
                  aria-label="Replay this step"
                >
                  <svg {...icon} width="16" height="16" viewBox="0 0 16 16" strokeWidth="2">
                    <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" />
                  </svg>
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  className="fv-all"
                  onClick={guide.playAll}
                  aria-pressed={guide.all}
                  aria-label={guide.all ? 'Stop playing every step' : 'Play every step'}
                >
                  <svg {...icon} width="16" height="16" viewBox="0 0 16 16" strokeWidth="2">
                    <path d={guide.all ? 'M4.5 4.5h7v7h-7z' : 'M5 3.5v9l7-4.5z'} />
                  </svg>
                  <span>{guide.all ? 'Stop' : 'Play all'}</span>
                </button>
                <button type="button" className="fv-whole" onClick={() => setMode('explore')}>
                  <span>See the whole diagram</span>
                </button>
              </div>
              <p className="fv-hint">Arrow keys step back and forward. R replays. Space plays.</p>
            </div>
          )}
        </div>
      </section>
      )}
    </div>
  );
}
