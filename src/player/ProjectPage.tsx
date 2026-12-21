import { Component, type CSSProperties, type ReactNode } from 'react';
import type { RenderStyle, Scene, Theme } from '../lib';
import { FlowViewer } from './FlowViewer';
import './player.css';
import './viewer.css';

/**
 * Shows what is wrong in place of a scene that cannot be drawn. A project's
 * scene comes from a file nobody has checked, so the page must survive one
 * that breaks the diagram.
 */
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}

function Problems({ name, problems }: { name: string; problems: string[] }) {
  return (
    <section className="lp-problems" aria-label="Problems in this scene">
      <h2>
        {problems.length === 1 ? '1 problem' : `${problems.length} problems`} in <code>{name}</code>
      </h2>
      <ul>
        {problems.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A project's scene as a page of its own. A scene with nothing wrong is the
 * flow viewer and nothing more. Anything the validator found is listed above
 * the viewer, and a scene that cannot be drawn is replaced by the list.
 */
export function ProjectPage({
  file,
  scene,
  problems,
  theme,
  themes,
  onTheme,
  renderStyle,
  back,
  step,
  onStep,
  explore,
  onExplore,
}: {
  /** Where the scene was read from, to name it when something is wrong. */
  file: string;
  scene: Scene | null;
  problems: string[];
  theme: Theme;
  themes: Theme[];
  onTheme: (theme: Theme) => void;
  renderStyle?: RenderStyle;
  back?: { href: string; text: string };
  /** The step to open on, and where to report the step in view: see `FlowViewer`. */
  step?: number;
  onStep?: (step: number) => void;
  /** Whether to open on the whole diagram, and where to report the mode: see `FlowViewer`. */
  explore?: boolean;
  onExplore?: (explore: boolean) => void;
}) {
  const vars = {
    '--lp-page': theme.page,
    '--lp-stage': theme.background,
    '--lp-text': theme.text,
    '--lp-muted': theme.textMuted,
    '--lp-fail': theme.state.failed.top,
    '--lp-font': theme.font,
    '--fv-page': theme.page,
    '--fv-text': theme.text,
    '--fv-muted': theme.textMuted,
    '--fv-font': theme.font,
  } as CSSProperties;

  const cannot = (
    <main className="lp-page" style={vars}>
      <Problems
        name={file}
        problems={
          problems.length > 0 ? problems : ['The scene could not be drawn, and the check found no reason.']
        }
      />
      {back && (
        <p className="lp-foot">
          <a href={back.href}>{back.text}</a>
        </p>
      )}
    </main>
  );
  if (!scene) return cannot;

  return (
    <Guard fallback={cannot}>
      <main className="fv-page" style={vars}>
        {problems.length > 0 && <Problems name={file} problems={problems} />}
        <FlowViewer
          scene={scene}
          theme={theme}
          themes={themes}
          onTheme={onTheme}
          renderStyle={renderStyle}
          wholePage
          step={step}
          onStep={onStep}
          explore={explore}
          onExplore={onExplore}
        />
        {back && (
          <p className="fv-foot">
            <a href={back.href}>{back.text}</a>
          </p>
        )}
      </main>
    </Guard>
  );
}
