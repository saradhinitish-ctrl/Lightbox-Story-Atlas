// Read-through: the job writers do with a printed draft. Read it at the speed of the film,
// pencil a word in the margin where it sags or sings, flag the page, come back to the flags.
// Margin words are the ones writers use on their own drafts: bored, confused, loved it, rewrite, or a note.
import { pageLines } from './script3d.js';

export const KINDS = [['bored', '1'], ['confused', '2'], ['loved it', '3'], ['rewrite', '4'], ['note', '5']];
const KEY = 'lb2-readthrough';
const SEED = [
  { page: 6, line: 3, kind: 'bored' }, { page: 11, line: 8, kind: 'loved it' }, { page: 17, line: 5, kind: 'confused' },
  { page: 23, line: 10, kind: 'rewrite' }, { page: 27, line: 2, kind: 'note', text: 'Rao knows too early' }, { page: 31, line: 7, kind: 'loved it' },
];

export function attachReadThrough(S, host, { contentFor, onChange, click = () => {}, canEdit = () => true }) {
  let notes; try { notes = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!Array.isArray(notes)) notes = SEED.slice();
  const linesCache = new Map(), lines = p => { if (!linesCache.has(p)) linesCache.set(p, pageLines(contentFor(p))); return linesCache.get(p); };
  // seeded notes sit on a line of action or dialogue, as a writer's would
  notes.forEach(n => { if (n.fixed) return; const ls = lines(n.page); let i = Math.min(n.line, ls.length - 1); while (i < ls.length - 1 && !/action|dial/.test(ls[i].type)) i++; n.line = Math.max(0, i); n.fixed = 1; });
  const marksFor = p => notes.filter(n => n.page === p).map(n => ({ v: (lines(p)[n.line] || { v: .5 }).v, kind: n.kind, text: n.text }));
  const tabKind = p => notes.some(n => n.page === p && n.kind === 'rewrite') ? 'rewrite' : 'flag';
  function sync(p) {
    const pages = [...new Set(notes.map(n => n.page))];
    S.setMarks(marksFor, pages.map(page => ({ page, kind: tabKind(page) })));
    if (p) S.redraw(p);
    try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {}
    onChange && onChange(notes);
  }
  sync();

  // the pencil: a small row of keys that appears beside the line you pointed at
  const menu = document.createElement('div'); menu.className = 'pencil'; menu.hidden = true; menu.setAttribute('role', 'menu');
  document.body.append(menu);
  let at = null;
  function close() { menu.hidden = true; at = null; }
  function place(x, y) { const r = menu.getBoundingClientRect(); menu.style.left = Math.min(innerWidth - r.width - 12, Math.max(12, x)) + 'px'; menu.style.top = Math.min(innerHeight - r.height - 12, Math.max(12, y - r.height / 2)) + 'px'; }
  function open(page, line, x, y) {
    const L = lines(page)[line]; if (!L) return;
    const had = notes.find(n => n.page === page && n.line === line);
    at = { page, line };
    menu.innerHTML = `<div class="pq">p. ${page} · “${L.text.slice(0, 38)}${L.text.length > 38 ? '…' : ''}”</div><div class="pk">` +
      KINDS.map(([k, n]) => `<button role="menuitem" data-k="${k}" class="${had && had.kind === k ? 'on' : ''} ${k === 'rewrite' ? 'sig' : ''}"><i>${n}</i>${k}</button>`).join('') +
      (had ? `<button role="menuitem" data-k="erase"><i>⌫</i>erase</button>` : '') + `</div><input class="pn" placeholder="a note in the margin, then enter" hidden maxlength="60">`;
    menu.hidden = false; place(x, y);
    menu.querySelector('button').focus();
  }
  function choose(k) {
    if (!at) return; const { page, line } = at;
    if (k === 'note') { const inp = menu.querySelector('.pn'); inp.hidden = false; inp.focus(); return; }
    notes = notes.filter(n => !(n.page === page && n.line === line));
    if (k !== 'erase') notes.push({ page, line, kind: k, fixed: 1 });
    click(2); close(); sync(page);
  }
  menu.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.k); });
  menu.addEventListener('keydown', e => {
    if (e.target.matches('.pn')) {
      if (e.key === 'Enter' && e.target.value.trim() && at) { const { page, line } = at; notes = notes.filter(n => !(n.page === page && n.line === line)); notes.push({ page, line, kind: 'note', text: e.target.value.trim(), fixed: 1 }); click(2); close(); sync(page); }
      if (e.key === 'Escape') close();
      return;
    }
    const k = KINDS.find(([, n]) => n === e.key); if (k) { e.preventDefault(); choose(k[0]); }
    if (e.key === 'Backspace') choose('erase');
    if (e.key === 'Escape') close();
  });
  addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) close(); }, true);

  // a click on the open page finds the nearest line; a click on a tab turns to that page
  function tap(x, y) {
    const h = S.pick(x, y);
    if (!h) return false;
    if (h.type === 'tab') { click(1); S.openAt(h.page); onChange && onChange(notes); return true; }
    if (h.type === 'page' && canEdit()) {
      const ls = lines(h.page); if (!ls.length) return true;
      let best = 0; ls.forEach((l, i) => { if (Math.abs(l.v - h.v) < Math.abs(ls[best].v - h.v)) best = i; });
      if (Math.abs(ls[best].v - h.v) > .05) return true;
      const [sx, sy] = S.toScreen(.93, ls[best].v); click(1); open(h.page, best, sx + 10, sy); return true;
    }
    return false;
  }
  // reading closer: scroll or +/− brings the page up to the eye, and follows the line you're reading
  host.addEventListener('wheel', e => { if (!S.isOpen()) return; e.preventDefault(); S.state.zoom = Math.max(0, Math.min(1, S.state.zoom - e.deltaY / 600)); const h = S.pick(e.clientX, e.clientY); if (h && h.type === 'page') S.state.readV = h.v; }, { passive: false });
  return {
    tap, close, notes: () => notes,
    next(d) { const pl = [...new Set(notes.map(n => n.page))].sort((a, b) => a - b), cur = S.openPage(); const t = d > 0 ? pl.find(p => p > cur) : pl.reverse().find(p => p < cur); if (t) S.openAt(t); return t; },
    lineText: n => (lines(n.page)[n.line] || { text: '' }).text,
  };
}
