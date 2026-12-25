# Round 2 scores
design: replay 7.5, pacing 6.5, story 6.5, onboarding 6.5, world 7.5, camp 7.5
tech: usability 6.5, performance 6.5, stability 8, music 7(code), sfx 6(code), co-op 4.5
art: style 8, light 7.5, characters 6.5, animation 6.5, places 8, effects 6.5, menus/hud 7
# written in dev, NOT TESTED: D1-D10 (p26,p27,p28), T1 T2 T3 T9, endless guests, midVerse, tuneIn, quota, twin tabs, farming, pad unplug, word-spacing
combat: feel 6.5, skill 5.5, playstyles 8, enemies 7, physics 7, destruction 7.5
# COMBAT to do
[x] C1 thrust exploit: guard held + tap attack. player.js:104 only when no act or >70%; :102 set gOff, no parry window; cost ~10 breath; duel.js heed() count per act id
[x] C2 fade ally/wolf between camera and target or <3 m; allies circle wide of duel boss, leave front cone
[x] C3 blade tell streak on the enemy in wind-up, side + colour (guard holds / will not)
[x] C4 Hollow takes half damage from the front until opened once
[x] C5 Moth Queen: cut/thrown blade on chain = pull; show key in PULL A CHAIN  [x] C6 King non-stuck hand 0.8 -> 0.35
[x] C7 Thunder +50% & stagger after 1 s  [x] C8 blasts knock small props (world.js:110 radius<1.5)  [x] C9 giant death first shot above fog
# ART to do
[x] A1 Shout (player.js:177 four rings) -> torn ink cone on ground + dust; drill -> ribbon spiral from blade tip; keep hero visible
[x] A2 keepers each own top/shoulder/build; always belly piece (fit.js:51-53)
[x] A3 faces: eye whites, iris follows, blink, brows, jaw opens; Tolla visor up
[x] A4 farewell(): cap glow, tint by boss, two flat ink frames, pieces readable
[x] A5 reveal(): fade scenery between camera and boss; title lower left; Queen front view
[x] A6 Den = shelf of relic pictures, sentence on hover
[x] A7 pack/beasts light (done in dev; bring chosen one forward?)
[x] A8 battle.js:33 dark puff at enemy feet -> land dust
[x] A9 allies out of a cone ahead of camera
[ ] A10 cap bright bone/skin
[ ] rival: last words vs banner (tale.js hollowLine 1.1s -> 3.4s); name shown twice (title + bar)
[ ] landmarks all tower+spiral: vary some
# DESIGN to do
[x] D1 win remembered in Camp (day++ on win, T.win kept, spoken first)  [x] D2 explain run: line at first card/road/death; offer Pup after early death; Home main
[x] D3 final always in firs/ribs  [x] D4 journey: warm 0-2, broken 3-5, cold 6-8, hour by stage; ten-step strip on road page
[x] D5 60-80 lines by event; Conductor phase 2/3 retry lines  [x] D6 first minute: hold wave till Haro spoke, powers appear as taught, pack kept back
[x] D7 tips by situation 2 per field, lock-on tip  [x] D8 talk closeups: stop work anim, face camera, mouth, no blur  [x] D9 winter scenes 1,3,5,7,10
[x] D10 fire before the last field, trader guaranteed at 7  [x] boss fields: no landing crater  [x] firstTime survives dying in field 0
# TECH to do
[x] T1 guests get win banking + end screen  [x] T2 bank echoes on every co-op exit  [x] T3 Set out/Today's hunt over a saved run: ask, bank; daily own slot
[x] T4 controls.js pad drawing from PAD/COMBO; lock short name  [x] T5 pad code entry wheels  [x] T6 pad remap + swap sticks
[x] T7 cut sounds by material (porcelain cloth wood stone metal), 3 variants, killing blow  [x] T8 garbage: rig.js _knit/update typed arrays, no hypot, far cloth half rate
[x] T9 host waits for guests ready, 30s, show who  [x] T10 rejoin same code 60s; host save co-op
[ ] endless co-op guests get no verse (net.js r_xmz 'verse')  [x] midVerse host fights on with controls off  [x] tuneIn passes 0.0167 (use dt)
[ ] store() quota error: tell  [x] two tabs: storage event  [x] quitRun echo farming (banks echoF*0.5 then resume)  [x] pad unplug pauses
[ ] "Click to go on" on pad  [x] word-spacing .12em for Reem Kufi
# DONE meanwhile in dev: voice page badges, beasts shelf, menu light, bestiary bug, menu row
# ROUND 3 design: replay 7.5 pacing 6.5 story 7 onboarding 7 world 7.5 camp 7.5
# ROUND 3 tech: controls 7 settings 7 perf 6 stability 6.5 music 6.5 sfx 6.5 coop 5.5
# ROUND 3 combat: feel 7 skill 7 playstyles 7.5 enemies 8 physics 6.5 destruction 7
# ROUND 3 art: style 8 light 7.5 chars 6.5 anim 6.5 places 8 fx 7 menus 7.5 hud 7
# ROUND 4 art: style 7.5 light 7.5 chars 6.5 anim 6 places 7.5 fx 7 menus 7 hud 7 (capes bunch, unmasking face, cuts lack body, dark figures, queen wings, icon grids, labels, gold glow)
# ROUND 4 design: replay 7 pacing 7 story 7.5 onboarding 7.5 world 7.5 camp 7.5
# ROUND 4 tech: controls 7 settings 7 perf 6 stability 6.5 music 7 sfx 6.5 coop 6
# ROUND 4 combat: feel 7 skill 5.5 playstyles 7.5 enemies 7 physics 7 destruction 7.5 (hold Thunder beats all; plunge spam; crowds are shooting; Queen mash; stone through giants; back covers target)
# ROUND 5 design: idea 8 replay 7.5 pacing 7 story 8.5 onboarding 7.5 world 8 camp 7
 D1 howl after any finished bar  D2 carry finished bars between fields  D3 tasks hear the song (hold +5/note in ring, spires crack near a note, howl lights fire)  D4 take a line from an old song in the camp book  D5 school ornament on the note  D6 voices one per field with a tip  D7 story scene after first kill of each giant  D8 replace % goods (supper picks a school) D9 weekly fixed song after winter 10 D10 fewer screens; road straight after writing
 dead: 3 spell systems (howl pays calls?), 21 calls wheel, voice ranks grind, 0 of 141, war/ladder/versus only under One fight
 broken: netGo known() main.js:205; dodge lesson counts any dash -> 'ghost'; WATCH HIM all through the lesson
# ROUND 5 art: style 7.5 light 7.5 chars 6 anim 6 places 7.5 fx 6.5 menus 8 hud 6.5
 A1 soft paint edges sdf.js mesh/SOLID_FS + ink line  A2 sky per land (count,swirl,contrast; quiet below 20deg) A3 sky stair-steps (blend neighbour stroke across aa) A4 one threat sign: ring at hero's feet, rim on attacker, hit = red screen edge  A5 camp faces: shine/saturation, sockets, lids, catchlight, neck, jaw on talkT, own torso piece each keeper, 3/4 framing A6 farewell follow largest piece; smaller burst glow A7 no big titles mid-fight (mastery.js:57) A8 dash streaks .3, cap sparks, no ring over locked enemy A9 vow cards one scene each, centred A10 road pictures 3 flat ones -> load
 broken: queen death cam; after her entrance she is out of view; THE QUIET LIFTS under minimap; Aldous entrance in lava; lesson over task line
# ROUND 5 combat: feel 7 skill 6 playstyles 7 enemies 7 physics 7 destruction 7
 C1 shout spam dominant (cost x1.6 each within 2.5s, half push, .25 no cut; rival not cleared while planting; 2nd shout in 3s -> answer) C2 red blow can be parried though lesson says no  C3 finale ignores build/mastery (perfect bar lifts cap to 18%, drops a bar from line 3; cap by loudness)  C4 five finals share one ending: cut tables, chairs alternate, beast, own last bar back  C5 maul mash parries by itself (gap from when chain could have come; .14 rest, .32 solo) C6 loud end rarely heard (volley back=3 sings two; kill on reeling foe sings, max 1 per 4s) C7 full song: a hit costs last bar; extra answers replay last bar struck verses at half  C8 duel camera hides him (offset .36->.75, yaw 6deg, 4.2 when guarding) C9 thrown living hit others  C10 holding guard passes line 1 (mercy only pup; else slow bar to 3/4)
 broken: ALDOUS FALLS body not shown
# ROUND 5 tech: controls 7.5 settings 7 perf 6.5 stability 6.5 music 7 sfx 6.5 coop 5    => average of all 28: 7.0
 T1 netGo known() -> songOf + two-tab rejoin test  T2 half round trip off landing times on guests (r_vol r_xfi es_)  T3 audio delay slider+tap test, parry timing normal/wide/very wide, flashes off  T4 second unordered channel for ps/es  T5 allocations rig.js solve 118KB/frame, cloth 74KB, minimap drawGround 21KB  T6 TURN option + clear message  T7 glint in MUST  T8 recorded transients (no)  T9 pad radial dead zone, curve, invert X, separate Y; touch buttons drag/resize  T10 useSave clear twin + read back + warn; undefined-name lint in test.mjs
 minor: songhud songT per frame -> dt
# ROUND 6 design (996932b): idea 8.5 replay 7.5 pacing 7 story 8 onboarding 7 world 7.5 camp 7.5
 D1 name leak thread() 'master'->'old', fireside WERE lines act<2  D2 landgoals s() hook from sang/howled (22 tasks)  D3 parry lesson expires: tips.miss, retry pike, TIPS parry  D4 field 8 peak + field 9 short/silent  D5 field ending shorter/varied; howl calls bell; ride the object  D6 lock ~16 verses behind story  D7 flat relics -> song rules  D8 camp trodden ground, bench behind keeper  D9 first visit home led (Tolla, trail, stone line)  D10 OLDV shared horizon: own heroes, glass ice shapes
# ROUND 6 art: style 8.5 light 8 characters 6.5 animation 7 places 8 effects 7.5 menus 7.5 fight screen 7
 A1 flowers too big (GV fw 3.3) A2 queen death hole (farewell uSee) A3 skin roughness A4 belt/hips bend with trunk; sa_cross A5 talk fill light, hat off skin A6 notes off hero A7 occluders 0.35 m A8 hair locks, open hands A9 talk poses, jump peak A10 settings backing; war title y178; red edge band top; hud.ban clear in take()
# ROUND 6 combat: feel 8 skill 8.5 playstyles 8.5 enemies/bosses 7.5 physics 7 destruction 8
 C1 giants on the drums, answerable (me)  C2 husk moveset C3 enemy visible (wolf fade, glow cap, rim) C4 no coin flips in duels C5 more blade branches C6 ragdolls hit props/each other C7 mastery banner -> note C8 king 2nd phase (me) C9 long landmarks breakUp C10 rivals learn shout  (lane fight6 in tech worktree)

## ROUND 6 TECH/SOUND (build 996932b)
controls 7, settings 7.5, performance 6, stability 7.5, music 6.5, sfx 6.5, together 7.5
Fixes: T1 music -27 dB vs effects -16.5 at default volumes (audio.js start/setVol, STAND, score MIX dum/tai); T2 thud/fall/land/hit/s_heavy/cut lose 8-15 dB under 250 Hz highpass -> add 300-2k knock; T3 guardBreak plays 'parry', hurt plays 'hit' -> own sounds broken/hurtMe (MUST, HEARD); T4 padOf/frame/rumble find(Boolean) -> picker by last used + mapping standard; T5 foley takes in a worker; T6 _pace target 30/60/120 + sharpness/shadows/grass options; T7 settings overflow: pin Back, fade, dark panel; T8 game speed 70-100% solo with music step; T9 TURN login (owner); T10 wheel direction + 150ms gap.

## ROUND 7 TECH/SOUND (build 1180bb7)
controls 7.5, settings 7.5, performance 6.5, stability 7, music 6.5, sfx 7, together 7
Fixes: T1 curtain() main.js:116 catch -> menu (me) T2 garbage 0.9MB/frame (speed lane) T3 camp tune 11.4 s -> 3-4 sections, night, story (music) T4 more bars per land, C section, break (music) T5 sting win/lost from piece's scale (music) T6 takes of hit/shout/shoot vary; near/far layers, muffle, voice() (music) T7 rumble patterns (me) T8 brightness, labels: Signs, Before, Hold in eye; key text 10px; languages T9 BUILD stamp in pack.mjs (me) T10 steam invites, own relay (owner)
Broken: iOS 'interrupted' audio state (me); controls line crosses the Wolf button
## ROUND 7 COMBAT (build 1180bb7)
feel 7, skill 8, playstyles 7.5, enemies/bosses 8, physics 8, destruction 8
C1 directional camera kick per hit (player.js:233, battle.js:102) C2 allies/rock out of the lens C3 cuts follow the stick (lockOn player.js:111) C4 dodge feeds song like parry, dodge verses C5 guard thrust costs more each time, shields catch third C6 light hitstop 3 frames fang/jaw C7 large buildings break in bites (tide houses domes spans, canyon adobes fins, nave buttresses) C8 third cut, pieces break on landing C9 paired attacks for groups C10 sparks off hero. Bug: player.js:160 random per frame deflection. King too hard solo?

## Round 7 DESIGN (build 1180bb7): originality 8.5, replay 8, pacing 7.5, story 8.5, onboarding 7.5, world 8, camp 8.5
D1 enemy whose turn it is guarded in wind-up, pack keeps off, 10+ blows/min reach you. D2 won lines by win number + 2-3 lines for win 4+. D3 Haro always arrives. D4 road card says what the task asks (OBJ[1]). D5 fields get a middle, min 75 s. D6 150 lines: beats on hunts played / reaching field 8 / first Conductor, keepers talk to each other. D7 three sentences opening. D8 endings true, clean vs scraped. D9 camp camera off tents, speech contrast.
bugs: NOBODY LANDED, THEY NEVER WOKE, HOME marker after every field.
PLAN lang: i18n by DOM observer + canvas fillText wrapper, exact lookup with digits->#; fr de es pt it pl; do when text is stable (round 8)
## ROUND 8 DESIGN (1493f000): originality 8, replay 7.5, pacing 6.5, story 8, onboarding 6, world 8, camp 7.5
F1 road card .ask class clash (fixed pos) F2 camp "What shall they raise?" blocks look(); make it a place, after tour F3 midway() in every task type + turns that touch the task F4 roadLine 30 whispers by land/hunts/deepest, 3 arrival lines per land F5 scene on first loss to Conductor, first field 8 F6 opening shot 2 shows Mute column; no building within 6 m F7 two Mute before Haro, skip hint F8 camp hums your last song F9 three winters with new enemy habit F10 three roads incl omen early after 5 hunts. bug gossip.js:49 needs F(3)

## Round 8 COMBAT (1493f000)
feel 7.5, skill 8.5, playstyles 8, enemies 8, physics 6.5, destruction 6.5
Fixes: 1 camera side offset .62->1.25 when target <3.5m (player.js:234) | 2 clean ghost dodge = opening cut worth a parry's return + full note | 3 rivals: locked half-health second phase, signature + new string, one per rival | 4 turns in all tasks (done) | 5 BIG scenery >1.9m ignores blade (world.js:233), use bite() | 6 burst(): third plane + small chunks | 7 guard cancels first 20% of slash | 8 dust hides hero at giant payoff | 9 maul mash too safe | 10 carts/boats/stacks break into own parts (things.js:69) | big: buildings from parts that fall when support goes; living enemies shoved into each other, walls, ledges | each blade one defensive answer of its own
Speed lane final: lab ce6238d (merge)

## Round 8 ART (af7b6c5; pictures judge_art8/)
style 8.5, light 8, characters 7, animation 7, places 8.5, effects 7, menus 8, fight screen 6.5
1 pike red = hero red -> bone/black + pale rim on hero (guise.js:23, threat.js) 2 kin hide the rival: ring 7 m, mark over head (fighters.js:64) 3 giants flash white (gfx.js:178, mighty.js turn light 14->5) 4 trail ends square (fx.js:66) 5 hit bursts on hero: glow+ring dim (fx.js:41,43) 6 Conductor face+death (stage.js reveal, rig.js skirt) 7 banner over giants (hud.js small if boss) 8 road cards wait 7 s for landmark 9 legs in combo (stance.js rig.js) 10 hero front bare, keepers lids/mouths
broken: MIRA: RUNNER over posture bar (hud under() 138->164); road page song strip cut off 1280x720; opening: HUD before film; Camp trees/hills/tents flat

## Round 8 TECH (af7b6c5; scripts judge_tech8/)
controls 8, settings 8, performance 7, stability 8, music 7, effects 7, together 7
1 guest rubble on giants throws (net.js:190 cut[1]) [me] 2 sung note buried: +0.9 dB only, own gain past compressor, duck fx 3 toll out of key 7/27 pieces 4 enemies no footsteps 5 front=back sound 6 toll one bell for all, 2 takes 7 garbage fighters:65 31KB threat:30 20 minimap:35 20 foes:52 16 fighters:139 15 [me] 8 14/27 pieces on D 9 prefers-reduced-motion [me] 10 COMBO/HOLD rebindable [me]
broken: sound('no') missing; second key vanishes silently [me]

## Round 9 COMBAT (6ba96b6)
feel 7.5, skill 8.5, playstyles 7.5, enemies 8, physics 7, destruction 7
1 duel camera orbits 25-30 deg so the rival is seen (player.js:240) [me] 2 bowl() closing speed, reach .2 (fighters.js:100) [lane mat] 3 material table: toughness, pieces, friction, bounce, chips (ruin.js:15 need(), world.js:225, audio.js:111 wrong names) [lane mat] 4 SETS2 rivals 2-3 more each (rivals.js:33) [lane riv] 5 fields 2-4: one more attacker, slower windup [lane riv] 6 a verse per school that rewires a button [me] 7 buildings hollow, beams/bricks on cut face [lane mat] 8 grass between camera and hero lies down [me]

## Round 10 TECH/SOUND (7352c8f)
controls 8.5, settings 8, performance 6.5, stability 8.5, music 7.5, effects 8, together 7
1 guest parry/Fang/Longjaw/slip do not stagger the crowd (player.js:179,184 answers.js:9,14 host only) [me] 2 deep() folds each note apart, wrong key vs Camp D, duck the piece [me] 3 garbage 876KB/frame: rig.js:42 107 rig.js:117 91 minimap 41 fighters:65 36 groundlife:19 21 [speed lane] 4 full Camp 559 calls 4.0M tris [speed lane] 5 Shouted Down dead for guest verses.js:96 [me] 6 hit thud fall boom lose 5-6 dB on small speaker: add 400-1500 layer 7 Held Beat must set unblock (battle.js:98-102) [me] 8 voices + ambience volume sliders [me] 9 Nintendo names [me]
DONE in wip after 7352c8f: guest reel/unsight/missed over net, Shouted Down for guests, held beat unblock, hum key+contour+duck, KNOCK layer (+3 dB small speaker), Voices/Wind sliders, NX pad names, card texts shorter, arch caps

## Round 10 DESIGN (7352c8f)
originality 8.5, replay 8, pacing 7.5, story 8, onboarding 7, world 9, Camp 8
1 camp lock-up at table (skip) [camp lane] 2 fields 1-3 let blows arrive: wolf/pack/Haro cannot kill or stagger a wound-up attacker; Haro only holds during parry/note lessons [me] 3 first pick: 3 short struck verses, way verse at 2nd pick (verses.js:137) [me; texts shortened already] 4 song strip big+bright during its lesson, spark from parry to note [me] 5 Raise payoff scene, rebuild after each [camp lane] 6 land cards on road page pale (baked pics) [me: check] 7 act moves without win: after ~8 hunts or 2 deaths to Conductor [camp lane] 8 empty 10 s in minute one: Haro drops as 2nd man falls [me] 9 passer-by steals prompt [camp lane] 10 meal names/first highlighted [camp lane] ; broken: 8 calls at once after field 1: g.few [me]; line under parchment on 2-line verse [me]; "Cut them down" over "SILENCE THEM" [me]; hold stone in marsh field 6 too hard (2/2 deaths 150 s) [me]; replay: a new thing in each of first ten hunts

## Round 10 ART (7352c8f)
art style 8.5, light 8.5, places 8.5, characters 7, effects 7, menus 7, animation 6.5, fight screen 6.5
1 third cut drives arms+blade through body (player.js:130 swings 1.85 past centre; stop ~1.1 for downward) anim +1.5 [me] 2 duel camera: rival hidden (orb .46 player.js:241): wider side angle, hero left third, higher; weaker for locked common [me] 3 hero can stand inside Buried King, raw red inner wall [me] 4 big props swallow camera in first hunt (fh_8): thin props between [me] 5 top-centre text up to 5 lines: one order + one callout, small callouts beside the hit [me] 6 Held Beat card (text done) + verse page on black: put dimmed land behind [me] 7 common enemies one clump: each type one big flat colour + clear size, light edge on next striker [crowd lane] 8 smoke/glow hide hero; King's base white disc [crowd lane] 9 Camp first seat faces the wolf's head; night faint light on markings+eyelids [camp lane after] 10 Conductor's end: robe collapse on snow, crown cut off in name shot [crowd lane?] ; guard icon over callout (fh_6); hero lost in deep water nave (ja_cull_nave_0)?

## ROUND 10 COMBAT (785a72d): feel 7.3, skill 8.0, playstyles 8.5, enemies 7.9, physics 8.0, destruction 8.4
1 rivals.js:85 one() never sets atk.on -> itsTurn fails; wolf covers the rival; hold wolf 5 m off in duels away from camera side
2 after parry push rival to 2.2 m; orb .75 inside 2 m; rim light open rival; halve parry burst
3 Through Them: camera swings to target .2 s (player.js startSlash 0.6 rad)
4 each style's signature one blow guard can't take, own verb; perfect dodge skips one blow not chain
5 half life opens with new sequence; all three before repeat; no fleeing until two shown; +25% second half life
6 giants gap cap 5 s, 3.5 s below half; Queen sweep after caught chain; Bore rings a fourth straight cut
7 hero outline through giants; halve glow within 3 m
8 shout dust delay .35 s, below knee; flash body-on-body hits
9 camera eases back 3 m + tilt up 1 s when >6 m thing tips
10 tips small at bottom 1.5 s; song chain beside life bar
vows: Many 81 kills in 31 s, clock won 27 s vs 46 -> bring down
broken: Kestrel stoop leaves top of frame

## ROUND 11 (03b9515)
DESIGN: originality 8, replay 8, pacing 7, story 7 (black screen), first hour 7, world 8, camp 7
 1 black screen [fixed a56ef9f] 2 first field too long [done wip] 3 row of notes [done wip] 4 a voice per person timed to the line [ ] 5 raises that change play: gate = one of the dead back for a hunt, drums = pick starting call, strings = practise a verse [ ] 6 verse pairs 8-10 [ ] 7 first road simpler [done wip] 8 camp held page: open modes one at a time [ ] 9 world remembers one scar/one saved thing per land [ ]
TECH: controls 8.3 settings 9 performance 7.3 loading 7.3 stability 8.2 music 8.4 effects 8.4 product 6.8
 1 triangles up to 4.8M: LOD.k into STEPS, plain shapes for dead/rubble [ ] 2 Steam: achievements, invites [ ] 3 own meeting server (owner) 4 ship shapes with desktop build [ ] 5 music top + saz low [ ] 6 real machine (owner) 7 spread first frame (start modes.js, placeRigs, Tower) [ ] 8 garbage
 bugs: curtain() stale job strands a guest; bind() Use on F doubles E
COMBAT 11: feel 7 skill 8 playstyles 8 enemies 8 physics 8 destruction 8
 1 first cut whiffs at 3.4 m+ (player.js:112 a.lt .62 -> .4 of dur, cap 17->26; twins longer wind-up) [ ] 2 crowd parry hidden: orbit .35 for any blow due .5 s, no zoom on guard (player.js:244) [ ] 3 fists skip heed/guards (fists.js:43,50) [ ] 4 duel cam hysteresis 6/9 m [ ] 5 giants ask 2-3 beat phrases before half [ ] 6 wreck between eye and hero fades [ ] 7 stumps: jagged top, walls, boards [ ] 8 king cam pull out if >half frame [ ] 9 spikes ok
 playstyles->9: each blade its own rhythm (longjaw keeps spin if you parry in it) physics->9: knocked men break scenery
 lanes running: perf(tech) steam(bodies) sound(snap); me: joins (verse pairs), raises, modes, scars
 combat done: 1 2 3 4
ART 11: style 8.5 light 8 places 8 hero 8.5 wolf 7.5 rivals 8.5 commons 7.5 giants 7.5 camp people 6.5 effects 7.5 menus desk 8 phone 6 animation 8 fight screen 6.5
 1 hero disappears: wolf fade over whole body (beasts.js:85), thin bone outline of hero through things, thin smoke/sparks on that line [me] 2 pack bolts x1/3 bright, half width; no cyan/blue in WAVE (rivals.js) battle.js:17,120 [me] 3 giants cutaway flat pale ink shape, camera 6.2->9 (gfx.js:185 player.js:244) [me] 4 gold warning: dark edge, white core on yellow lands, grass cleared, edge-only light, cap disc (threat.js) [me] 5 button word-spacing .16em [me] 6 phone hud [me] 7 camp first view round + people [art lane] 8 title pose (main.js:134 stance.js) [me] 9 verse cards bigger; "You have not done this" only when cards differ (modes.js:162) [me] 10 middle distance nave wheat bells [art lane]
 bugs: crater water edges [art lane], log in sky firs [art lane], camera against big wall [me], rival words under marker [me], camp path stubs + washing [art lane], phone landscape road rewards cut [me]

## ROUND 12 (f56b7df)
COMBAT 12: feel 8 skill 8.5 playstyles 7.5 enemies 8 physics 8.5 destruction 9
 1 perfect dodge opens a giant (shorter) + crowd: attacker hits neighbour 2 pack stands clear in duels (pack.js:57 findTarget, fighters.js:69) 3 giants: red move, feint, 2-3 phrases, no gap >3 s 4 cadence visible: notches on blade, tone per step, flare, dull drop, clear fullT 5 bodies merge: 1.5 m between player and master 6 king body clang, camera to live hand 7 rivals: floor until two late sequences 8 buffer scales to swing .35 9 CAUGHT: glint on second cut; conductor subtitle over feet
DESIGN 12: originality 9 replay 7.5 pacing 7 story 8 first hour 7 world 7.5 Camp 8
 1 Camp tour: raise = stop 3, map stop 4 (campguide TOUR, camp.js:93,133) 2 ties: from field 3 guarantee mate if you own half & have none, default slot beside, weight verses.js:138 2.4->6; aim 70% by field 6 3 first field: Haro 1 s after second pike, 5 pips, end on the captain not count (firsthunt.js:52) 4 three hunt skeletons, shown on road strip 5 first field captain fight = land job (knock him into the bell) 6 two more choices: mercy for rival, last bowl; each changes a line and a fight 7 mirror+pair finals end on own boss 8 "silenced" -> freed/woken 9 40 post-win lines 10 after Haro dmg x.7
 bugs: Haro speaks before landing (t>11 fallback); verse page title cut below 680 px tall; bell fills frame in parry lesson (clear 8 m)

## ROUND 13 (90ab960) judges running: combat13 design13 art13 tech13
 wip after publish: last road's two lands always differ
DESIGN 13: originality 8.5 replay 7 pacing 7.5 story 8.5 first hour 8 world 8.5 Camp 8.5
 1 count won hunts (best.hunts only in finish(); use taleOf.hunts in shapeFor, roads_, tour, offer; count abandoned) 2 palIn in duel at half life, both speak; pals left at home -> next hunt 3 giants' second self from 3rd meeting: name, coat, new phrase, start from half list 4 first spared one lives at Camp under own name; 3 kept: Unsung wears trophies + Haro refuses to teach until you give one back 5 fields: one 60 s no turn, one opens on swell, one spills into next with no road page 6 shape changes route: door starts cold, after doubles back to a land already fought (broken), each final own land 7 deal 4 shapes from a bag; guaranteed road meeting field 2-3 first hunt 8 hide ties until second verse 9 staging kneel: low, camera in, hide HUD
 bugs: "Ten fields, and then him" wrong; spared go in hollowed
TECH 13: controls 8 settings 8 performance 6.5 loading 7.5 stability 7 netcode 7 music 7.5 sfx 7 steam 6.5
 1 cloak detaches >90Hz (rig.js Cloth.update) 2 ragdoll throws on already-gone part (world.js:246 fighters.js:213) 3 held keys lost after pause (input.js) 4 garbage 5 desktop crash log, reload limit, save-fail notice 6 relay (owner) 7 F11 undone by lockNow 8 credits/licences page 9 languages (days) 10 seven 34px touch buttons; landscape weapon button covers marker
COMBAT 13: feel 8 skill 8 playstyles 7 bosses 8.5 physics 7.5 destruction 8.5
 1 cadence: Twins/Maul never fill in duels (twins: alternate hands/body part vs one target, +2 parry; maul blocked swing holds) 2 crowd.js: 37/162 called blows "too far": only callers who can arrive / lunge / pass drum on 3 giant windups hidden: rings over flames, thin fire inside ring, camera tilts to the limb last .5s 4 finals: Pair ends on itself from first run, Ride ends when giant falls 5 hanging debris world.js:273 sleep w/o support 6 behind.js white legs in water 7 mastery moves skip begin hook, no gap 8 Bore/Queen: one perfect = short opening
 C fang fills on empty air
ART 13: style 8.5 light 8.5 places 8 hero 8.5 wolf 8 rivals 8 enemies 8 giants 8.5 camp people 7 effects 7 desktop menus 7.5 phone 7 animation 7 readability 7
 1 howl pose hero .7s 2 fire: fade at quad edge, sd flat 3 nave shallow <knee, spray not dust 4 next striker rim, rest dim 15% 5 cap bursts 15% screen, hero on top 6 maker: wolf covers face, empty rings 7 phone banner over life bar portrait 8 phone settings tabs wrap, steppers, drop mouse/pad 9 camp hands wrists necks medic torso smith gauntlets 10 trample crop 5m in duel. craters black + teal puddle. wolf coat shingles, bare flank. King lean down before blow (face off screen)

# Round 14 (7fc53cb)
TECH: controls 7.5, settings 8.5, performance 7, loading 7, stability 8, netcode 7, music 7.5, sfx 7.5, languages 7, Steam 6
Fixes: 1 layout key letters (getLayoutMap, AZERTY/QWERTZ tables). 2 Shift+Tab overlay. 3 pause on blur/overlay when alone. 4 desktop.yml on src/**, npm run cut, artifact. 5 machine settings out of cloud save. 6 relay (owner). 7 word contexts Back#walk, Flashes, Wheels, 'Tu as été parti deux jours'. 8 garbage rig.solve 81KB, fighters.update 27, minimap.edge 21. 9 sound cap drops newest. 10 STORE.md languages.
DESIGN: originality 9, replay 7.5, pacing 8, story 8.5, first hour 8, world 8, Camp 8.5
Fixes: 1 land tasks dealt more (unseen first, flood/spill carry them, >=3 a hunt). 2 meetings store outcome done/ignored/hurt + lines (false memories bug; grave,wager,sleeper,late have none). 3 at most one optional rival a hunt, never two running. 4 meetings with a second half (singer at your fire, tired Mute open a front or stand against you, drum back asking double). 5 road reward words explained. 6 first verse always one that visibly hits. 7 trees task rule on first weak hit. 8 co-op story scenes. Bug: overheard during the tour.
COMBAT: feel 8.5, skill 9, playstyles 8, enemies 8.5, physics 8, destruction 9
Fixes: 1 landmark kills unmarked from full (threat.js:43 teams 1,9 only; landmarks.js land() cap 45; ruin.js:80, groundplay:64 unmarked too) 2 knocked-out called blow -> hand place to nearest free; >60% windup finishes unless dead 3 Bore free opening 4.5->1.5, gold tail sweep, less underground (giants.js:53) 4 five-step release own shape per blade, double dmg (cadence.js) 5 cadence hint first time each blade is picked, last notch flash 6 camera tilt .9->.6 under King hand 7 Lock on beat (duel.js Lock.update) 8 Moth Queen harsh? blasts. bug PERFECT/UP AGAIN overlap
ART (r14, 7fc53cb): style 8.5, light 8, places 8.5, hero 8, wolf 8, rivals 7.5, common enemies 7.5, giants 8.5, camp people 8, effects 7.5, menus desktop 8.5, menus phone 8, animation 7.5, READABILITY 7
Fixes: 1 faded bodies: hide cloth when fading starts, thin outline not dots (fighters.js:223) 2 allies one shared bright mark, muted in crowd 3 hit flash khaki -> white 2 frames then edge 4 canyon ground -20%, ring+blade dark ink edge on bright ground 5 giant camera .6 + fade chains near lens 6 wolf leap: stretch/tuck/reach (beasts.js:78) 7 tide reflections of near bodies smear (gfx.js:435) 8 first cut hangs in air (shins folded), dodge lean 9 fewer marks round a duel (triangle, ally names while locked) 10 coast wall camera to open side
Broken: camp toast over speaker line; phone Den Knucklebones wraps; Umma portrait pole+wedge; Whirlwind card name; road page song strip at 1280x720; Petra Maren Lune in both pack.js:22 and rivals.js:43; rival on lava no effect?
Also: faces (ear, eyelids, mouth corners), Marrow beard grain/lips, "You fell" page dim+wolf lying

# ROUND 15 (commit 82154e3)
## DESIGN (as it should be with the bell fixed / as it was shipped with the bell broken)
originality 8.5 | replay 8 (2) | pacing 7.5 (2) | story 8.5 | first hour 7.5 (2) | world 8 | Camp 8.5
Fixes: 1 bell [DONE ffbc76c] 2 Conductor silent for nine fields 3 eight of eleven road meetings are "stand in the ring" 4 Issa's return buried 5 novelty falls after hunt ~6 6 first-hunt banners overwrite each other [DONE: queue] 7 WATCH HIM before he exists [DONE] 8 gates rarely open
## TECH
controls 8 | settings 8.5 | performance 7 | loading 8 | stability 8 | netcode 7.5 | music 7 | sfx 7 | languages 7.5 | Steam 8
Fixes: 1 music has no loudness arc: coast -22.5 calm, -24.4 fight, -22 danger (score.js:25 tune falls to 0 in a fight; compressor evens the rest): calm -4 dB, tune ~.4 in a fight, danger +3 dB after compressor. 2 benchmark button 60 s: median, p95, p99 + card + settings to a file. 3 Linux build without --no-sandbox in CI, launch wrapper if it fails. 4 buffer guard .15 s (player.js this.guard, refused 18-55% of a slash). 5 floor on key text (fitKeys lang.js:64), HUD key letters ~8 px, Deck wants ~9. 6 TURN relay (owner). 7 plain setting names: Dead zone, Stick response, HUD size. 8 store art [DONE desktop/store]. 9 nightly 2 h soak of packed game. 10 Simplified Chinese.
Broken: desktop Left hand preset: backquote both changes blade and opens the map (input.js next blade on desktop, ease.js map). German Controls: "Drücken: geheul" lowercased before translating (controls.js).
## FIGHT
feel 8 | skill ceiling 9 | playstyles 8 | enemies and bosses 8.5 | physics 8 | destruction 9
Fixes: 1 Longjaw finisher threw foes out of reach [DONE] 2 pack capes same red as the hero: darken to ~45%, keep a trim (pack.js:42) 3 thin the wolf when it stands in the way, keep it out of the lane between hero and target 4 flash .7 for rivals and allies (fighters.js:199, duel.js:42) 5 a signature blow for each of the four commonest foes 6 ten verses that are only numbers get a visible act at level three 7 pairs strike every 6-9 s from field 5 (crowd.js:8) 8 light the edge of a leaning tower gold when a foe stands where it falls
## ART: stopped before it finished.

## Round 16 (four fresh judges, high setting, software render)
design: originality 6, replay 6, pacing 5, story 6, first hour 5, world 7, camp 6
fight: feel 6 (not seen), skill 7, playstyles 5, enemies 6, physics 6 (code), destruction 7 (code)
tech: controls 7, settings 8, performance 5 (unproven), loading 6, stability 7, netcode 6, music 6 (not heard), sfx 6, languages 8, steam 4
art: direction 8, characters 6, creatures 7, environments 7, effects 6, animation 5, interface 6, readability 4
Top fixes: readability (enemy colour/outline, fade allies); first hour (show only what is taught, name abilities); pacing (shorter hunt, story beats early); variety (verses change shout/mend, more third choices early)
