import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RENDER_STYLES, themes, validateScene, type RenderStyle, type Theme } from '../lib';
import { ProjectPage } from '../player/ProjectPage';
import { file, scene } from 'virtual:project';
import './page.css';

/**
 * A project's page on its own: one scene in the flow viewer, built by
 * `ifs page <name>` into a single file that opens from disk.
 *
 * The step, the mode, the theme and the render style live in the address,
 * so that a link (or a reload) reopens the same view.
 */
interface Place {
  theme: Theme;
  style: RenderStyle;
  /** 0 is the first step; unset before it. */
  step?: number;
  explore: boolean;
}

function readHash(): Place {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return {
    theme: themes.find((t) => t.id === params.get('theme')) ?? themes[0],
    style: RENDER_STYLES.find((s) => s.id === params.get('style'))?.id ?? 'solid',
    // The address counts steps from 1, as the page does.
    step: /^[1-9]\d*$/.test(params.get('step') ?? '') ? Number(params.get('step')) - 1 : undefined,
    explore: params.get('mode') === 'explore',
  };
}

const problems = validateScene(scene);

function Page() {
  const [place, setPlace] = useState(readHash);
  // The viewer owns the step and the mode: the page only writes them into the
  // address, and hands them down when the address itself changes.
  const stepNow = useRef(place.step);
  const exploreNow = useRef(place.explore);

  useEffect(() => {
    const onHash = () => {
      const read = readHash();
      stepNow.current = read.step;
      exploreNow.current = read.explore;
      setPlace(read);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const write = (theme: Theme, style: RenderStyle) => {
    const on = stepNow.current;
    const parts = [
      on !== undefined ? `step=${on + 1}` : '',
      exploreNow.current ? 'mode=explore' : '',
      theme.id !== themes[0].id ? `theme=${theme.id}` : '',
      style !== 'solid' ? `style=${style}` : '',
    ].filter(Boolean);
    // A page opened somewhere that forbids changing its address (a mail
    // client's preview, a page loaded as data) still works: it only stops
    // remembering where it is.
    try {
      const here = window.location.href.split('#')[0];
      window.history.replaceState(null, '', parts.length ? `#${parts.join('&')}` : here);
    } catch {
      // Nothing to do: the view itself is held by the page, not the address.
    }
  };

  return (
    <ProjectPage
      file={file}
      scene={scene}
      problems={problems}
      theme={place.theme}
      themes={themes}
      onTheme={(theme) => {
        write(theme, place.style);
        setPlace({ ...place, theme });
      }}
      renderStyle={place.style}
      step={place.step ?? -1}
      onStep={(k) => {
        stepNow.current = k >= 0 ? k : undefined;
        write(place.theme, place.style);
      }}
      explore={place.explore}
      onExplore={(on) => {
        exploreNow.current = on;
        write(place.theme, place.style);
      }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
