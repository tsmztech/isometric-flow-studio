import type { CSSProperties } from 'react';
import type { Theme } from '../lib';

/**
 * The mark a video carries: one quiet line in a corner while it plays, and a
 * closing card after it. `ifs video --no-mark` leaves both out.
 */
export const MARK = {
  name: 'Isometric Flow Studio',
  by: 'by TSMZ',
  link: 'github.com/tsmztech/isometric-flow-studio',
  /** How long the closing card is added for, in seconds. */
  card: 2.5,
  /** How long the card takes to come in. */
  fade: 0.4,
  /** The width kept free for the corner line beside a caption, at a 1080 frame. */
  room: 350,
} as const;

/** A small cube under the library's light: the top lightest, the right side darkest. */
function Cube({ size, colour }: { size: number; colour: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ flex: 'none' }}>
      <path d="M20 3 36 11.5 20 20 4 11.5Z" fill={colour} fillOpacity={0.38} />
      <path d="M4 11.5 20 20V37L4 28.5Z" fill={colour} fillOpacity={0.62} />
      <path d="M36 11.5 20 20V37L36 28.5Z" fill={colour} fillOpacity={0.9} />
    </svg>
  );
}

/** The corner line. `size` is its text size in pixels; the caller places it. */
export function MarkLine({ theme, size, style }: { theme: Theme; size: number; style: CSSProperties }) {
  return (
    <div
      style={{
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        gap: size * 0.5,
        opacity: 0.6,
        whiteSpace: 'nowrap',
        fontFamily: theme.font,
        fontSize: size,
        lineHeight: 1.2,
        fontWeight: 700,
        letterSpacing: '0.02em',
        color: theme.textMuted,
        ...style,
      }}
    >
      <Cube size={size * 1.25} colour={theme.textMuted} />
      <span>
        {MARK.name} {MARK.by}
      </span>
    </div>
  );
}

/**
 * The closing card, over the finished diagram. `since` is the time since the
 * video's own end, in seconds: the card is a pure function of it.
 */
export function MarkCard({ theme, s, since }: { theme: Theme; s: number; since: number }) {
  const text: CSSProperties = { margin: 0, fontFamily: theme.font, fontWeight: 700 };
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: Math.min(1, Math.max(0, since / MARK.fade)),
        background: `color-mix(in srgb, ${theme.floor} 94%, transparent)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14 * s,
        textAlign: 'center',
      }}
    >
      <Cube size={120 * s} colour={theme.text} />
      <p
        style={{
          ...text,
          marginTop: 14 * s,
          fontSize: 24 * s,
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
          color: theme.textMuted,
        }}
      >
        Made with
      </p>
      <p style={{ ...text, fontSize: 72 * s, fontWeight: 800, color: theme.text }}>{MARK.name}</p>
      <p style={{ ...text, fontSize: 30 * s, color: theme.textMuted }}>{MARK.by}</p>
      <p style={{ ...text, marginTop: 22 * s, fontSize: 24 * s, color: theme.textMuted }}>
        {MARK.link}
      </p>
    </div>
  );
}
