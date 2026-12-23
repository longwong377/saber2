# Gameplan

Written after playing the live build with scripts and looking at the pictures
(build `2d4f7cc`). Work top to bottom. A step is done only when its test passes
on the live link.

Nobody has listened to the game or run it on a real graphics card yet. The
player's own notes come before anything here.

## 1. Fix what is broken (done)

| Fix | Seen | Done when |
|---|---|---|
| Duels fall to mashing | The Conductor died in 11 to 15 s on Wolf without landing a hit, and in 16 to 33 s on The Quiet. The Hollow died in about 7 s, to 4 or 5 cuts | A script that only mashes loses to both on Wolf. One that parries and dodges wins |
| Camera goes inside giants | On the Long Bore, 4 of 9 pictures showed only its skin. One more run went fully white | The camera treats giants as solid. No picture out of 30 per giant is blocked |
| Shout covers the fight | Its gold rings fill half the screen | You can see the enemy through it |
| Specks in the northern lights | Hollow Firs, Lantern Fen, The Long Rest | Smooth at every picture setting |
| Difficulty jumps late in a hunt | The masher cleared field 1 in under 30 s and died in 27 s on field 9, with no verses learned | Difficulty climbs evenly across ten fields |

## 2. Bosses worth the name (done)

- The Conductor has three phases already, but they share the same moves. Give each its
  own moves, music and arena change.
- It punishes repetition: the same cut three times gets caught and answered.
- Each Hollow style must be beaten its own way. The text already says how; the fight must require it.
- Every giant gets an entrance and a death worth watching.
- Five endings to a hunt instead of one, so the last field is not always the same.

## 3. Music (done)

Now: one scale, one pattern generator and one simple instrument set for every
land. Only the key and the tempo change. The Camp has one tune.

- A main theme you can hum. It returns in the menu, the last fight and the ending.
- A written piece per land: calm, fight and danger layers that blend.
- A piece for each giant, the Conductor and the Hollow.
- Better instruments: recorded or free-licence samples in place of raw tones.
- All of it original. `assets/music/theme.mp3` is the old game's Star Wars track and
  never goes into Wolfnote.
- Test: the player listens and says so. No measurement replaces that.

## 4. Story (done)

Now: a premise, short lines in the camp book, and a two-line ending.

- Three acts over several hunts. Each win at the last field moves the story on.
- Who the Quiet is, why the Conductor serves it, and what the Hollow gave up.
- Four or five named people at the Camp with their own thread, told while you do things.
- The old one from the lessons is part of it.
- Short scenes made in the game itself, and all of them can be skipped.
- A real ending, and a different one for a different choice.
- One or two sentences at a time. No walls of text.

## 5. Reasons to come back (done)

Now: 105 verses, 22 relics, 14 omens, four blades, a daily hunt.
The relics are the only thing you unlock for good.

- Mastery for each blade: new moves earned by fighting well with it.
- Builds that change the rules, not only the numbers. Aim for 8 that play differently.
- Two new goals per land that only that land can have.
- A harder ladder after the first win, one twist per step.
- Score and grade for each field, so good play is seen and can be beaten.
- Marks to earn: things worn or built at the Camp, never a checkbox list.
- Rare events on the road, so two hunts never go the same way.

## 6. Looks

The strongest part. Now it needs finish.

- Faces and hands up close, and more than one body shape in a crowd.
- Weight in movement: starts, stops, turns, and hits that land differently by angle.
- One landmark per land you can climb, enter or bring down.
- Water edges, contact shadows and distant detail.
- Rendering, without losing the ink: light taken from each land's own sky, metal, wet
  ground, cloth and skin that answer light differently, depth haze, reflections, tone
  mapping, bloom, temporal anti-aliasing, motion blur. Must stay fast.
- Then a panel of hostile reviewers scores every part of the game. Fix and repeat until
  it is 9 of 10 everywhere.

## 7. Things that break (mostly done)

- Done: blasts and giants bring buildings, rocks and landmarks down in pieces that stay and can be thrown.
- Done: fire spreads from body to body and through dry grass, water puts it out, wet ground carries thunder.

## 8. Menus (done)

- Relics are a shelf of objects. The Pack and the Beasts are people and animals you can see.
- A new player sees three entries, not sixteen.
- The gamepad works in every menu and its buttons can be changed. Colour-blind and text-size settings exist.

## 9. Runs well everywhere

- The game code is about 4 ms a frame, and makes less than half the garbage it did.
- Drawing: about 1.5 to 1.9 million triangles a frame (the old figure of 3.5 counted two frames). Speed on a real graphics card is still not measured.
- Test on a real laptop, a real phone, a real gamepad and between two houses.

## Order, and why

1 and 2 first: a last boss that falls to one button undoes everything else.
3 and 4 next: they are the furthest from what was asked.
Then 5, 7, 8 and 6. Step 9 runs alongside, starting as soon as someone can play.
