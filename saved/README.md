# Picking this up again

Saved 25 December 2026, about 00:55 Arizona time. This folder is only on the work
branch `claude/kind-clarke-3s3l3w`. The game itself is on the default branch.

## Live and tested

- The bell home works again. Before that, no hunt could get past its first field.
- New opening screen, new logo, app icon, Steam pictures (`desktop/store/`).

## Unfinished

- The bug fixes for the run, for hands and pages, and for the engine are merged into the game.
- Still to fix: nine fight bugs (below) and ten co-op bugs (guests' men lose what they earned; a 30 s wait
  when picking up a kept hunt; foes in Endless too soft for guests; no point for the host in "Fight each other";
  standards shown metres off for guests; a falling tree hurts once per player; shared life reaches only the host;
  a name left on screen at the Camp; guests never see the bell come; lit fires and footprints missing for guests).
- `words/` Russian (`src/lang/ru.js` begun). The proof-reading of the other four languages was stopped before it gave results.

Fight bugs found: charged third cut flies past the enemy; a Hollow's second half can be
skipped; the Carillon without legs never falls again; "Leave the Blade" after a Second
Wind; "Held Beat" rewards the wrong cut; a push just before the drum counts as wrong in a
blade lock; "Rest" does not hold back lancers; the full blade's finisher is not in slow
motion; the lock stays on an enemy you turned.

## Judges, round 15 (`notes/ROUND2.md` has every round)

Design: originality 8.5, replay 8, pacing 7.5, story 8.5, first hour 7.5, world 8, Camp 8.5.
Tech: controls 8, settings 8.5, performance 7, loading 8, stability 8, netcode 7.5,
music 7, sound effects 7, languages 7.5, Steam 8. Fight: feel 8, skill 9, playstyles 8, enemies 8.5, physics 8, destruction 9.
Art was stopped before it finished.

## Next, in this order

1. Fix the fight and co-op bugs above. The fight judge's list is in `notes/ROUND2.md`.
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
