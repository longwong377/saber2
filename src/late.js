// What each land is built from beyond the common stock, so that it can all be cut before you set foot there. Found by building every land and noting what it asked for
export const LATE = {
  saffron: 'bBell bFrame lmBell saBellShard saBellTongue saCupBell saFallBell saRack saRopeCoil saWheelFrame yBase yBolt yBow yBraz yStone zHare zWalkB zWalkL mdWall',
  glass: 'bBell bFrame dBow dChips dKelp dMast dRidge dShoal glCrown glCurl glFluke glPane glShip glSlab glWave glWhale lmWave yBase yBolt yBow yBraz yStone yVent zCrab',
  ashen: 'asBlister asCone asFlute asHead asHorn asSinger asStall lmOrgan yBase yBolt yBow yBraz yStone yVent zCrab mdWall',
  firs: 'bBell bFrame fiElk fiGhost fiGreat fiLean fiPile fiStump fiWatch lmTree yBase yBolt yBow yBraz yStone yVent zHare zWalkB zWalkL mdWall',
  nave: 'bBell bFrame lmSpire naButt naClam naHermit naNave naPew naRose yBase yBolt yBow yPod yStone zCrab mdWall',
  tide: 'bBell bFrame lmClock tBoat tBust tDome tHouse tLamp tSpan yBase yBolt yBow yPod yStone yVent zCrab mdWall',
  canyon: 'bBell bFrame cAdobe cFin cHoodoo cNat cPlank cPost cVane lmArch yBase yBolt yBow yStone yVent zHare zWalkB zWalkL mdWall',
  marsh: 'bBell bFrame lmRoot mHeron mHut mJetty mReed mRoot mShroom yBase yBolt yBow yBraz yPod yStone yVent zHare',
  ribs: 'dBones dCage dCairn dCrust dHead dWort lFan lRib lSalt lSkull lSled lTusk lVert lmSpine yBase yBolt yBow yStone yVent zCrab zWalkB zWalkL mdWall',
  bells: 'bBeast bBell bFrame bLant bMount bPagoda bPine lmPagoda yBase yBolt yBow yBraz yStone yVent zHare mdWall',
  wheat: 'bBell bFrame lmMill wBarn wCart wCrow wFence wMill wSail wStack yBase yBolt yBow yBraz yPod yStone zHare mdWall',
  coast: 'bBell bFrame lmLight oAnchor oBuoy oGroyne oKeel oLight oNet oShell oStack oTally oWreck yBase yBolt yBow yBraz yPod yStone yVent zCrab mdWall',
};
// the Camp is not a land you are sent to, so whoever goes through the list does not find it
Object.defineProperty(LATE, 'camp', { value: 'cPost ffBell ffFace ffMouth ffHand ffArch ffHorn' });
Object.defineProperty(LATE, 'vale', { value: 'ffBell ffFace ffMouth ffHand ffArch ffHorn vHouseA vHouseB vHouseC vHall vWell vWheel vStall vSheep vSheepH vCreel vDeck vRail vNest vHives vPile vBridge vRam wMill wSail wStack wCart wFence wCrow wBarn mReed tBoat vLadle vTongs vShawl vHat vGoatB vStick vOar lFore lHind lTail lWing lWingT lAnt lLeg lShin lDeck' }); // nor the valley under it (vale.js)
// and what the front page shows the very first time, with nobody in the pack yet
export const FRONT = 'banner bstd crFan crHorn crate fang folkEyes hand hatchet headFace headHelm headHound headWrap heroChest heroFArm heroFoot heroHead heroPelvis heroShin heroThigh heroUArm jar mshield needler paul pike rockA rockB rockC satchel trunk wolfChest wolfHead wolfHip wolfLegA wolfLegB wolfTail';
