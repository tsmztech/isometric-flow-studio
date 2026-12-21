import type { Cargo, SceneBeat, Sending } from './types';

/** Everything that can travel along a line. */
export const CARGOES: Cargo[] = ['packet', 'reply', 'event', 'token', 'error'];

export const isCargo = (what: unknown): what is Cargo => CARGOES.includes(what as Cargo);

/**
 * A beat's `send`, whichever way it was written, as a list of sendings.
 * Plain link ids become one sending of a packet. Anything that is neither an
 * id nor a sending is left out.
 */
export function sendings(send: SceneBeat['send']): Sending[] {
  if (send === undefined || send === null) return [];
  const items: unknown[] = Array.isArray(send) ? send : [send];
  const ids = items.filter((item): item is string => typeof item === 'string');
  const rest = items.filter(
    (item): item is Sending =>
      typeof item === 'object' &&
      item !== null &&
      (typeof (item as Sending).along === 'string' || Array.isArray((item as Sending).along)),
  );
  return [...(ids.length > 0 ? [{ along: ids }] : []), ...rest];
}
