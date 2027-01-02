# LB–2 instrument mockups (Jan 2027)

Prototype only, not wired into the app. Open `index.html` (desktop) or `mobile.html` (phone) through a local server (ES modules).

- Direction: the Teenage Engineering "instrument" from LB-1 v3, pushed further.
- Type: Instrument Serif (titles, counts), DM Sans light (lowercase labels), DM Mono (display only), Courier Prime (page).
- Colour: aluminium body, one black display, one signal orange. Revision paper colours only on the 3D script's edge.
- 3D: `script3d.js` renders a brad-bound screenplay (three.js) that grows per page and replays the work over time.
- Vendored: three.js r170 (MIT), fonts from Fontsource (OFL).

## Read-through (round 3)
The Script is a working object, not a display piece. Open it (click, stage 04, or the leaf knob) and it lies open straight under the eye at the page you stopped on.
- Read: scroll or `+`/`−` brings the page closer and follows the line under the pointer. `←` `→` turn a page; clicking the turned-over pages goes back one.
- Pencil: click any line and pick a margin word (bored, confused, loved it, rewrite, or a note; keys 1–5). It is drawn on that page in pencil; rewrite is circled in the signal colour.
- Flags: every marked page gets a paper tab on the fore-edge with its page number. Click a tab, a note in the list, or `[` `]` to jump between flagged pages.
- The right column becomes the read-through list while the script is open; "rewrite pass" goes to Write. Notes persist in localStorage.
- Phone: tap to open, tap a line to pencil, swipe to turn, double-tap to read closer.
