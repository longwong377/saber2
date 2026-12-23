# Handoff

Read `CLAUDE.md` first: it says how to talk to the player and how to ship.

## Where it stands

- Wolfnote is live. Every feature on the old game's list is built, except the
  space station, which is left out on purpose. `REPORT.md` has the comparison.
- Nothing is running or unmerged. What is left is in `GAMEPLAN.md`, steps 6 to 9.
- **No person has played it.** Scripts have. Treat all feel, sound, difficulty
  and price numbers as first guesses, and believe the player over the code.

## What to do next

`GAMEPLAN.md` is the full list, in order. Start there.

1. Get the player's notes from playing, and fix those before anything else.
2. If there are none yet, check what is unproven:
   - frame rate on a real graphics card
   - how it sounds. Levels were measured, never heard
   - co-op over the internet. Only tried with windows on one machine
   - a real phone, and a real gamepad at the Camp
   - machines with three or more players
   - lesson times. A script got full marks every time, so they may be too easy

## What the player likes and hates

Likes: blade weight, cutting anything anywhere, returned shots, the overhead,
the steerable spin and stab, launching off the ground, throwing the blade,
fighting beside their own troops, outdoor maps, the inked look.

Hates: teleporting in or out, puny effects, helmet-like hoods, blue menus,
walls of text and checkbox lists, black circles under characters,
flat preview pictures, invisible walls, frozen or invisible allies.
Menus are a picture and a name; one sentence at most, on hover.

Unconfirmed: an earlier version of this list said the player hates indoor maps.
They do not remember saying it. Ask before ruling indoor places in or out.

## How to ship

1. Work on a branch, `npm test`, commit, push.
2. Merge into `claude/lightsaber-combat-game-lxw391`. That is the live branch,
   and only it deploys. It takes about a minute.
3. Open the live link and look. Then `node tools/pack.mjs /tmp/wolfnote.html`
   and send the file.

Each build is served from its own folder, `/wolfnote/b/<commit>/`, so a player
never gets half of one build and half of another. Friends on different builds
are told to refresh.

## Where the newer things live

- Bosses: `conductor.js`, `echo.js`, `finals.js` (the five last fields), `stage.js`
  (entrances and deaths), `rivals.js` (the Hollow).
- Music: `orchestra.js` (instruments), `pieces.js` (the tunes), `score.js` (plays them).
- Story: `tale.js`. Three wins at the last field, then a choice. Saved in `save.tale`.
- Looks: `gfx.js` is the whole renderer (sky light, contact shadows, reflections, temporal
  anti-aliasing, motion blur, eye adaptation). `BUILDS` in `fighters.js` gives body shapes,
  `jolt` in `rig.js` makes a body give from the side it is hit.
- Landmarks: `landkit.js` (the shapes), `landmarks.js` (climb, strike, bring down).
- First hunt: `firsthunt.js` (a new save is taught by playing). After a giant: `rest.js`.
- What each enemy wears: `guise.js`. Shell walls thinner than one cell come out full of holes.
- Lock-on is `sight()` and `locking()` in `player.js`. Rapid guard taps are punished on purpose (`parW`).
- Power cards are painted by `cardart.js`. A pad in menus is `padmenu.js`; show key names with `cue()`, never `keyName()`.
- What each land sounds like: `airs.js`. Footsteps: `tread()` in `audio.js`.
- Frame rate is kept by `_pace()` in `gfx.js`. A broken frame is caught by `safe()` in `main.js`.
- Saves: the last good one is kept beside the live one (`save.js`).
- Close-up when somebody talks: `closeUp()` in `camp.js`.
- The run: `LEGS` in `modes.js` (warm, then broken, then cold land), the ten-step strip in `ui.js`.
- What the Camp says after a win or a death: `talk.js`, with winter visitors (`comes`) in the same file.
- Clothes on the pack and the keepers: `wear.js`. Your own voices: `voicepage.js`. Beasts: `kinpage.js`.
- Relic, foe and weapon pictures: `portrait.js`, drawn from the real models.
- Pad buttons can be changed in Controls: `bindPad()` in `input.js`. Guard held turns one button into another (`COMBO`).
- Co-op: a dropped player keeps calling the same name for a minute (`again()` in `net.js`) and walks
  back into the same field (`late()`). The host's hunt is kept in `save.runT`, never over the solo one.
- What a cut sounds like comes from the name of the shape: `stuff()` in `audio.js`.
- Scenes clear their own stage: `glade()` in `world.js`.
- Reasons to come back: `mastery.js` (three moves per blade), `vows.js` (eight builds that
  change the rules), `winters.js` (ladder after the first win, and field grades),
  `things.js` + `landgoals.js` (two goals per land), `roads.js` (meetings on the road),
  `marks.js` (boss pieces at the Camp, effects that live on the blade).

## Checking without a person

```bash
npm test                                # quick, no browser
node dev/bots/hunt.mjs 7 270 0          # plays a hunt by itself
node dev/bots/friends.mjs               # three friends, out and home again
```

`dev/bots/kit.mjs` drives the real game for anything else.

- Drawing is very slow without a graphics card. `adv()` runs the game without
  drawing until the last frame. Use it, and do not read slowness as a bug.
- Menus fade in real time. After starting a mode, wait about a second between
  `adv()` calls or you will photograph a black screen.
- Do not edit `src/` while a browser test is loading.
- Passing checks do not mean it looks right. Open the pictures. The wounded
  were lying under their beds with every check green.

## Traps

- `assets/music/theme.mp3` is Star Wars music for the old game only. Never use it in
  Wolfnote, and do not ask about it again.
- A colour name that does not exist freezes the frame. Tests cover the road
  table only.
- `mark()` on trodden ground digs a crater, except at the Camp.
- In army against army, every player sees themselves as team 0.
- A `//` comment inside one of the long lines swallows the rest of the line. The file still parses.
- `new THREE.Vector4()` starts with w at 1.
- `load()` in `save.js` keeps only the keys listed in `DEF()`.
- `Math.hypot` is replaced in `util.js`; it takes up to four numbers.
- A field with the same name as a method hides the method. It has bitten once.
- The old game is frozen at `ed71b58`. Leave it, and its station, alone.
