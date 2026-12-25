# Picking this up again

Saved 25 December 2026, about 00:55 Arizona time. This folder is only on the work
branch `claude/kind-clarke-3s3l3w`. The game itself is on the default branch.

## Live and tested

- The bell home works again. Before that, no hunt could get past its first field.
- New opening screen, new logo, app icon, Steam pictures (`desktop/store/`).

## Unfinished (folder `unfinished/`)

Each `.patch` is one agent's work, made on top of commit `82154e3`.
Read it, `git apply --3way`, run `npm test`, then the labs in `tools/smoke*`.

- `…-838-6` bugs in the run: starting from the Camp table, daily and weekly roads, winters, gifts, gates
- `…-838-7` bugs in hands and pages: gamepad in menus, rebinding, photo mode, sandbox box. Finished, not merged
- `…-838-8` bugs in the fight (nine of them; list below)
- `…-838-9` bugs in the engine: colour rows run out, text left on screen when leaving, music changes with a hole
- `…-838-10` bugs in co-op
- `words/` Russian (`src/lang/ru.js` begun), and corrections to German, Spanish, French, Portuguese

Fight bugs found: charged third cut flies past the enemy; a Hollow's second half can be
skipped; the Carillon without legs never falls again; "Leave the Blade" after a Second
Wind; "Held Beat" rewards the wrong cut; a push just before the drum counts as wrong in a
blade lock; "Rest" does not hold back lancers; the full blade's finisher is not in slow
motion; the lock stays on an enemy you turned.

## Judges, round 15 (`notes/ROUND2.md` has every round)

Design: originality 8.5, replay 8, pacing 7.5, story 8.5, first hour 7.5, world 8, Camp 8.5.
Tech: controls 8, settings 8.5, performance 7, loading 8, stability 8, netcode 7.5,
music 7, sound effects 7, languages 7.5, Steam 8. Fight and art were still being judged.

## Next, in this order

1. Merge the patches above, test, publish, look at the live game.
2. Music needs a loudness arc: calm 4 dB lower, keep the tune in a fight, danger 3 dB up (`score.js`).
3. The Conductor should speak during a hunt, not only at its end.
4. Road meetings: eight of eleven are "stand in the ring" (`wait()` in `roads.js`). Give five their own act.
5. Issa back at the Camp earlier (`talk.js`, `tale.js`). Gates open more often (`gates.js`).
6. Guard should remember a press for 0.15 s. Smallest size for key letters. Plain setting names.
7. Trailer: `tools/store/film.mjs`. Screenshots at 1920x1080.
8. A last look at: rivals from the play camera, giant camera distance, phone pages.

Only the owner can do: Steam account and fee, app number (`desktop/steam.json`), signing
certificates, price, age rating, a two-account co-op test, a relay server.

## Tools (folder `tools/`)

`hunt16.mjs` plays a whole hunt through the real pages. `realload.mjs` photographs the
real start. `store/` makes the Steam pictures and cuts the opening screen into layers.
`save.sh` refreshes this folder. They expect the paths of the container they were made in.
