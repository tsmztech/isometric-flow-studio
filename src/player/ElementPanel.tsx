import type { ElementFacts, SceneElement, SceneStep } from '../lib';

const nameOf = (e: SceneElement) => e.label ?? e.id;
/** A kind in plain words: `api-gateway` reads "api gateway", and is shown in capitals. */
const kindOf = (e: SceneElement) => e.kind.replace(/-/g, ' ');
const names = (list: SceneElement[]) => list.map(nameOf).join(', ');

const icon = {
  'aria-hidden': true,
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/**
 * The panel beside the whole diagram. With nothing picked it lists every part,
 * so that each can be reached without a pointer. With a part picked it says
 * what the scene knows about it, and offers the steps it takes part in.
 */
export function ElementPanel({
  elements,
  facts,
  steps,
  onPick,
  onPlay,
  heading: Heading,
}: {
  /** Everything that can be picked, in the order the scene lists it. */
  elements: SceneElement[];
  /** The picked element. Unset when nothing is picked. */
  facts?: ElementFacts;
  steps: SceneStep[];
  onPick: (id: string | undefined) => void;
  /** Play a step in guided mode: 0 is the first. */
  onPlay: (step: number) => void;
  heading: 'h2' | 'h4';
}) {
  if (!facts) {
    return (
      <aside className="fv-about" aria-label="What is in this diagram">
        <div>
          <p className="fv-count">
            The whole diagram · {elements.length} {elements.length === 1 ? 'part' : 'parts'}
          </p>
          <Heading>Pick any part</Heading>
        </div>
        <ul className="fv-parts">
          {elements.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => onPick(e.id)}>
                <b>{nameOf(e)}</b>
                <small>{kindOf(e)}</small>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    );
  }

  const { element } = facts;
  const first = facts.steps[0];
  const rows = [
    { term: 'Receives from', value: names(facts.from) },
    { term: 'Hands on to', value: names(facts.to) },
    { term: 'Connected to', value: names(facts.beside) },
    { term: 'Belongs to', value: facts.groups.map((g) => g.title ?? g.id ?? 'A group').join(', ') },
  ].filter((row) => row.value);

  return (
    <aside className="fv-about" aria-label="About the picked part" aria-live="polite">
      <div className="fv-about-head">
        <div>
          <p className="fv-count">{kindOf(element)}</p>
          <Heading>{nameOf(element)}</Heading>
        </div>
        <button
          type="button"
          className="fv-close"
          aria-label="Close, and list every part"
          onClick={() => onPick(undefined)}
        >
          <svg {...icon} width="16" height="16" viewBox="0 0 16 16" strokeWidth="2.2">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      {element.description && <p className="fv-says">{element.description}</p>}
      {rows.length > 0 && (
        <dl className="fv-facts">
          {rows.map((row) => (
            <div key={row.term}>
              <dt>{row.term}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {facts.travels.length > 0 && (
        <div>
          <p className="fv-count">What travels</p>
          <ul className="fv-travels">
            {facts.travels.map((t, k) => (
              <li key={k}>
                <b>{t.text}</b> {t.way} {names(t.others)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {steps.length > 0 && (
        <div>
          <p className="fv-count">Takes part in</p>
          {facts.steps.length > 0 ? (
            <div className="fv-chips">
              {facts.steps.map((k) => (
                <button key={k} type="button" onClick={() => onPlay(k)}>
                  {steps[k].name ? `${k + 1} · ${steps[k].name}` : `Step ${k + 1}`}
                </button>
              ))}
            </div>
          ) : (
            <p className="fv-none">No step. It is part of the picture only.</p>
          )}
        </div>
      )}
      {first !== undefined && (
        <button type="button" className="fv-next fv-play" onClick={() => onPlay(first)}>
          <span>
            <b>Play from step {first + 1}</b>
            {steps[first].title && <small>{steps[first].title}</small>}
          </span>
          <svg {...icon} width="22" height="22" viewBox="0 0 22 22" strokeWidth="2.4">
            <path d="M4 11h14M12 5l6 6-6 6" />
          </svg>
        </button>
      )}
    </aside>
  );
}
