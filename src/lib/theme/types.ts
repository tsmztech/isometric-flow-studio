import type { Hex } from '../color';

/** One colour family: everything a solid needs to be drawn under the library light. */
export interface ToneFamily {
  /** Top faces: lightest. */
  top: Hex;
  /** Left-facing sides: mid tone. */
  left: Hex;
  /** Right-facing sides: darkest. */
  right: Hex;
  /** Thin highlight along the front top edge. */
  rim: Hex;
  /** Recesses: slots, grooves, gaps between stacked parts. */
  detail: Hex;
  /** Small bright marks: indicator lights, glyphs. */
  accent: Hex;
  /** Edge lines in the hollow render style: must stand out against the floor. */
  line: Hex;
}

/** Families are named by role, not hue, so elements stay theme-independent. */
export type ToneName =
  | 'compute'
  | 'data'
  | 'network'
  | 'messaging'
  | 'people'
  | 'cloud'
  | 'logic'
  | 'security'
  | 'neutral';

export interface Theme {
  id: string;
  name: string;
  /** One-line description of the mood, shown in the gallery. */
  mood: string;
  dark: boolean;
  /** Behind the stage. */
  background: Hex;
  /** The grid floor elements stand on. */
  floor: Hex;
  grid: Hex;
  shadow: Hex;
  shadowOpacity: number;
  text: Hex;
  textMuted: Hex;
  connector: Hex;
  /** Markers that run inside a line: one colour for each direction of travel. */
  flow: {
    /** From a line's start to its end: a request, or data on its way. */
    out: Hex;
    /** From a line's end back to its start: an answer. */
    back: Hex;
  };
  tones: Record<ToneName, ToneFamily>;
  state: {
    /** Ring drawn on the floor around a highlighted element. */
    highlight: Hex;
    /** Replaces the element's own family when it has failed. */
    failed: ToneFamily;
    /** Failure badge and dashed ring. */
    failedMark: Hex;
    /** The cross inside the failure badge. */
    failedInk: Hex;
    /** Status badges: all is well, and take care. */
    okMark: Hex;
    warnMark: Hex;
  };
  /** Font stack for labels. */
  font: string;
  /** Gallery chrome only: page behind the cards, and card borders. */
  page: Hex;
  border: Hex;
}
