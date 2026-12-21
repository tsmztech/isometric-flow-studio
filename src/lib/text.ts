/**
 * Text is never measured in the browser: a diagram must lay out the same way
 * in a web page and in a video frame rendered without one. Widths are
 * estimated from the characters, a little on the generous side.
 */

const NARROW = new Set("iljI.,:;!|'".split(''));
const SLIM = new Set('ftr -()[]/"'.split(''));
const WIDE = new Set('mwMW@%'.split(''));

function charWidth(ch: string): number {
  if (NARROW.has(ch)) return 0.3;
  if (SLIM.has(ch)) return 0.4;
  if (WIDE.has(ch)) return 0.9;
  if (ch >= '0' && ch <= '9') return 0.62;
  if (ch >= 'A' && ch <= 'Z') return 0.7;
  return 0.58;
}

/** Estimated width of one line of label text, in the units of `fontSize`. */
export function textWidth(text: string, fontSize: number, letterSpacing = 0): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return w * fontSize + text.length * letterSpacing;
}

/** Break a label into lines of at most `max` characters, at spaces. */
export function wrapLabel(text: string, max = 16): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
