# LB-4 · drawn machines

Each mode is one machine drawn in fine line on black, taken from filmmaking's own equipment. Four knobs (①–④) always map to four parts of the drawing.

- **atlas**: tape transport (each wrap on the left reel is one written scene) and the **Story Print**, a steel plate engraved from the script under one raking light. One spoke per scene, one cut per line, a dot for dialogue, cast tracks on the rim, today's scene inlaid in orange.
- **develop**: one string per character, wound where they appear and pulled together where they clash.
- **write**: the Courier page at exact indents; the carriage line is the only machine.
- **visuals**: colour script in light only.
- **sequence**: flatbed editor, picture plates above and sound plates below.
- **breakdown**: stripboard in greys.

Open `?m=atlas|develop|write|visuals|sequence|breakdown`, with `&day=N` to see the print as it stood on day N. Keys 1–6 switch modes; ←/→ move ①; drag, scroll or arrow-key the knobs. Sample script data only.

## Sound and motion

- `sound.js`: one sound family. Frequent sounds (knob detents, end stops, taps, string plucks, the flatbed motor) are synthesised live with Web Audio. Rare moments (power on, mode change, engraving, page, tape shuttle) use short foley in `sfx/`, generated with ElevenLabs sound effects, then trimmed and level-matched with ffmpeg. Press `m` or use the header button to mute.
- Power-on: click anywhere (or press any key; it also starts by itself after 6 s); the plate's light comes up, the knobs sweep to their values and the stage is drawn in. Add `&power=0` to skip it.
- One scene is shared by every mode. Click the tape, a spoke on the plate, a string column, a frame or a strip to select it; everything eases to the new position.
- Write mode keys: Enter gives the next screenplay element, Tab/Shift-Tab cycles the element, ⌥1–6 sets it.

## Polish pass (2 Jan 2027)

- The stage is an inset display: glass edge, faint graticule, corner falloff, and a phosphor bloom on the line work.
- Atlas: tape packs shaded, seen through the three windows of each reel's flange. Plate lettering is lacquer-filled so it reads.
- Develop: strings are one smooth curve and thicken where the character is on screen, instead of hatch marks.
- Visuals: every frame is a lit shot (window and its print on the floor by day; blinds and a raking bar at dusk and dawn; a practical and its pool at night; sky, sun or moon, skyline, hills or water outside), with lens falloff and grain. Grid sizes itself to fill the display; the value line is filled.
- Sequence: turned platters with film pancakes; the band under the prism shows real frames of neighbouring scenes; the sound track is built from the scene's lines (speech bursts as long as their words, room tone for action).
- Breakdown: page lengths and cast IDs no longer collide; cast rows labelled.
- Motion: modes dissolve into each other (old screen softens and fades, new one settles forward) in place of the wipe; the wipe is kept for power-on.
- Sound: no tones left in the frequent sounds. Detents are two mechanical contacts plus a chassis body; taps are felt presses; the whole family is low-passed at 6.5 kHz. Typing on the page has a faint key sound; Return is the carriage settling.

## Round 2: moving between machines, dials, sound (2 Jan 2027)

- **Leaving a mode:** the screen is pulled a short way through the gate (up when moving right along the tabs, down when moving left) while a dark shutter sweeps over it.
- **The scene travels with you:** an orange mark flies from where the current scene sits in the old machine to where it sits in the new one, and lands with a ring.
- **Each mode enters as its machine starts:** Atlas opens out from the tape head while the reels spin up and the plate's light comes up; Develop's strings run in from the pegs and are struck; Write's page feeds up like paper into a platen; Visuals' frames come up like prints in the tray, in a wave; Sequence's platters spin up, the viewer lamp strikes with a flicker and the timecode rolls up; Breakdown's strips slide into the board one by one.
- **Dials:** one dial is always selected (orange). Click it or press Q W E R, then turn it with the arrow keys; Shift turns it in bigger steps. Dragging and scrolling still work.
- **Sound that doesn't repeat:** every mode has its own recorded machine sound (`sfx/modes/`, made with ElevenLabs, trimmed and levelled with ffmpeg), three takes each, plus three takes of the selector click. A take never plays twice running; pitch, level and start point shift slightly on every play, and the pitch leans a little higher going forward and lower going back. Switching fast cuts the last sound short and plays a lighter, shorter one, so a burst of switches never stacks into the same pattern. The Develop takes were checked to carry no musical note.

## Round 3: the room, the film-strip switch, no dial without a question

- **Room tone.** `sfx/ambience.mp3` is 20 s of a high-floor New York edit room at night: traffic through glass, machine hum, air handling. It is crossfaded into a seamless loop with the building's 60 Hz mains under it. It comes up over 4 s after power-on, is a little darker and quieter in Write, is brightest at the flatbed, and follows mute.
- **The switch is a strip of film.** Six live miniatures of the machines are drawn by the same code as the stage. The one in the orange gate is where you are. Click a frame, or press 1–6, and the strip advances through the gate one frame at a time, with a claw-and-sprocket click per frame.
- **Plot-hole audit: 8 of 24 dials had no writer question.** Each was replaced:
  - Atlas ② light → **mark**: revised, alone (one character) or over 2 pp, lit on the reel, the tape and the plate.
  - Develop ③ tension → **with**: a second character, with a bridge in every scene the two share and a count.
  - Visuals ② exposure → **time**: day, night or dawn/dusk only, with a count.
  - Visuals ③ contrast → **cast**: only the scenes a character is in.
  - Sequence ② sync → **play**: a scene-by-scene read-through.
  - Sequence ③ fps → **pace**: read-through speed, 1–60×.
  - Sequence ④ trim → **length**: estimated running time against a 90–120 min target.
  - The ninth, Develop ① "pluck", was renamed **character**; it always chose whose string is lit.

## Round 4: the room, the camera, the script supervisor

- **The switch is the room.** Press **esc**, click **room** in the header, or pinch out, and the camera steps back. All six machines hang on one wall. Each is live and drawn by the same code as the stage, and the orange mark is the same scene in every one. Hover a machine to hear what it is for. Click it, press 1–6, or use the arrows and Enter.
- **Transitions are one camera move.** Going from one machine to another pulls back just far enough to see both, travels, and pushes in. The zoom runs in log space, so it feels like walking. The machine you are heading for starts up as you arrive: reels spin up, prints develop, strips slide in. A dolly rumble plays, and the room tone opens up as you step back.
- **Script supervisor.** This is the helper in the rail: a stopwatch, because script supervisors time scenes on set. It is not an AI. It reads this script and says what it sees in plain words, typing each message out:
  - It greets you when you arrive at a machine.
  - It says what a dial does when you hover it, and what changed in the script when you turn it (for example, "Mira and Rao are together in 4 scenes. They barely meet.").
  - Its "tell me something" button gives observations worked out from the data.
- **Walk me through (?).** A viewfinder frames one part of the machine, and a card says what it is in one sentence. Each machine has 4–5 steps. Use the arrows or click to go on, and esc to close.

## Round 5: the supervisor's desk, lessons by doing, machined dials

Research behind it:
- **Nielsen Norman Group, "Onboarding Tutorials vs. Contextual Help".** Pushed tutorials get skipped and forgotten. Help you pull up when you want it, shown beside the thing it explains, with nothing to memorise, works better.
- **Usertour, "Product tour best practices 2026".** Tours that wait for you to do each step beat "click next" tours. Let people leave and come back.
- **Teenage Engineering, OP-1 guide.** A drawing of the device with numbered callouts, and each numbered label matches the control it describes.

What changed:
- **The desk (? or "notes & help").** A panel opens beside the machine, and the machine shrinks to make room, so nothing is covered. It holds:
  - the machine's name and its purpose in one sentence;
  - a live miniature of the machine with numbered pins, like an operator's manual. Hover a numbered part and that part of the real machine is framed;
  - the four dials in plain words;
  - "Learn it by doing";
  - notes on your script, each with **show me**, which turns the dials for you and frames the result;
  - the keys.

  In the room, the desk lists the six machines.
- **Lessons.** Each step asks you to do one real thing on the real machine, such as turning ① or clicking a spoke. It waits with "your turn", ticks ✓ when you do it, and moves on. "Show me" does it for you, and "skip" moves on. When you finish, it suggests the next machine, and finished lessons are remembered.
- **Card movement fixed.** The card is placed from the target, not from the moving frame, and follows on a spring, where two easings used to fight. It never sits on top of what it points at. One step can frame two things at once, such as a dial and the part it moves.
- **Machined dials.** Each dial has a knurled skirt, a brushed cap lit from above, and a shadow. The rail is a dark brushed panel.

## Round 5b: the print changes smoothly
- **③ day and ④ cast re-engrave the plate with a graver sweep.** The plate holds two engravings, the old one and the new one. A shader shows the old one, and a hot orange line sweeps round in scene order, about 1.1 s, with the new cuts appearing behind it. The text below the disc crossfades.
- **② marks fade in scene by scene.** This happens on the reel rings, the tape ticks and the print, where the wedges grow out from the hub. Before, they switched on in one frame.

## Round 6: touchable, and connected
- **The print follows the dials live.** The plate is engraved twice: today's print, and the same plate uncut. ③ day moves a boundary round the plate that follows the knob continuously, with a hot graver edge while it moves. Past the boundary the plate shows uncut. ④ cast fills the other rim tracks back in, one by one. Nothing waits and re-engraves any more.
- **Hover anything.** A scene under the cursor gets corner brackets and a tag with its number, heading and length, with a very soft tick as you cross scenes.
- **Drag to scrub.** You can pull the atlas tape or reels sideways, run across the develop frets, visuals frames or breakdown strips, or drag round the plate's spokes. The scroll wheel steps scenes in any machine.
- **The plate leans toward the cursor.** The raking light slides across the grooves, and the spoke under the pointer lifts.
- **Develop strings ring when you brush across them**, and each one plucks its own string. **Breakdown strips lift** under the hand.
- **Write: the page rolls up during the walk in.** It starts as soon as you pick Write, and its sound starts with it. Before, the page sat still and then re-rolled after landing.

## Round 7: the opening (3 seconds)
Research behind it:
- **Design Details, timings of real site intros.** Make one point, stay under 3 s, and show the name well before the end.
- **Saul Bass titles.** One symbol sums up the film, often a single bar of light on black that multiplies.
- **General guidance.** End on the real page, not a throwaway splash. Don't replay it in full on every visit. Respect reduced motion.

The sequence, after the click that turns it on (the click is also what lets the browser play sound):
1. **0–0.4 s.** The orange dot of "lightbox." flares, drops and strikes, with the power-on sound and a single ring.
2. **0.4–1.1 s.** A line of light runs out both ways from the strike. It is your script: one tick per scene, as tall as the scene is long. Written scenes are bright and unwritten ones are dim, and it makes a soft tick as it runs. A caption says whose script it is.
3. **1.0–1.3 s.** The orange mark rides the line to the scene you are on.
4. **1.3–2.0 s.** The line breaks into six and folds into the six machines of the room. Each frame draws itself top edge first, and the live machine appears inside it. The orange mark goes to the machine you are about to enter.
5. **2.0–2.9 s.** The camera walks up to that machine, and the header and dials come up around it.

Any click or key fast-forwards it. Repeat visits play it about 30% faster. With reduced motion set, it goes straight in.

**Paced (round 7b).** The first cut felt rushed, so the beats are stretched to about 4.5 s: the strike 0.8 s, the line running out 1.2 s, a held breath on the finished line with its caption 1 s, the fold 1.1 s, and a slower walk-in (1.35 s). The sequence's own clock is remapped, so the choreography is the same.

## Round 7c: nothing rushed
The rushed feeling came from how things moved, not only from how long they took:
- motions started at full speed;
- several things moved at once;
- nothing ever stood still.

**The opening is re-choreographed in real seconds, and only one thing moves at a time:**

| Time | What happens |
|---|---|
| 0–0.35 s | Stillness. |
| 0.35–0.95 s | The dot swells. |
| 0.95–1.5 s | It falls, under gravity, and strikes. The ring spreads flat across the table. |
| 1.5–3.0 s | The line glides out and each tick rises behind it. |
| 2.7–3.95 s | A held breath: the caption and the mark riding to your scene. |
| 3.95–4.4 s | Everything but the line lets go. |
| 4.25–5.55 s | The line lifts into the six frames, one after another. |
| from 5.45 s | A slow 1.8 s walk into the machine. |

Sine easing is used throughout, so nothing snaps.

**Visuals.** The line has a soft halo and a core with a glow, a lightbox glow rises under it, and every tick has a faint reflection in the glass.

**Site-wide pacing:**
- Camera walks: 1.6 s between machines, 1.15 s from the room, 1.05 s into the room. The easing is mostly sine, which halves the peak speed, so a walk never lunges.
- Machine start-up: 1.4 s.
- Slower glides for the scene head, marks, day and cast, hover and the tag, the lesson card, and the desk opening.

## Going live
- The page is served from this repository's Vercel project at `/design/lb4/`. `/lb4` and `/machines` redirect to it (see `vercel.json`).
- Added a description, `og:image` (`og.png`, a real capture of the atlas) and Twitter card metadata, the site favicon, and font preloads.
- Phones and small windows (under 860 px wide or 520 px tall) get a plain page: the wordmark, one sentence, "open on a laptop", and the picture. The instrument needs a real screen.

## LB-4 is the front door
- `/` redirects to LB-4 (`/design/lb4/`) for web visitors. The Android app, which adds `LightboxNativeAndroid` to its user agent and loads `/`, is left on the workspace.
- The existing workspace, with projects, saving and export, now lives at `/studio`. It is the same `index.html`, served through a rewrite, and its saved projects are on the same origin, so they are all still there.
- LB-4 links to it from a "workspace ↗" button in the header, and from the phone page.

## Round 8: an opening that takes its time
- Clicking no longer fast-forwards the opening, and repeat visits no longer play it faster. Only Esc skips it.
- About 10.8 s from the click, with every movement given time to come to rest:
  - the dot breathes, swells and falls;
  - the line runs out and the scene ticks rise;
  - the caption holds;
  - the mark rides to your scene;
  - the line folds into the six machines;
  - a slow walk up to the first machine.
- The gate screen:
  - letters surface one at a time out of blur, then the orange dot glows in, then the hint;
  - soft vignette and projector-rate film grain;
  - the wordmark rises and opens its letter spacing as the line appears.
- The line: bright filament ends while it runs, a light-table glow under it, and the strike rings out across the table as two ellipses.

## Round 9: the six machines in the header
- A header bar lists all six machines. Click one to fly to it, or press 1–6. The current machine is underlined in orange, and nothing is underlined while you are in the room.
- The "n / 6" counter is gone, since the bar shows the same thing. Below 1380 px wide, the draft line shortens to the day.

## Round 10: smoothness
Measured in headless Chromium with software GL, at 1440×900 @2×:
- switching machines went from 3 fps (567 ms worst frame) to 40–50 fps (33–83 ms);
- a machine at rest went from 4 fps to 60 fps.

Changes:
- A switch no longer redraws all six machines on the spot. Only machines never drawn are drawn. The machine you leave is captured once and frozen, and only the destination is live, at 0.6 resolution until the last 15% of the move.
- The room refreshes idle machines one at a time, every sixth frame, and only while the camera is still.
- The bloom buffer is 1/5 scale and refreshed every other frame at rest.
- The helper's mini-map draws every fourth frame.
- The 3D plate renders at most at 1.5× pixel ratio. When nothing on it moves, it redraws once every six frames. Select, engrave and resize wake it.
- Adaptive resolution: if frames average over 21 ms for 1.2 s (after the first 4 s), the canvas steps its pixel ratio down by 0.35, to no lower than 1, and the plate follows.

## Round 11: your own scripts, from your own browser
- `project.js` reads the workspace's save in this browser: IndexedDB `lightbox-portable-v64`, store `workspace`, key `current`. The workspace at `/studio` writes there, and its `/api/workspace` calls are answered locally. Nothing is fetched or sent. A browser with no save gets the sample, and no empty database is created.
- The project shown is `?project=<id>`, else the one picked in LB-4, else the workspace's last-opened one, else the most recently updated one. The header title opens a menu of your scripts plus the sample.
- It reads the active draft's screenplay documents (not trash, included only) in binder order. Each scene heading starts a scene.
  - Scene length in eighths comes from printed-line estimates: 58 characters of action or 35 of dialogue to a line, 55 lines to a page.
  - Cast is whoever speaks, with extensions stripped, ranked by number of scenes, up to 6.
  - Day or night comes from the heading. "Written" means the scene has anything besides its heading.
  - Day is the number of days since the project was created, and the day dial's scene count is linear over that.
- Write shows the scene's real lines, read-only, and the supervisor points to the workspace for editing. The sample's margin notes and its hard-coded page 38 / scene 14 are gone.
- Works from one scene up (tested with 1 and 12 scenes). Breakdown strips are capped at 34 px wide.
