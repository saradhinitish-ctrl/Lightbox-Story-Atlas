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
