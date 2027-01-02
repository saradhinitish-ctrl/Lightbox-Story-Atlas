// Reads the visitor's own Lightbox projects from this browser (the workspace at /studio saves them in
// IndexedDB "lightbox-portable-v64", key "current"). Nothing is sent anywhere: every visitor sees only
// what their own browser holds, and a browser with no projects gets the sample script.

const readWorkspace = () => new Promise(resolve => {
  let req; try { req = indexedDB.open('lightbox-portable-v64'); } catch { return resolve(null); }
  req.onupgradeneeded = () => { req.transaction.abort(); resolve(null); };   // no workspace here: do not create one
  req.onerror = () => resolve(null);
  req.onsuccess = () => { const db = req.result;
    if (!db.objectStoreNames.contains('workspace')) { db.close(); return resolve(null); }
    const g = db.transaction('workspace', 'readonly').objectStore('workspace').get('current');
    g.onsuccess = () => { db.close(); resolve(g.result && g.result.state || null); }; g.onerror = () => { db.close(); resolve(null); }; };
  setTimeout(() => resolve(null), 2500);
});

const inTrash = (p, n) => { let c = n, k = 0; while (c && k++ < 64) { if (c.role === 'trash') return true; c = p.nodes.find(x => x.id === c.parent); } return false; };
const draftRoot = p => p.nodes.find(n => n.id === p.activeDraftId && n.role === 'draft-version' && !inTrash(p, n)) || p.nodes.find(n => n.role === 'draft');
function scriptNodes(p, root) {   // depth-first, in the binder's order
  const out = [], walk = id => p.nodes.filter(n => n.parent === id && !inTrash(p, n)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .forEach(n => { if (n.kind === 'screenplay' && n.include !== false) out.push(n); walk(n.id); });
  walk(root.id); return out;
}

const KIND = { scene: 'sh', action: 'ac', character: 'ch', dialogue: 'di', parenthetical: 'pa', transition: 'tr', shot: 'sh' };
const cue = t => t.replace(/\^\s*$/, '').replace(/\s*\((V\.O\.|O\.S\.|O\.C\.|CONT'D|CONT’D|CONTD|V\/O|OS|VO)[^)]*\)/gi, '').trim().toUpperCase();
function blocksOf(html) {
  const doc = new DOMParser().parseFromString(`<body>${html || ''}</body>`, 'text/html');
  return [...doc.body.querySelectorAll('p, div')].filter(e => !e.querySelector('p, div')).map(e => [KIND[e.getAttribute('data-element')] || 'ac', (e.textContent || '').replace(/\s+/g, ' ').trim()]).filter(b => b[1]);
}
function todOf(head, prev) {
  const t = (head.split(/\s[-–—]\s/).pop() || '').toUpperCase();
  if (/NIGHT|MIDNIGHT|LATE/.test(t)) return 'NIGHT'; if (/DAWN|SUNRISE|MORNING/.test(t)) return /MORNING/.test(t) ? 'DAY' : 'DAWN';
  if (/DUSK|SUNSET|EVENING|TWILIGHT/.test(t)) return /EVENING/.test(t) ? 'DUSK' : 'DUSK'; if (/CONTINUOUS|LATER|SAME|MOMENTS/.test(t)) return prev || 'DAY'; return 'DAY';
}
const words = s => s.split(/\s+/).filter(Boolean).length;
// printed lines on a screenplay page: about 58 characters of action, 35 of dialogue; 55 lines to the page
const printed = ([k, s]) => k === 'di' ? Math.ceil(s.length / 35) : k === 'ch' || k === 'pa' ? 1 : k === 'sh' ? 2 : Math.ceil(s.length / 58) + 1;

export function toScript(p) {
  const root = draftRoot(p); if (!root) return null;
  const raw = [];
  scriptNodes(p, root).forEach(n => { let cur = null;
    blocksOf(n.html).forEach(b => { if (b[0] === 'sh' && /^(INT|EXT|I\/E|INT\.?\/EXT|EST)\b/i.test(b[1]) || b[0] === 'sh' && !cur) { cur = { head: b[1].toUpperCase().replace(/\s+[-—–]+\s+/g, ' – '), page: [b], node: n }; raw.push(cur); }
      else { if (!cur) { cur = { head: (n.title || 'UNTITLED SCENE').toUpperCase(), page: [['sh', (n.title || 'Untitled scene').toUpperCase()]], node: n }; raw.push(cur); } cur.page.push(b); } });
    if (!cur) raw.push({ head: (n.title || 'UNTITLED SCENE').toUpperCase(), page: [['sh', (n.title || 'Untitled scene').toUpperCase()]], node: n }); });
  if (!raw.length) return null;
  // the cast: whoever speaks, ranked by the number of scenes they speak in
  const seen = {}; raw.forEach(s => { s.who = [...new Set(s.page.filter(b => b[0] === 'ch').map(b => cue(b[1])).filter(Boolean))]; s.who.forEach(c => seen[c] = (seen[c] || 0) + 1); });
  let CAST = Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(0, 6); if (!CAST.length) CAST = ['NO ONE YET'];
  let prevTod = null;
  const S = raw.map(s => { const body = s.page.slice(1), tod = todOf(s.head, prevTod); prevTod = tod;
    const lines = body.filter(b => b[0] === 'di' || b[0] === 'ac').map(b => [b[0] === 'di' ? 'dial' : 'act', Math.max(3, Math.min(36, words(b[1])))]);
    const pl = s.page.reduce((a, b) => a + printed(b), 0), dl = body.filter(b => b[0] === 'di').length;
    const cast = CAST.map(c => s.who.includes(c)), written = body.some(b => b[0] !== 'sh');
    return { head: s.head, ext: /^(EXT|I\/E|INT\.?\/EXT)/i.test(s.head), tod, len: Math.max(1, Math.round(pl / 6.9)), lines: lines.length ? lines : [['act', 6]],
      cast, heat: Math.min(1, Math.max(0, (cast.filter(Boolean).length - 1) * .28 + (body.length ? dl / body.length : 0) * .35)), rev: false, written, page: s.page }; });
  const lastW = S.reduce((a, s, i) => s.written ? i : a, -1);
  const day = Math.max(1, Math.ceil((Date.now() - new Date(p.created || Date.now()).getTime()) / 864e5));
  return { id: p.id, title: p.title || 'Untitled', draft: root.title || 'Draft', S, CAST, written: lastW + 1, day };
}

export async function loadProject(wanted) {
  if (wanted === 'sample') return null;
  const ws = await readWorkspace(); const list = (ws && ws.projects || []).filter(p => p && p.nodes);
  if (!list.length) return null;
  let last = null; try { last = localStorage.getItem('desk-last-project'); } catch {}
  const p = list.find(x => x.id === wanted) || list.find(x => x.id === last) || [...list].sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')))[0];
  let script = null; try { script = toScript(p); } catch (e) { console.warn('lightbox: could not read this project', e); }
  return { script, projects: list.map(x => ({ id: x.id, title: x.title || 'Untitled' })), current: p.id };
}
