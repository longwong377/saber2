# Wolfnote

Play: https://longwong377.github.io/saber2/wolfnote/

The Quiet ate every sound in the world. You are wolf-sworn, and your
blade is the last note anyone can hear. The Mute are porcelain and gold, and
they want it back.

Runs in a browser tab. No install, no build step.

- **The Long Hunt**: choose your road, one field at a time. Learn a verse after each.
- **The Front**, **Endless**, **Duels**, **Sandbox**, a daily hunt.
- **Together**: up to four, hunting or against each other.

## Work on it

```bash
npm start      # http://localhost:8080/index.play.html
npm test       # quick checks, no browser
npm run pack   # the whole game in one file
```

| | |
|---|---|
| `src/main.js` | boot, clock, runs, menus to fields |
| `src/player.js` `rig.js` | blade, movement, powers, body, cloth |
| `src/fighters.js` `beasts.js` | the Mute, the wolf, the walking bell |
| `src/battle.js` `physics.js` | damage, shots, blasts, rigid bodies |
| `src/world.js` `theatres.js` | five places, cutting and marking them |
| `src/modes.js` `verses.js` `calls.js` | goals, upgrades, support |
| `src/models.js` `sdf.js` `gfx.js` `fx.js` | every shape and the inked look, made in code |
| `src/audio.js` | every sound and the music, made in code |
| `src/net.js` | playing together |

`dev/` holds viewers for models, places and combat.

The game that came before it, Battlefield Borz, is still played at
https://longwong377.github.io/saber2/shark/. Its source is commit `ed71b58`.
