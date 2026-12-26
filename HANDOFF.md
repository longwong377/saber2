# Handoff

Read `CLAUDE.md` first: it says how to talk to the player and how to ship.
Last updated 26 December 2026 (UTC).

## Where it stands

- Wolfnote is live. The player calls it amazing. Nothing is half done.
- 26 December, second round, done and unplayed by them: about twice the enemies, harder hits, more shooting
  (`DIFFS.many`, `crowd()` in `modes.js`), a free fall into the first land (`skyfall.js`), the moth out of the
  view, a detailed great wolf that howls at burials, a real land under the Camp, recorded NPC voices.
  Ask how hard it feels now, and about frame rate.
- **Checkpoint 1** is commit `080f6e5855ad4eb901486f9bdcbb142468b82ffc`. "Go back to Checkpoint 1" means:
  put that commit's files back on the live branch as a new commit. No history rewrite. There is no tag.
- Since then only text has changed: the Steam tagline (`desktop/STORE.md`) and this file.
- The last talk was questions about how the game works, not new work. Do not start work unasked.

## Paused, half built

The player said "do it all" to a list, then "pause". Do not resume until told. Three parts sit unfinished and untested on their own
branches, cut from `56f4424`: `claude/wip-visit-the-land` (walk the country below the Camp), `claude/wip-wolf-tricks` (fetch, tricks,
the wolf in your song), `claude/wip-secrets-at-home` (moths, answering bells, Haro's arm stories, photos and trophies).
Not started: instruments by the fire, fishing off the edge, climbing and sliding down the great wolf, its nose three nights running.

## Ideas offered, not wanted or not taken

- Falling towers and severing blows singing notes. The player wanted only the tagline to say so.
- The wolf's bite opening an enemy, so the wolf feeds the song.

## Not proven

- How a whole hunt plays since it became six fields and a boss per act, with verses a third louder.
- Frame rate on a real graphics card. How it sounds: levels were measured, never heard.
- Co-op over the internet. `src/relay.js` is empty, so some networks cannot connect.
- A real iPhone or iPad: only their screen sizes and touches were tried, in Chromium, never in Safari. A touch screen starts on Medium,
  the page can be put on the Home Screen for a full screen, and sound plays with the ringer off (`audioSession` in `audio.js`).
- A real phone and a real gamepad. Fights with three or four players.

## Last judge round (16, strict, fresh judges, before the last changes)

Mostly 5 to 8 out of 10. Lowest: Steam readiness 4, readability in a fight 4 (partly fixed since),
performance, animation, pacing, first hour and playstyle variety 5. Details are in `saved/notes/ROUND2.md`
on the work branch `claude/kind-clarke-3s3l3w`. The player once asked for 9 across the board; ask before
taking that up again.

Left for a person before Steam: app number, signing, tests on real machines, a relay, co-op on two accounts.

## What the player wants

Go by what they say about the game as it is now, not by old lists of likes and hates. If a choice depends
on their taste and they have not said, ask. All words and music are original.

## How to ship

1. Work on your branch, `npm test`, commit, push.
2. Merge into `claude/lightsaber-combat-game-lxw391`. That is the live branch, and only it deploys.
   Keep the `saved/` folder off it.
3. A deploy takes about 5 minutes. Open the live link and look. Then `node tools/pack.mjs /tmp/wolfnote.html`
   and send the file.

Each build is served from its own folder, `/wolfnote/b/<commit>/`, so a player never gets half of one
build and half of another. Friends on different builds are told to refresh.

`bash tools/smoke.sh 3` runs every kind of field. `tools/smoke-{bell,fight,camp,steam,share,net}.mjs`
run with `node --import ./tools/lab-hook.mjs`. Never more than one two-player lab at a time.

## Where the newer things live

- `src/bighowl.js`: what a howl does to the light and to whoever is near. Light it changes is remembered and put back; anything set by
  others meanwhile becomes the new "before". By bar: how far, how hurt an ordinary enemy must be to go down, how hard the end lands.
- `src/nerve.js`: fear. A howl, a fallen captain and a fallen gifted one make plain foes back off for a moment. Keep it short: the
  player finds the game easy. Also `eluded`: a dash as a blow is about to land counts as a dodge, whichever way you went.
- `src/skyfight.js`: fog and dust shorten how far guns see, dust wind bends shots, and a storm strikes the ground. Guard under
  the strike and you hold it. The storm strikes only when playing alone. Keep the wind weak or shots miss and there is nothing to send back.
- `src/rush.js`: The Five, every giant against the clock. Solo. Opens after five hunts. Best time is `save.best.rush`.
- `src/bind.js`: the blade lock. Lean with their weight, strike on the drum, guard the shove, read three to open them. The player
  found plain clicking "super lame". Keep it a contest of reading.
- Riding the wolf is limited on purpose (`RIDE` in `player.js`): one cut at a time at half weight, no calls but the howl. The player
  found it overpowered. First person is `set.fp` (Settings, and the view key), in the saddle too.
- `src/coup.js`: the finisher on a giant (five giants, a way for each blade and for bare hands). Solo only, only when the last blow is
  yours. Bosses that are people still plead or have their own scene. Test with `f.halfd = 9`, or the giant gets up again at half.
- Drum-cannon: `DRUM` in `machines.js`, four shells, 3.4 s each to come back. Bare hands: table `M` in `fists.js`; the vow is x1.5.

- The beat: `crowd.js` (when anybody may strike, and the warning before it). Every blow on its way is in `inc`.
- The song: `deeds.js` (what a verse can do), `verses.js` (the verses), `song.js` (notes, bars, how loud, the howl),
  `songpage.js` (writing it), `songhud.js` (on the glass). The camp's book keeps every hunt's song.
- The last fight: `finale.js`. With friends the leader decides the next bar and tells the rest (`tell`, `heard`);
  each plays it to their own music and reports back (`poll`, `vote`).
- Lessons: `lessons.js`. Nothing that `modes.js` imports may import `lessons.js`, `ui.js` or `kinpage.js`.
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
- Steel, stone, wood and feet are modelled in `foley.js`, a few takes each, made while the game runs.
- One purse: notes and howls pay for the calls. A voice grows with the verses of its school (`FED` in `powers.js`).
- One sign for a blow on its way: `threat.js`. Co-op between two who cannot connect directly: `relay.js`.
- The second man in the paired last fight: `second.js`.
- The Moth Queen's body, wings and feelers: `moth.js`. The other giants are in `foekit.js`.
- What a note or a howl does to the task in hand, one entry for every land: `landsong.js`. Called from `heard()` in `modes.js`.
- How the giants fight: `mighty.js`. Each giant has a fixed list of moves (`play()` in `giants.js` and in `Giant` in `beasts.js`), every blow is put on a drum with `aim()`, and gold ones can be stopped with a guard or a cut on time (`turn()`), which opens the giant up (`turned()`). At half health the list changes (`gate()`).
- Verses that have to be learned from whoever you beat: `learn.js`. The save keeps `known`.
- The people of the Camp act what they say: `acting.js`. Body kits: `bodykit.js`.
- The first five lands' own buildings and skylines: `firstkit.js`. The pictures on the road cards: `landcard.js` (`waiting()` puts
  whoever stands in the way into the picture). The lands you may go to next are carved while you fight (`scout()` in `main.js`).
- What stands between you and the camera thins out: `veil()` in `threat.js`.
- On the desktop the save is a file as well: `DESK` in `save.js`, `desktop/preload.cjs`.
- The first walk round the Camp: `campguide.js`. It runs once, after the first hunt.
- Raising a thing: `campraise.js`. The Camp is built again after every choice; what was not there before is laid flat and hauled up. A new raisable thing needs a line in `LOOK` there.
- Haro at the fire and on the lookout: `campstory.js`. It moves the story on for somebody who never wins (`tale.fire`). What people hold while they say a line is `HOLD` in the same file.
- Anything staged at the Camp sets `camp.busyScene` with `lock`, `skip` and `update`. Keep its clock in `update`, never in the camera.
- The shape of a hunt: three acts of six fields and a boss. Fields are still numbered in tens (9 is the boss);
  `CUT` in `shape.js` lists the three skipped slots. Use `nextField`, `fieldNo`, `nth`, never `stage + 1`.
- The desktop build for Steam: `desktop/`. Its README says how to run and pack it.
- Steam itself: `desktop/steam.cjs` (the app number goes in `desktop/steam.json`), `src/steampipe.js` for co-op, `src/honours.js` for the achievements and what friends see. All of it is absent in a browser.
- An achievement is one line in `HONOURS`. After changing the list run `npm run honours` in `desktop/`. Its name in capitals may never change after release.
- The desktop build carries its shapes ready cut (`tools/cut.mjs`, `src/readycut.js`). Change a sculpt and only that one is cut again.
- The daily and the weekly hunt give everybody the same written song (`given()` in `song.js`, `weekly()` in `main.js`).
- Frame rate is kept by `_pace()` in `gfx.js`. A broken frame is caught by `safe()` in `main.js`.
- Saves: the last good one is kept beside the live one (`save.js`).
- Close-up when somebody talks: `closeUp()` in `camp.js`.
- The run: `LEGS` in `modes.js` (warm, then broken, then cold land), the road strip in `ui.js`.
- What the Camp says after a win or a death: `talk.js`, with winter visitors (`comes`) in the same file.
- Clothes on the pack and the keepers: `wear.js`. Your own voices: `voicepage.js`. Beasts: `kinpage.js`.
- Relic, foe and weapon pictures: `portrait.js`, drawn from the real models.
- Pad buttons can be changed in Controls: `bindPad()` in `input.js`. Guard held turns one button into another (`COMBO`).
- Co-op: a dropped player keeps calling the same name for a minute (`again()` in `net.js`) and walks
  back into the same field (`late()`). The host's hunt is kept in `save.runT`, never over the solo one.
- What a cut sounds like comes from the name of the shape: `stuff()` in `audio.js`.
- Scenes clear their own stage: `glade()` in `world.js`.
- Enemies attack in pairs: `PAIRS` and `pair()` in `crowd.js`. A foe whose turn it is (`itsTurn()` in `fighters.js`) is left alone by the pack.
- Half way through a field something arrives: `midway()` in `modes.js`. (`turn()` there belongs to the war field in `war.js`.)
- What people say on which hunt, on which win, and to each other when you pass: `gossip.js`, used by `tale.js`.
- A clean end and a scraped one read differently (`DONE` in `modes.js`, `scar` in `landgoals.js`).
- Destruction lives in `src/ruin.js`: every blow on anything big scars it, takes corners off, makes it lean, then fells it the way it was hit. It breaks into its own parts where it lands, hurts whoever is under, and leaves a stump and chunks to climb and cut. `w.hf` is the weight of the next blow. Both sides of a co-op game get it from the cut events, and `world()` in `net.js` puts right what was missed.
- What a thing is made of lives in `src/matter.js`: one row per material (blows it takes, how it gives, chips, dust, slide, weight, sound, what a cut shows) and the list of which shape is made of what. A new shape in a land must be added to that list; `npm test` fails if it is not. `ROOMS` says which houses are hollow and what falls out of them. The cut faces themselves are drawn in `src/gfx.js` (`CUT`).
- Your wolf: `wolflook.js` (everything you can choose, and `wolfOf()`, which makes any look valid), `wolfkit.js` (body), `wolfcoat.js` (coat, markings, paint, scars), `wolfwear.js` (what he wears; `Self` puts it together), `wolfpet.js` (stroking him in the Camp). A new choice needs a row in `wolflook.js` and words in `src/lang`.
- Common enemies up close: `mutekit.js`. Beasts: `kinkit.js`. Rivals' masks: `rvkit.js`.
- The duel with Haro at home: `campduel.js`. Four ranks, solo only. `camp.busyScene.live` is true while it runs (no `lock`: the keys are yours), and everything it changes on the hero, the hud and Haro is put back in `unfight()`.
- How each person talks: `speech.js`. The lines are recordings (Kokoro, Apache-2.0) in `assets/voices`, listed in `src/voicelist.js`. `au.speech.say()` says a line, `mouth()` moves the lips to it. A line without a recording is only a hum, so after writing new lines run `node tools/voices/lines.mjs --missing` and then `tools/voices/render.py`, whose first lines say how.
- Work put off so that it never lands in the middle of a fight: `late.js`. Solo players in the music: `soloists.js`.
- Pad rumble is `feel(name)` in `input.js`. A broken load goes back to the menu through `broke()` in `main.js`.
- Physics has one change of ours, written at the top of `vendor/rapier/rapier.es.js`.
- Reasons to come back: `mastery.js` (six moves per blade, three for bare hands), `vows.js` (eight builds that
  change the rules), `winters.js` (ladder after the first win, and field grades),
  `things.js` + `landgoals.js` (two goals per land), `roads.js` (meetings on the road),
  `marks.js` (boss pieces at the Camp, effects that live on the blade).

- `answers.js`: what each blade does with a blow besides turning it. Fang goes on through,
  Twins turn the next one too, Longjaw passes it on, Maul walks through a red one.
- `interlude.js`: short scenes on the road (the first loss to the Conductor, the first
  sight of his hill), and `march()`, a column of Mute walking by.
- `whispers.js`: what the road says, by land and by how far you have been. Nothing repeats
  while there is something new.
- `midway()` in `modes.js` now runs in every task but the quiet ones. `TURNS` says which.
- Verses marked `way: 1` in `verses.js` change what a button does (Held Beat, Kept Blow, Shouted Down, Lightning Rod, Through Them, Set On). They are always awake once written, whatever the song is doing. `offer()` puts one in the hand early in a hunt.
- In a duel the camera stands to one side (`orb` in `player.js`), so the other one is not behind your back. `aimO` is the eye the aim is taken from.
- What a thing is made of, and so how it breaks: `src/matter.js`. The big buildings are hollow.
- The Camp lies in a great wolf: `greatwolf.js` (what it does), `hushkit.js` (its shape), `hushpose.js` (how it lies). `wakeOf()` says how awake it is. It hums `tale.tune`, the song of your last hunt. `howl()` lifts it at a burial, however asleep it is; its voice there is `bay()` in `campsound.js`. A mirrored matrix lights a shape from the wrong side: cut the other side instead (`gwLegR`).
- The hero's legs in a combo: `footwork.js`. The hero's coat: `herokit.js`.
- Rivals have a second half (`second()` and `SETS2` in `rivals.js`). Three
  sequences each that only come after half life are in `turns.js` (`LATE`); the
  Two Chairs fight as a pair in `duet.js`. How often a field strikes is `every()`
  in `crowd.js`; `lab-fight.mjs --fate` says what became of each blow.
- In a duel the wolf walks round behind the rival and waits to be called (`wat` in `beasts.js`). After a parry the two of them are put 2.2 m apart (`apart()` in `answers.js`). A rival that is open has a light edge.
- Near a giant the camera stands further back and sees through it (`nearG` in `player.js`, `uSee.w` 2 in `gfx.js`). When something tall falls in front of you it looks up (`looked()`).
- The song lies over the life bar and moves to the middle only while it is being taught (`songhud.js`). What you just did is said beside the hero; the top of the screen is for orders; tips are low down (`hint()` in `hud.js`).
- Roads offer what you have not played first and say so (`played()` in `modes.js`).
- `tools/smoke-camp.mjs` talks to everybody at the Camp and fails if a line loses the camera or keeps it. Haro and Oren are not `Folk`: their size is in `f.m.rig.k`.
- The pictures of the lands (`src/lands/<land>-<hour>.webp`) are taken in the game by `tools/postcards.mjs`. They are on the road page (`landcard.js`) and cover the wait before a place (`veil()` in `main.js`). When a land's look changes, take its pictures again and look at each one.
- The Camp's flags, props and people are each sewn into one thing to draw (`onebody.js`, `standstill.js`). So are you and your pack in a fight.
- Every shape has plainer lists of faces for further off, cut by `plain()` in `gfx.js`. A dot of the picture is about 1.7 mm wide per metre away; a cell of two dots is not seen.
- Work that can wait goes through `later()` in `gfx.js`: a millisecond a frame, as much as fits while the curtain is down.
- Grass is `turf.js`: only the beds in sight are drawn.
- `late.js` lists what each land is built from, so only that is cut before you enter.

- The country under the Camp, all made once and kept: `farshape.js` (heights, rivers, roads, villages, fields, the chalk wolf, as numbers), `farland.js` (draws it), `fartools.js` (its light and bricks), `farkit.js` (the bell, face, hand, arch, horn), `farwork.js` (what people built), `farlife.js` (carts, boats, folk, beasts, birds; the card moves them, each has its hours). Anything new down there must ask `water()` and `road()` first.
- Down there the tale shows: until act 3 the face has no mouth and one patch stays grey. After it, a new mouth and scaffolding, and the grass comes back.

### Since a56ef9f

- `src/ties.js`: 19 pairs of verses that make a third thing when they stand side by side. `ends(song, i)`, `mates(id)`. Found ones are kept in `save.ties`.
- `src/cadence.js`: each blade has its own beat (`p.flow`, 0 to 5). Full, the next heavy cut lets it go.
- `src/landmem.js`: where you fell and where you have won, per land, in `save.lands`.
- `src/behind.js`: your outline when something stands before you.
- `mighty.js` `spit`, `chain`: the small beats between a great one's big ones.
- `camplife.js` `GROWS`: lanterns, shade, strings, the gate and the second tents now change a hunt. `run.camp` holds it. `isOpen(save, mode)`: the other modes open one hunt at a time.
- Phone: three calls under the thumb, the rest fold out (`touch.js` `more`).

## Checking without a person

```bash
npm test                                # quick, no browser
node --import ./tools/lab-hook.mjs tools/lab-fight.mjs parry:cull:canyon:5 --n 4 --miss 0.15   # a fight, no browser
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
- `node --import ./tools/lab-hook.mjs tools/smoke-net.mjs 15` plays every giant and last fight with two people on a bad line and looks for crashes on both sides (a guest hitting a giant used to break, and nothing noticed).
- A land's floor must not be the colour of the hero's coat. Ashen's is ash, Redthroat's is sand; the red is in the walls.
