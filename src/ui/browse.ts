/** Where you were when you opened something, so its page can step through the same list and put you back. */
export const browse = { ids: [] as string[], name: '', from: '', y: 0 };
const here = () => decodeURI(location.hash.slice(1)) || '/';
/** Opens an exercise's or a stretch's own page. `ids` is the list it came from, for the previous and next buttons. */
export function openPage(kind: 'ex' | 'pose', id: string, ids: string[] = [], name = ''): void {
  const h = here(), inside = /^\/(ex|pose)\//.test(h);
  if (!inside) { browse.from = h; browse.y = scrollY; }
  if (ids.length || !inside) { browse.ids = ids; browse.name = name; }
  location.hash = `/${kind}/${id}`;
}
/** Steps along the list without piling up history, so Back goes to the list and not through everything you looked at. */
export function step(kind: 'ex' | 'pose', id: string): void { location.replace(`${location.pathname}${location.search}#/${kind}/${id}`); }
/** Goes back to the list, or to somewhere sensible if the page was opened from a link. */
export function leave(otherwise: string): void { if (browse.from) history.back(); else location.replace(`${location.pathname}${location.search}#${otherwise}`); }
