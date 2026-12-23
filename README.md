# Wolfnote

Play: https://longwong377.github.io/saber2/wolfnote/

The Quiet ate every sound in the world. You are wolf-sworn, and your
blade is the last note anyone can hear. The Mute are porcelain and gold, and
they want it back.

Runs in a browser tab. No install, no build step.

- **The Long Hunt**: choose your road, one field at a time. Learn a verse after each.
- **The Front** and **Two Armies**: big fights with your own named pack.
- **Endless**, **Duels**, **Sandbox**, a daily hunt.
- **Home**: a camp you walk about in. Your pack, your beasts, your dead.
- **Together**: up to four, at home, hunting, or against each other.
- New here? **Lessons**, on the front page.

## Work on it

```bash
npm start      # http://localhost:8080/index.play.html
npm test       # quick checks, no browser
npm run pack   # the whole game in one file
```

| | |
|---|---|
| `main.js` `ui.js` `hud.js` `input.js` `touch.js` | boot, runs, menus, everything on the glass |
| `player.js` `duel.js` `fists.js` `powers.js` | blade, guard, bare hands, the voice |
| `rig.js` `fit.js` `look.js` `maker.js` | bodies, cloth, and the character maker |
| `fighters.js` `foes.js` `giants.js` `rivals.js` | everyone who wants to stop you |
| `pack.js` `kin.js` `beasts.js` `machines.js` | everyone, and everything, on your side |
| `battle.js` `physics.js` `war.js` `modes.js` | damage, rigid bodies, armies, goals |
| `verses.js` `verses2.js` `calls.js` | upgrades, relics, support |
| `world.js` `theatres.js` `groundplay.js` | twelve places, craters, things to use in them |
| `camp*.js` `together.js` | home, alone or with friends |
| `lessons.js` `bestiary.js` `emotes.js` `minimap.js` `photo.js` | the rest |
| `sculpts.js` `*kit.js` `sdf.js` `gfx.js` `fx.js` | every shape and the inked look, made in code |
| `audio.js` `campsound.js` | every sound and the music, made in code |
| `net.js` | playing together |

All of it lives in `src/`; each file says what it is on its first line.
`tools/stage.sh` lays out the site so that every build keeps its own folder.

`dev/` holds viewers for models, places and combat.

The game that came before it, Battlefield Borz, is still played at
https://longwong377.github.io/saber2/shark/. Its source is commit `ed71b58`.
