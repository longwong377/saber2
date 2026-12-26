// What things are made of. One table: how much it takes, how it gives, what comes off it, how the pieces slide and ring, and what a cut through it looks like.
// Every shape that stands in a land is named in OF. tools/test.mjs fails if one is missing, so nothing is ever left to a guess.
//  need: how many blows, against plain stone.  most: never more than this, however big (a plain swing is about 16, the Maul's 45)
//  gives: break (blocks), split (along the grain), shatter (shards from where it was struck), buckle (dents, then comes loose whole), burst (nothing left but the loose of it), crumble (blocks that go on breaking)
//  t: size of the lumps.  fr, re: how it slides, how it springs.  dens: weight.  roll: how soon a rolling lump stops
//  chip: [shape, how many, smallest, biggest, stretch x y z, how fast, seconds, air].  dust: [colour or 0 for its own, how much, how thick].  snd: which cut in audio.js
//  face: what a cut through it shows, see cutface() in gfx.js.  spk: sparks off it.  scar: colour of a cut in its skin
export const MATTER = {
  stone: { need: 1.15, gives: 'break', t: 0.62, fr: 0.82, re: 0.06, dens: 1.6, roll: 1.6, chip: ['rockA', 1, 0.05, 0.19, [1, 1, 1], 1, 8, 0], dust: [0, 1, 0.8], snd: 'stone', face: 1, spk: 1, scar: 0x15100f },
  brick: { need: 0.95, gives: 'break', t: 0.5, fr: 0.85, re: 0.04, dens: 1.3, roll: 2.4, chip: ['mtBrick', 1.9, 0.8, 1.5, [1, 1, 1], 0.9, 11, 0], dust: [0xd8c8b4, 1.8, 0.9], snd: 'stone', face: 2, spk: 0.4, scar: 0x5a3428 },
  adobe: { need: 0.7, gives: 'crumble', t: 0.46, fr: 0.95, re: 0, dens: 1.2, roll: 3, chip: ['rockA', 1.6, 0.04, 0.15, [1, 1, 1], 0.7, 8, 0], dust: [0xd89a64, 2.2, 1], snd: 'stone', face: 3, spk: 0, scar: 0x6a3a20 },
  wood: { need: 0.8, gives: 'split', t: 0.62, fr: 0.62, re: 0.16, dens: 0.8, roll: 1.4, floats: 1, chip: ['mtPlank', 1.2, 0.25, 0.9, [0.55, 1, 0.6], 1.15, 11, 0], dust: [0xb89468, 0.55, 0.6], snd: 'wood', face: 4, spk: 0, scar: 0xc89458 },
  root: { need: 1, gives: 'split', t: 0.7, fr: 0.9, re: 0.08, dens: 1.0, roll: 2, floats: 1, chip: ['mtPlank', 0.9, 0.2, 0.6, [0.5, 1, 1.4], 0.8, 10, 0], dust: [0x5a5a44, 0.4, 0.6], snd: 'wood', face: 5, spk: 0, scar: 0xb89a6a },
  glass: { need: 0.2, most: 30, gives: 'shatter', t: 0.6, fr: 0.07, re: 0.12, dens: 1.25, roll: 0.5, chip: ['mtPane', 3.2, 0.35, 1.5, [1, 1, 1], 1.5, 12, 0], dust: [0xeefaff, 0.35, 0.45], snd: '', face: 6, spk: 0.3, scar: 0xf4fcff },
  ice: { need: 0.35, most: 60, gives: 'shatter', t: 0.6, fr: 0.05, re: 0.06, dens: 1, roll: 0.6, floats: 1, chip: ['mtPane', 2, 0.4, 1.1, [1, 0.8, 2.2], 1.2, 9, 0], dust: [0xf2f8ff, 1, 0.7], snd: '', face: 7, spk: 0, scar: 0xf4fcff },
  metal: { need: 1.25, gives: 'buckle', t: 1.3, fr: 0.32, re: 0.3, dens: 2.4, roll: 0.75, chip: ['mtPane', 0.5, 0.3, 0.8, [1, 0.6, 1.5], 1.4, 9, 0], dust: [0x8a7a68, 0.3, 0.5], snd: 'metal', face: 8, spk: 2.6, scar: 0xe8d0a0 },
  bone: { need: 0.8, gives: 'split', t: 0.7, fr: 0.45, re: 0.22, dens: 0.95, roll: 1, floats: 1, chip: ['mtPane', 1.5, 0.35, 1, [0.6, 1.5, 3], 1.2, 9, 0], dust: [0xf0e4d0, 0.8, 0.7], snd: 'heavy', face: 9, spk: 0, scar: 0x7a5a50 },
  coral: { need: 0.5, gives: 'break', t: 0.5, fr: 0.8, re: 0.12, dens: 1.1, roll: 1.8, chip: ['rockA', 2, 0.03, 0.12, [0.7, 1.6, 0.7], 1, 8, 0], dust: [0xf6c4ac, 0.8, 0.7], snd: 'heavy', face: 10, spk: 0, scar: 0xfff0e0 },
  salt: { need: 0.5, gives: 'crumble', t: 0.5, fr: 0.7, re: 0, dens: 1.1, roll: 2.6, chip: ['rockA', 2.4, 0.025, 0.11, [1, 1, 1], 1, 8, 0], dust: [0xfcf6f2, 2, 0.9], snd: 'stone', face: 11, spk: 0, scar: 0xffffff },
  slag: { need: 1.05, gives: 'break', t: 0.58, fr: 0.75, re: 0.05, dens: 1.5, roll: 1.6, hot: 0.75, chip: ['rockA', 1.3, 0.05, 0.17, [1, 1, 1], 1.1, 8, 0], dust: [0x3a3034, 1.4, 0.9], snd: 'stone', face: 12, spk: 1.4, scar: 0x0c0808 },
  fungus: { need: 0.35, gives: 'crumble', t: 0.42, fr: 0.9, re: 0.36, dens: 0.45, roll: 2.4, floats: 1, chip: ['rockA', 2.2, 0.05, 0.17, [1.5, 0.6, 1.1], 1, 9, 0.5], dust: [0xffd0a0, 2, 0.6], snd: 'reed', face: 13, spk: 0, scar: 0xffe8c8 },
  straw: { need: 0.2, most: 24, gives: 'burst', t: 0.9, fr: 1, re: 0, dens: 0.18, roll: 4, floats: 1, chip: ['mtTuft', 3.6, 0.7, 1.7, [1, 1, 1], 1.1, 11, 2.6], dust: [0xe8c878, 1.1, 0.5], snd: 'reed', face: 14, spk: 0, scar: 0xa87830 },
  reed: { need: 0.35, gives: 'split', t: 0.7, fr: 0.8, re: 0.05, dens: 0.5, roll: 2, floats: 1, chip: ['mtTuft', 1.4, 0.4, 0.9, [0.7, 1.3, 0.7], 0.9, 9, 1.6], dust: [0xa8a870, 0.4, 0.5], snd: 'reed', face: 13, spk: 0, scar: 0xc8c890 },
  cloth: { need: 0.25, most: 30, gives: 'split', t: 1, fr: 1, re: 0, dens: 0.3, roll: 4, floats: 1, chip: ['mtTuft', 1.6, 0.6, 1.4, [1, 1, 1], 0.8, 9, 2.2], dust: [0xc8a888, 0.6, 0.5], snd: 'cloth', face: 14, spk: 0, scar: 0x4a2a20 },
};
// what each thing is. Written out, land by land
const L = {
  stone: 'rockA rockB rockC mesa arch hand2 face obelisk stoneUp cairn pillar gRock tBust tSpan cHoodoo cFin cNat lmArch lmBell mHeron dCairn bBeast bLant bMount oStack yBase yVent yStone mdWall',
  brick: 'vBridge vHouseA vHouseB vHouseC vHall vWell tHouse tDome lmClock lmSpire naNave naHermit naButt naRose bPagoda lmPagoda wMill lmMill oLight lmLight',
  adobe: 'cAdobe mound',
  wood: 'vPile vRam vLadle vStick vOar vWheel vStall vCreel vDeck vRail vNest trunk crate maskpole saWheelFrame saRack glShip dBow dMast asStall fiGreat fiLean fiWatch fiGhost fiElk fiStump fiPile lmTree naPew tBoat cPost cPlank mHut mJetty lSled bFrame bPine wCrow wBarn wCart wFence oWreck oGroyne oKeel oNet oTally yBow yBolt mtPlank mtBeam mtChair mtTable mtBarrel mtGear',
  root: 'mRoot lmRoot',
  glass: 'crystal glWave glCurl glWhale glCrown glFluke glPane lmWave dRidge dShoal dChips mtPane',
  metal: 'greatBell pipe pod saFallBell saCupBell saBellTongue saBellShard tLamp cVane bBell oAnchor oBuoy yBraz',
  bone: 'lRib lVert lSkull lTusk lFan lmSpine dCage dHead dBones naClam oShell jar',
  coral: 'coral',
  salt: 'lSalt dCrust',
  slag: 'basalt asSinger asHorn asCone asHead asFlute asBlister lmOrgan',
  fungus: 'mShroom yPod',
  straw: 'vHives vSheep vSheepH wStack bush fir crown mtTuft',
  reed: 'mReed dWort dKelp',
  cloth: 'banner saRopeCoil wSail',
  ice: 'glSlab',
};
export const OF = {}; for (const k in L) for (const n of L[k].split(' ')) OF[n] = k; OF.mtBrick = 'brick';
for (const k in MATTER) MATTER[k].k = k;
export const matter = (n) => MATTER[OF[n]] || MATTER.stone;
// Houses, towers and mills are hollow. [1 round or 2 square, half across at the foot (x), half across (z, or 0), how much of that is left at the top, middle x, middle z, floor, ceiling, from one floor to the next, what falls out of the middle]
export const ROOMS = {
  tHouse: [2, 1.93, 1.63, 1, 0, 0, 0.1, 7.0, 2.35, 'mtBeam mtPlank mtTable mtPlank mtChair mtBeam mtBarrel mtPlank'], tDome: [1, 1.78, 0, 0.87, 0, 0, 0.1, 8.4, 2.75, 'mtBeam mtPlank mtBarrel mtPlank mtBeam mtChair'],
  cAdobe: [2, 1.98, 1.58, 1, 0, 0, 0.1, 2.85, 2.9, 'mtBeam mtBeam jarLike mtBarrel mtPlank mtTable'], mHut: [2, 1.26, 1.1, 1, 0, 0, 2.45, 4.35, 2.2, 'mtChair mtPlank mtBarrel mtPlank'],
  bPagoda: [2, 1.24, 1.24, 0.52, 0, 0, 0.6, 7.6, 1.86, 'mtBeam mtBeam mtPlank mtPlank mtTable mtBeam mtPlank'], wMill: [1, 2.08, 0, 0.6, 0, 0, 0.1, 8.3, 2.8, 'mtGear mtBeam mtBeam mtBarrel mtPlank mtBarrel mtPlank mtBeam'],
  oLight: [1, 1.52, 0, 0.56, 0, 0, 0.9, 10.9, 2.5, 'mtBeam mtPlank mtBarrel mtPlank mtTable mtChair mtPlank'], fiStump: [1, 1.22, 0, 0.98, 0, 0, 0.05, 2.0, 2.2, 'mtChair mtTable mtBarrel'], fiWatch: [2, 1.1, 1.0, 1, -0.1, -0.15, 5.5, 7.4, 2.2, 'mtChair mtPlank mtPlank'],
};
for (const k in ROOMS) ROOMS[k][9] = ROOMS[k][9].replace('jarLike', 'mtBarrel').split(' ');
