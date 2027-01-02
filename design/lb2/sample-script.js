// Sample screenplay text for the prototype's 3D pages. Not a real script.
const SCENES = [
  ['INT. RECORDS OFFICE – DAY'], ['EXT. RIVER STEPS – DUSK'], ['INT. MIRA\'S FLAT – NIGHT'], ['INT. CANTEEN – NIGHT'],
  ['INT. POLICE STORE – DAY'], ['INT. ARCHIVE B2 – NIGHT'], ['EXT. ROOFTOP – DAWN'], ['INT. INDEX ROOM – NIGHT'],
  ['INT. RAO\'S CAR – NIGHT'], ['INT. LOADING BAY – NIGHT'], ['INT. ARCHIVE B3 – NIGHT'], ['INT. STAIRWELL – NIGHT'],
  ['INT. MIRA\'S FLAT – DAY'], ['INT. ARCHIVE – NIGHT'],
];
const ACTION = [
  'Fluorescent tubes tick on, one bank at a time. Desks in rows, each with the same grey tray.',
  'MIRA files a folder without reading it. Then stops, and reads it.',
  'Rain on the river. A ferry horn somewhere downstream.',
  'RAO (50s) leans on the railing, coat buttoned wrong, watching the water.',
  'She sets the kettle on. Doesn\'t switch it on. Sits with the folder in her lap.',
  'A stamp comes down: RECEIVED. The date on it is 1987.',
  'The lift doors open on a corridor that should not be this long.',
  'Boxes, floor to ceiling, labelled by date. No names anywhere.',
  'She runs a finger down the spines. Stops at one with no label at all.',
  'Headlights sweep the wall and are gone.',
];
const LINES = [
  ['RAO', 'You asked for the old files. Nobody asks for the old files.'],
  ['MIRA', 'Someone has to put them somewhere.'],
  ['ARCHIVIST', 'Everything here is in order. Date order.'],
  ['MIRA', 'Then where is mine?'],
  ['RAO', 'Go home, Mira.'],
  ['THE VOICE', 'You wrote this before you were born.'],
  ['ARCHIVIST', 'Nobody comes down here after six.'],
  ['MIRA', 'I lost track of the time.'],
  ['RAO', 'The river keeps what it takes. So does this place.'],
  ['MIRA', 'You knew. You always knew.'],
  ['ARCHIVIST', 'Sign here. And here. Date it yesterday.'],
];
const P14 = [
  ['action', 'Rows of grey boxes run further than the building should allow. One lamp. MIRA (30s) pulls a folder marked 1987 and freezes.'],
  ['action', 'Inside: a page of notes. Her handwriting. Her loops on the y\'s.'],
  ['char', 'MIRA'], ['paren', '(under her breath)'], ['dial', 'That\'s my writing.'],
  ['action', 'The lamp flickers. Somewhere in the stacks, a drawer slides shut.'],
  ['char', 'THE VOICE (O.S.)'], ['dial', 'You took your time.'],
  ['action', 'Mira turns. Nobody. Just the aisle, and the lamp, and the dark past it.'],
  ['char', 'MIRA'], ['dial', 'Who filed this?'],
  ['char', 'THE VOICE (O.S.)'], ['dial', 'You did.'],
  ['action', 'She closes the folder. Opens it again. The page is still there.'],
];

export function sceneAt(p) { return Math.max(1, Math.min(14, Math.round(p / 38 * 14))); }
export function sceneName(p) { return SCENES[sceneAt(p) - 1][0]; }
export function contentFor(p) {
  const s = sceneAt(p), out = [];
  if (p >= 38) { out.push(['scene', SCENES[13][0], '14']); P14.forEach(l => out.push(l)); return out; }
  const startsScene = (p * 7) % 3 === 0;
  if (startsScene) out.push(['scene', SCENES[s - 1][0], String(s)]);
  for (let i = 0; i < 12; i++) {
    const k = (p * 3 + (i >> 1)) % 10;
    if (i % 2 === 0) out.push(['action', ACTION[k]]);
    else { const L = LINES[(p * 2 + (i >> 1)) % LINES.length]; out.push(['char', L[0]]); if ((p + i) % 4 === 0) out.push(['paren', '(quietly)']); out.push(['dial', L[1]]); }
  }
  return out;
}
