import test from 'node:test';
import assert from 'node:assert/strict';
import { getVirtualCharacters } from '../data/characters';
import {
  applyDailyAction,
  calculateVideoProjection,
  computeFameLevel,
  computeSetupQuality,
  createNewGameSave,
  decayNeeds,
  generateCommentsForVideo,
  generateLiveChatLine,
  parseSave,
  serializeSave,
  updateMissionProgress,
} from './rules';

test('character database contains 200+ unique profiles across all dialects and personalities', () => {
  const chars = getVirtualCharacters();
  assert.ok(chars.length >= 200);
  const ids = new Set(chars.map((c) => c.id));
  const usernames = new Set(chars.map((c) => c.username));
  assert.equal(ids.size, chars.length);
  assert.equal(usernames.size, chars.length);
  const dialects = new Set(chars.map((c) => c.dialect));
  assert.ok(dialects.has('en'));
  assert.ok(dialects.has('ar'));
  assert.ok(dialects.has('ar-iq'));
  assert.ok(dialects.has('ar-gulf'));
  assert.ok(dialects.has('ar-eg'));
  assert.ok(dialects.has('ar-lev'));
  const personalities = new Set(chars.map((c) => c.commentPersonality));
  assert.equal(personalities.size, 10);
});

test('video projection rewards CapCut editing, quality, and viral boosts', () => {
  const base = calculateVideoProjection({
    quality: 35,
    subscribers: 100,
    reputation: 50,
    editedWithCapCut: false,
    category: 'Gaming',
    viralBoost: false,
  });
  const edited = calculateVideoProjection({
    quality: 75,
    subscribers: 100,
    reputation: 50,
    editedWithCapCut: true,
    category: 'Gaming',
    viralBoost: false,
  });
  const viral = calculateVideoProjection({
    quality: 75,
    subscribers: 100,
    reputation: 50,
    editedWithCapCut: true,
    category: 'Gaming',
    viralBoost: true,
  });
  assert.ok(edited.views > base.views);
  assert.ok(edited.revenue > base.revenue);
  assert.ok(viral.views > edited.views * 2);
});

test('dynamic comments include threaded replies and honor viewer memories', () => {
  const comments = generateCommentsForVideo({
    video: {
      id: 'v_test',
      title: 'Warzone First Win',
      gameTitle: 'Warzone',
      quality: 72,
      category: 'Gaming',
      editedWithCapCut: true,
    },
    subscribers: 250,
    hasGoodMic: true,
    memories: { vc_1: ['Warzone challenge'] },
    day: 2,
    seedOffset: 0,
  });
  assert.ok(comments.length >= 5);
  assert.ok(comments.some((c) => c.replies.length > 0));
  assert.ok(comments.every((c) => c.text.length > 0));
});

test('live chat reacts to stream events and filters banned users', () => {
  const lineWin = generateLiveChatLine({
    eventType: 'win',
    tickIndex: 1,
    modIds: ['vc_24'],
    bannedIds: ['vc_1'],
    wordFilter: true,
    gameTitle: 'Valorant',
  });
  assert.ok(lineWin.text.length > 0);
  assert.notEqual(lineWin.authorId, 'vc_1');

  const giftLine = generateLiveChatLine({
    eventType: 'milestone',
    tickIndex: 9,
    modIds: [],
    bannedIds: [],
    wordFilter: false,
    gameTitle: 'Warzone',
  });
  assert.equal(giftLine.badge, 'gift');
  assert.ok((giftLine.giftAmount ?? 0) > 0);
});

test('needs decay and daily actions keep values within valid bounds', () => {
  const save = createNewGameSave();
  const after = decayNeeds(save.needs, 120, false);
  assert.ok(after.hunger < save.needs.hunger);
  assert.ok(after.thirst < save.needs.thirst);
  const rested = applyDailyAction(after, 'sleep');
  assert.equal(rested.sleep, 100);
  assert.equal(rested.energy, 100);
  const eaten = applyDailyAction({ ...save.needs, hunger: 20 }, 'eat');
  assert.ok(eaten.hunger > 50);
  const showered = applyDailyAction({ ...save.needs, hygiene: 10 }, 'shower');
  assert.equal(showered.hygiene, 100);
});

test('setup quality, fame level, missions, and save serialization work end to end', () => {
  const save = createNewGameSave();
  const qBase = computeSetupQuality(save.equipped);
  save.equipped.pc = 'pc_pro';
  save.equipped.mic = 'mic_xlr';
  save.ownedItemIds = ['pc_pro', 'mic_xlr', 'wall_white', 'floor_oak', 'plant_monstera'];
  const qUp = computeSetupQuality(save.equipped);
  assert.ok(qUp > qBase);
  assert.equal(computeFameLevel(150), 2);
  assert.equal(computeFameLevel(1_200_000), 10);

  const updatedMissions = updateMissionProgress(save.missions, save);
  assert.equal(updatedMissions.find((m) => m.id === 'm_buy_mic')?.progress, 1);
  assert.equal(updatedMissions.find((m) => m.id === 'm_upgrade_pc')?.progress, 2);
  assert.equal(updatedMissions.find((m) => m.id === 'm_upgrade_room')?.progress, 3);

  const raw = serializeSave(save);
  const loaded = parseSave(raw);
  assert.ok(loaded);
  assert.equal(loaded?.cash, save.cash);
  assert.equal(loaded?.equipped.pc, 'pc_pro');
  assert.equal(parseSave('corrupted'), null);
});

import { applyFoodAction, generateDelayedTikTokComment, tickDeliveries } from './rules';

test('strict single-language EN/AR comment and live generators never mix scripts', () => {
  const enComments = generateCommentsForVideo({
    video: { id: 'v_en', title: 'Clutch Win', gameTitle: 'Warzone', quality: 65, category: 'Gaming', editedWithCapCut: true },
    subscribers: 500,
    hasGoodMic: true,
    memories: {},
    day: 1,
    lang: 'en',
  });
  const arComments = generateCommentsForVideo({
    video: { id: 'v_ar', title: 'فوز أسطوري', gameTitle: 'Warzone', quality: 65, category: 'Gaming', editedWithCapCut: true },
    subscribers: 500,
    hasGoodMic: true,
    memories: {},
    day: 1,
    lang: 'ar',
  });
  const arabicRegex = /[\u0600-\u06FF]/;
  assert.ok(enComments.every((c) => !arabicRegex.test(c.text)));
  assert.ok(arComments.every((c) => arabicRegex.test(c.text)));

  const liveEn = generateLiveChatLine({ eventType: 'general', tickIndex: 2, modIds: [], bannedIds: [], wordFilter: false, gameTitle: 'Warzone', lang: 'en' });
  const liveAr = generateLiveChatLine({ eventType: 'general', tickIndex: 2, modIds: [], bannedIds: [], wordFilter: false, gameTitle: 'Warzone', lang: 'ar' });
  assert.ok(!arabicRegex.test(liveEn.text));
  assert.ok(arabicRegex.test(liveAr.text));

  const ttAr = generateDelayedTikTokComment('تجربة', 3, 'ar');
  assert.ok(arabicRegex.test(ttAr.text));
  assert.ok(!/[٠-٩]/.test(ttAr.text));
});

test('food actions update mood/hunger/thirst and 10s delivery countdown transitions to arrived', () => {
  const save = createNewGameSave();
  const tired = { ...save.needs, hunger: 30, thirst: 30, energy: 40, mood: 45 };
  const afterCoffee = applyFoodAction(tired, 'coffee');
  assert.ok(afterCoffee.energy > tired.energy);
  assert.ok(afterCoffee.mood > tired.mood);

  const afterMeal = applyFoodAction(tired, 'meal');
  assert.ok(afterMeal.hunger > tired.hunger + 30);

  const pending = [{ id: 'del_1', itemId: 'mic_usb', itemName: 'USB Mic', remainingSec: 10, totalSec: 10, status: 'delivering' as const }];
  const mid = tickDeliveries(pending, 4);
  assert.equal(mid[0].status, 'delivering');
  assert.equal(mid[0].remainingSec, 6);
  const done = tickDeliveries(mid, 7);
  assert.equal(done[0].status, 'arrived');
  assert.equal(done[0].remainingSec, 0);
});

import { generateOfflineCompanionReply } from './rules';
import { CATALOG_ITEMS } from '../data/catalog';

test('offline AI companion generates strict EN/AR replies with emotion and memory hints', () => {
  const en = generateOfflineCompanionReply('Luna', 'gamer', 'My subscribers are growing fast!', 'en', [], 0);
  const ar = generateOfflineCompanionReply('لونا', 'sweet', 'المشتركين زادوا اليوم!', 'ar', [], 0);
  const arabicRegex = /[\u0600-\u06FF]/;
  assert.ok(!arabicRegex.test(en.reply));
  assert.ok(arabicRegex.test(ar.reply));
  assert.ok(en.memoryHint.length > 0);
  assert.ok(ar.memoryHint.length > 0);
  assert.equal(en.emotion, 'excited');
  assert.equal(ar.emotion, 'excited');

  const enPc = generateOfflineCompanionReply('Luna', 'witty', 'Should I upgrade my desk setup?', 'en', ['talked about streams'], 1);
  assert.ok(enPc.reply.toLowerCase().includes('setup'));
});

test('expanded catalog contains PC cases, mice, mousepads, controllers, sofas, cabinets, and posters', () => {
  const slots = new Set(CATALOG_ITEMS.map((i) => i.slot));
  ['pc', 'monitor', 'keyboard', 'mouse', 'mousepad', 'controller', 'wall', 'sofa', 'cabinet', 'poster'].forEach((s) => {
    assert.ok(slots.has(s as never), `Missing catalog slot: ${s}`);
  });
  const save = createNewGameSave();
  assert.ok(save.companion);
  assert.ok(save.liveChatWindow);
  const roundTrip = parseSave(serializeSave(save));
  assert.ok(roundTrip?.companion);
  assert.ok(roundTrip?.liveChatWindow);
  assert.equal(roundTrip?.settings.frustumCulling, true);
});

import {
  advanceTournamentStage,
  computeBallShotTrajectory,
  evaluateGoalkeeperDive,
  generateProactiveFriendMessage,
  parseExternalMediaUrl,
} from './rules';
import { IRAQI_YOUTUBE_CATEGORIES, MAHDI_GAMES } from '../data/catalog';

test('Mega Realism helpers: URL parser, football physics, goalkeeper dives, tournaments, and proactive messages', () => {
  const yt = parseExternalMediaUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  assert.equal(yt.embedId, 'dQw4w9WgXcQ');

  const hls = parseExternalMediaUrl('https://example.com/live/stream.m3u8');
  assert.equal(hls.kind, 'hls');
  assert.equal(parseExternalMediaUrl('https://example.com/clip.mp4').kind, 'mp4');
  assert.equal(parseExternalMediaUrl('https://example.com/clip.webm').kind, 'webm');

  const shot = computeBallShotTrajectory({ power: 0.9, aimX: 0.6, spin: 0.4, shootingSkill: 80 });
  assert.ok(shot.vx > 0 && shot.vy < 0 && shot.curve > 0);

  const saveOk = evaluateGoalkeeperDive({ keeperX: 0.5, ballX: 0.62, diveReach: 0.35, reflexSkill: 75, positioningSkill: 70 });
  assert.equal(saveOk.saved, true);
  assert.equal(saveOk.catchClean, true);

  const miss = evaluateGoalkeeperDive({ keeperX: -0.8, ballX: 0.8, diveReach: 0.35, reflexSkill: 70, positioningSkill: 70 });
  assert.equal(miss.saved, false);

  assert.equal(advanceTournamentStage('Group Stage', true), 'Quarterfinal');
  assert.equal(advanceTournamentStage('Final', true), 'Champion');
  assert.equal(advanceTournamentStage('Semifinal', false), 'Group Stage');

  const proEn = generateProactiveFriendMessage({ friendName: 'Ali', lang: 'en', subscribers: 120, videosCount: 4, installedGamesCount: 2, seed: 0 });
  const proAr = generateProactiveFriendMessage({ friendName: 'علي', lang: 'ar', subscribers: 120, videosCount: 4, installedGamesCount: 2, seed: 0 });
  assert.ok(!/[\u0600-\u06FF]/.test(proEn));
  assert.ok(/[\u0600-\u06FF]/.test(proAr));
  assert.ok(IRAQI_YOUTUBE_CATEGORIES.length >= 9);
  assert.ok(MAHDI_GAMES.some((g) => g.launchApp === 'openworld'));
  assert.ok(MAHDI_GAMES.some((g) => g.launchApp === 'football'));
});

import {
  CHARACTER_PRESETS,
  NATURAL_SKIN_TONES,
  applyCharacterPreset,
  computePortraitSkinFilter,
} from '../data/characterPresets';

test('character selection presets: 6 male + 12 female references, skin tones, beards, and save round-trip', () => {
  const males = CHARACTER_PRESETS.filter((p) => p.gender === 'male');
  const females = CHARACTER_PRESETS.filter((p) => p.gender === 'female');
  assert.ok(males.length >= 6);
  assert.ok(females.length >= 12);
  assert.ok(CHARACTER_PRESETS.length >= 20);
  assert.ok(NATURAL_SKIN_TONES.length >= 10);
  CHARACTER_PRESETS.forEach((p) => {
    assert.ok(p.portraitSrc.startsWith('/assets/characters/'));
    assert.ok(p.portraitSrc.endsWith('.png'));
  });

  const base = createNewGameSave();
  const maleCustom = applyCharacterPreset(base.character, males[0]);
  const customized = {
    ...maleCustom,
    skinColor: NATURAL_SKIN_TONES[8],
    beardStyle: 'full_beard' as const,
    beardColor: '#2c1c14',
    faceWidth: 1.08,
    jawHeight: 1.04,
    eyeSize: 1.1,
    noseSize: 0.96,
    lipSize: 1.05,
    browThickness: 1.15,
    blush: 0.3,
  };
  assert.ok(computePortraitSkinFilter(customized.skinColor, males[0].baseSkinColor).includes('brightness('));

  const saved = { ...base, character: customized };
  const loaded = parseSave(serializeSave(saved));
  assert.ok(loaded);
  assert.equal(loaded?.character.portraitId, 'm1');
  assert.equal(loaded?.character.beardStyle, 'full_beard');
  assert.equal(loaded?.character.skinColor, NATURAL_SKIN_TONES[8]);
  assert.equal(loaded?.character.faceWidth, 1.08);
});

import { deleteSavedCharacter, generateMessageReply, upsertSavedCharacter } from './rules';

test('3D character creator: full outfit/anatomy save round-trip, multi-character roster, and NPC gender/name recognition', () => {
  const base = createNewGameSave();
  const maleChar = {
    ...base.character,
    id: 'slot_male_1',
    name: 'Zaid',
    gender: 'male' as const,
    skinTexture: 'natural' as const,
    eyebrowColor: '#2c1d14',
    topStyle: 'jacket' as const,
    clothing: 'jacket' as const,
    clothingColor: '#111827',
    bottomStyle: 'jeans' as const,
    bottomColor: '#1e3a8a',
    shoeStyle: 'boots' as const,
    shoeColor: '#78350f',
    bodyBuild: 1.08,
    heightScale: 1.03,
    beardStyle: 'short_beard' as const,
  };
  const femaleChar = {
    ...base.character,
    id: 'slot_female_1',
    name: 'Maya',
    gender: 'female' as const,
    hairStyle: 'long' as const,
    topStyle: 'coat' as const,
    clothing: 'jacket' as const,
    bottomStyle: 'skirt' as const,
    shoeStyle: 'high_tops' as const,
    beardStyle: 'full_beard' as const, // should normalize to 'none' for female
  };

  let roster = upsertSavedCharacter([], maleChar);
  roster = upsertSavedCharacter(roster, femaleChar);
  assert.equal(roster.length, 2);
  assert.equal(roster[1].beardStyle, 'none');

  // Update existing slot in place
  roster = upsertSavedCharacter(roster, { ...maleChar, name: 'Zaid Pro' });
  assert.equal(roster.length, 2);
  assert.equal(roster[0].name, 'Zaid Pro');

  const saveWithRoster = {
    ...base,
    character: roster[0],
    savedCharacters: roster,
    activeCharacterId: roster[0].id,
  };
  const reloaded = parseSave(serializeSave(saveWithRoster));
  assert.ok(reloaded);
  assert.equal(reloaded?.character.topStyle, 'jacket');
  assert.equal(reloaded?.character.bottomStyle, 'jeans');
  assert.equal(reloaded?.character.shoeStyle, 'boots');
  assert.equal(reloaded?.character.eyebrowColor, '#2c1d14');
  assert.equal(reloaded?.character.bodyBuild, 1.08);
  assert.equal(reloaded?.character.heightScale, 1.03);
  assert.equal(reloaded?.savedCharacters?.length, 2);

  // Deleting down to 1 keeps the last character safe
  const afterDel = deleteSavedCharacter(reloaded!.savedCharacters!, 'slot_male_1');
  assert.equal(afterDel.length, 1);
  assert.equal(afterDel[0].id, 'slot_female_1');
  const afterDelLast = deleteSavedCharacter(afterDel, 'slot_female_1');
  assert.equal(afterDelLast.length, 1);

  // NPC gender & name recognition in EN and AR
  const compEnFem = generateOfflineCompanionReply('Luna', 'sweet', 'Going live soon!', 'en', [], 0, 'female', 'Maya');
  assert.ok(compEnFem.reply.includes('Maya'));
  const compArFem = generateOfflineCompanionReply('لونا', 'sweet', 'رايح أفتح بث', 'ar', [], 0, 'female', '');
  assert.ok(compArFem.reply.includes('يا بطلة') && compArFem.reply.includes('افتحي'));
  const compArMale = generateOfflineCompanionReply('لونا', 'sweet', 'رايح أفتح بث', 'ar', [], 0, 'male', '');
  assert.ok(compArMale.reply.includes('يا بطل') && compArMale.reply.includes('افتح البث'));

  const msgArFem = generateMessageReply('famous_yt', 'أخبارك', 'ar', 'female', '');
  assert.ok(msgArFem.includes('استمري') && msgArFem.includes('يا بطلة'));
  const msgEnNamed = generateMessageReply('sponsor', 'video deal', 'en', 'male', 'Zaid');
  assert.ok(msgEnNamed.includes('Zaid'));
});

import { clampPlacement, getSellRefund } from './rules';

test('Ultimate 3D Simulator update: catalog minimums, unique IDs, room suites, sell refund, and placement clamping', () => {
  const countBySlot = (slot: string) => CATALOG_ITEMS.filter((i) => i.slot === slot).length;
  assert.ok(countBySlot('pc') >= 15, `Expected >=15 PCs, got ${countBySlot('pc')}`);
  assert.ok(countBySlot('keyboard') >= 15, `Expected >=15 keyboards, got ${countBySlot('keyboard')}`);
  assert.ok(countBySlot('mouse') >= 15, `Expected >=15 mice, got ${countBySlot('mouse')}`);
  assert.ok(countBySlot('monitor') >= 15, `Expected >=15 monitors, got ${countBySlot('monitor')}`);
  assert.ok(countBySlot('desk') >= 12, `Expected >=12 desks, got ${countBySlot('desk')}`);
  assert.ok(countBySlot('mic') >= 12, `Expected >=12 mics, got ${countBySlot('mic')}`);
  assert.ok(countBySlot('headset') >= 15, `Expected >=15 headsets, got ${countBySlot('headset')}`);
  assert.ok(countBySlot('controller') >= 12, `Expected >=12 controllers, got ${countBySlot('controller')}`);
  assert.ok(countBySlot('kitchen') >= 2, 'Expected kitchen suites');
  assert.ok(countBySlot('bathroom') >= 2, 'Expected bathroom suites');
  assert.ok(countBySlot('water_cooler') >= 3, 'Expected water cooler variants');

  const ids = new Set(CATALOG_ITEMS.map((i) => i.id));
  assert.equal(ids.size, CATALOG_ITEMS.length, 'Catalog item IDs must be unique');

  const tiers = new Set(CATALOG_ITEMS.map((i) => i.priceTier));
  assert.ok(tiers.has('cheap') && tiers.has('budget') && tiers.has('luxury'));

  assert.equal(getSellRefund({ price: 1000 }), 600);
  const clamped = clampPlacement(25, -40);
  assert.ok(clamped.x < 5.5 && clamped.z > -4.0);

  const save = createNewGameSave();
  save.placedItems = [{ id: 'p1', itemId: 'pc_custom_water_blue', x: 0.5, y: 0, z: 1.2, rotY: 1.57 }];
  save.cameraMode = 'tpp';
  save.waterBottleLevel = 0.64;
  const loaded = parseSave(serializeSave(save));
  assert.equal(loaded?.cameraMode, 'tpp');
  assert.equal(loaded?.waterBottleLevel, 0.64);
  assert.equal(loaded?.placedItems?.length, 1);
  assert.equal(loaded?.placedItems?.[0].itemId, 'pc_custom_water_blue');
});

import {
  clampFpsToHardware,
  clampResolutionToHardware,
  clampSettingsToHardware,
  detectHardwareCapabilities,
} from './hardware';
import {
  computeCarrySpeedMultiplier,
  createFurnitureBody,
  stepFurnitureBody,
  validateFurniturePlacement,
} from './furniturePhysics';
import {
  DEFAULT_KEY_BINDINGS,
  createInstagramPost,
  generateSmartRafeekResponse,
} from './rules';

test('LIFE GAMER update: hardware gating, furniture physics, keybindings, Instagram, Rafeek AI, and 7 survival needs', () => {
  const lowCaps = detectHardwareCapabilities({ cpuCores: 2, memoryGb: 2, screenWidth: 1280, isSoftwareRenderer: true });
  assert.equal(lowCaps.tier, 'low');
  assert.equal(lowCaps.maxFps, 30);
  assert.equal(clampFpsToHardware(144, lowCaps), 30);
  assert.equal(clampResolutionToHardware('4K', lowCaps), '1080p');

  const ultraCaps = detectHardwareCapabilities({ cpuCores: 16, memoryGb: 32, screenWidth: 3840, estimatedHz: 144, isSoftwareRenderer: false });
  assert.equal(ultraCaps.tier, 'ultra');
  assert.equal(ultraCaps.maxFps, 144);
  assert.equal(ultraCaps.maxResolution, '4K');
  assert.equal(clampFpsToHardware(144, ultraCaps), 144);

  const midCaps = detectHardwareCapabilities({ cpuCores: 4, memoryGb: 6, screenWidth: 1920, estimatedHz: 60, isSoftwareRenderer: false });
  assert.equal(midCaps.tier, 'mid');
  assert.equal(midCaps.maxFps, 60);

  const clamped = clampSettingsToHardware({ ...createNewGameSave().settings, targetFps: 144, shadowQuality: 'high' }, lowCaps);
  assert.equal(clamped.targetFps, 30);
  assert.equal(clamped.shadowQuality, 'low');

  // Furniture carry speed & rigid-body physics
  assert.ok(computeCarrySpeedMultiplier(5) > computeCarrySpeedMultiplier(50));
  let body = createFurnitureBody({ id: 'fb_1', itemId: 'pc_pro', x: 0, y: 1.5, z: 0, rotY: 0 }, { vx: 2.5, vy: 0, vz: -1.5 });
  for (let i = 0; i < 120 && !body.settled; i++) {
    body = stepFurnitureBody(body, 1 / 60);
  }
  assert.equal(body.settled, true);
  assert.equal(body.y, 0);
  const blockedWall = validateFurniturePlacement(15, 0, 0.5, 0.5);
  assert.equal(blockedWall.valid, false);
  assert.equal(blockedWall.reason, 'wall');
  const openSpot = validateFurniturePlacement(0, 1.5, 0.4, 0.4);
  assert.equal(openSpot.valid, true);

  // Keybindings + Instagram + Rafeek AI + survival needs
  const save = createNewGameSave();
  assert.equal(save.settings.keyBindings?.jump, DEFAULT_KEY_BINDINGS.jump);
  assert.equal(save.settings.keyBindings?.furnitureMode, 'KeyR');
  save.settings.keyBindings = { ...DEFAULT_KEY_BINDINGS, jump: 'KeyJ' };
  const igRes = createInstagramPost({
    author: 'Life Gamer',
    handle: 'lifegamer',
    avatarColor: '#ec4899',
    caption: 'Studio check!',
    kind: 'reel',
    themeColor: '#312e81',
    accentColor: '#38bdf8',
    setupQuality: 65,
    followers: 200,
    lang: 'en',
  });
  assert.ok(igRes.post.likes > 0 && igRes.newFollowers > 0 && igRes.sponsorCash > 0);
  save.instagramPosts = [igRes.post, ...(save.instagramPosts ?? [])];
  const reloaded = parseSave(serializeSave(save));
  assert.equal(reloaded?.settings.keyBindings?.jump, 'KeyJ');
  assert.equal(reloaded?.instagramPosts?.[0].caption, 'Studio check!');

  const aiScript = generateSmartRafeekResponse({ prompt: 'FPS Guide', tool: 'script', lang: 'en', cash: 700, setupQuality: 60, subscribers: 300 });
  assert.ok(aiScript.includes('FPS Guide'));
  const aiArPc = generateSmartRafeekResponse({ prompt: 'budget', tool: 'pc', lang: 'ar', cash: 700, setupQuality: 60, subscribers: 300 });
  assert.ok(/[\u0600-\u06FF]/.test(aiArPc));

  const dirty = { ...save.needs, hygiene: 30, hunger: 25, energy: 40, mood: 50 };
  assert.ok(applyDailyAction(dirty, 'wash_hands').hygiene > dirty.hygiene);
  assert.ok(applyDailyAction(dirty, 'prepare_food').hunger > dirty.hunger + 40);
  assert.ok(applyDailyAction(dirty, 'sit_bed').energy > dirty.energy);

  // Catalog pcSpecs & new slots
  const pcs = CATALOG_ITEMS.filter((i) => i.slot === 'pc');
  assert.ok(pcs.every((p) => Boolean(p.pcSpecs?.cpu && p.pcSpecs?.gpu && p.pcSpecs?.ram)));
  ['green_screen', 'bathtub', 'oven', 'sink', 'mirror', 'ceiling_light', 'floor_lamp', 'window', 'wardrobe', 'storage_unit'].forEach((slot) => {
    assert.ok(CATALOG_ITEMS.some((i) => i.slot === slot), `Expected slot ${slot}`);
  });
});

import {
  APPROVED_YOUTUBE_VIDEOS,
  DEFAULT_SETTINGS,
  DEFAULT_UI_THEME,
  UI_THEME_PRESETS,
  acceptFriendRequestState,
  clampEditableTransform,
  createInitialFriendsState,
  deduplicateYouTubeVideos,
  extractYouTubeId,
  formatVideoDuration,
  generateContextualSocialReply,
  getApprovedYouTubeVideos,
  isApprovedYouTubeId,
  isImmutableStructureId,
  pushFurnitureUndo,
  stepFurnitureRedo,
  stepFurnitureUndo,
} from './rules';

test('14-video YouTube catalog, deduplication, duration & closeBehavior, Obsidian & Crimson theme, 3D furniture undo/redo, and Friends/Social replies', () => {
  // 1. Official 14-Video YouTube Catalog (10 user + 4 featured, deduplicated)
  const expectedIds = [
    'e5Sm9i4VnT0',
    'd-RtBbS3MQ0',
    'BOvF9w5W47U',
    'WEAbp4m7Q3o',
    'OncrTaLfqpg',
    'ub6jcubUJYE',
    '0uAa1zGJ7T4',
    'ojF_0_exBAI',
    'ltnBAwefvXI',
    'oePg-W2XILg',
    '5K7MA_VSqa0',
    'du35irXFKFo',
    'SzvZgcTqGq8',
    'CM-Gx4VRALU',
  ];
  const approved = getApprovedYouTubeVideos();
  assert.equal(APPROVED_YOUTUBE_VIDEOS.length, 14);
  assert.equal(approved.length, 14);
  assert.deepEqual(
    approved.map((v) => v.videoId),
    expectedIds,
  );
  for (const id of expectedIds) {
    assert.equal(isApprovedYouTubeId(id), true);
  }
  assert.equal(isApprovedYouTubeId('dQw4w9WgXcQ'), false);
  assert.equal(isApprovedYouTubeId(''), false);

  // Deduplication + URL parsing + duration formatting
  const deduped = deduplicateYouTubeVideos([
    { videoId: 'e5Sm9i4VnT0', shareUrl: 'https://youtu.be/e5Sm9i4VnT0' },
    { shareUrl: 'https://youtu.be/e5Sm9i4VnT0?si=duplicate' },
    { watchUrl: 'https://www.youtube.com/watch?v=d-RtBbS3MQ0' },
    { videoId: 'd-RtBbS3MQ0' },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(extractYouTubeId('https://youtu.be/BOvF9w5W47U?t=12'), 'BOvF9w5W47U');
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=WEAbp4m7Q3o&ab_channel=Test'), 'WEAbp4m7Q3o');
  assert.equal(extractYouTubeId('https://www.youtube.com/shorts/OncrTaLfqpg'), 'OncrTaLfqpg');
  assert.equal(extractYouTubeId('ub6jcubUJYE'), 'ub6jcubUJYE');
  assert.equal(extractYouTubeId(''), null);
  assert.equal(formatVideoDuration(0), undefined);
  assert.equal(formatVideoDuration(65), '1:05');
  assert.equal(formatVideoDuration(3723), '1:02:03');

  // Close behavior defaults and persistence
  assert.equal(DEFAULT_SETTINGS.closeBehavior, 'minimize_to_tray');

  // 2. Obsidian & Crimson Default Glassmorphism Theme + Presets
  assert.equal(DEFAULT_UI_THEME.presetId, 'obsidian_crimson');
  assert.equal(DEFAULT_UI_THEME.boxColor, '#08080c');
  assert.equal(DEFAULT_UI_THEME.accentColor, '#dc2626');
  assert.equal(DEFAULT_UI_THEME.textColor, '#ffffff');
  assert.ok(Object.keys(UI_THEME_PRESETS).length >= 4);

  // 3. Structural Immutability & 3D Transform Clamping + Undo/Redo Stack
  assert.equal(isImmutableStructureId('wall_north'), true);
  assert.equal(isImmutableStructureId('floor'), true);
  assert.equal(isImmutableStructureId('ceiling'), true);
  assert.equal(isImmutableStructureId('window_frame'), true);
  assert.equal(isImmutableStructureId('desk_unit'), false);
  assert.equal(isImmutableStructureId('chair_unit'), false);
  assert.equal(isImmutableStructureId('pc_case'), false);
  assert.equal(isImmutableStructureId('sofa_1'), false);

  const clampedTransform = clampEditableTransform({
    id: 'desk_unit',
    x: 99,
    y: -5,
    z: -99,
    rotX: 0,
    rotY: 1.5,
    rotZ: 0,
    scaleX: 5,
    scaleY: 0.1,
    scaleZ: 1,
  });
  assert.ok(clampedTransform.x < 6 && clampedTransform.z > -6);
  assert.equal(clampedTransform.y, 0);
  assert.equal(clampedTransform.scaleX, 2.2);
  assert.equal(clampedTransform.scaleY, 0.45);

  const snapA = { desk_unit: { ...clampedTransform, x: 0, z: 0 } };
  const snapB = { desk_unit: { ...clampedTransform, x: 1.2, z: 0.8 } };
  let hist = pushFurnitureUndo({ undoStack: [], redoStack: [] }, snapA);
  const undone = stepFurnitureUndo(hist, snapB);
  assert.ok(undone.transforms);
  assert.equal(undone.transforms?.desk_unit.x, 0);
  const redone = stepFurnitureRedo(undone.stack, undone.transforms!);
  assert.ok(redone.transforms);
  assert.equal(redone.transforms?.desk_unit.x, 1.2);

  // 4. Unified Friends, Requests & Contextual Social Replies + Save Round-trip
  const initFriends = createInitialFriendsState('en');
  assert.ok(initFriends.friendsList.length >= 4);
  assert.ok(initFriends.friendRequests.some((r) => r.status === 'pending'));
  assert.equal(initFriends.starterGroupThread.isGroup, true);

  const pendingReq = initFriends.friendRequests[0];
  const accepted = acceptFriendRequestState(
    initFriends.friendsList,
    initFriends.friendRequests,
    [initFriends.starterGroupThread],
    pendingReq.id,
    'en',
  );
  assert.equal(accepted.friendRequests.find((r) => r.id === pendingReq.id)?.status, 'accepted');
  assert.equal(accepted.friendsList.find((f) => f.id === pendingReq.fromId)?.isAdded, true);
  assert.ok(accepted.threads.some((th) => !th.isGroup && th.participantIds.includes(pendingReq.fromId)));

  const replyEn = generateContextualSocialReply({
    senderName: 'AliPlays',
    userMessage: 'Should I upgrade GPU or mic for higher FPS and audio?',
    platform: 'friends',
    lang: 'en',
    playerName: 'GamerX',
    subscribers: 250,
  });
  assert.ok(replyEn.includes('AliPlays') && replyEn.includes('250'));

  const replyAr = generateContextualSocialReply({
    senderName: 'علي جيمز',
    userMessage: 'نلعب بث مباشر اليوم؟',
    platform: 'group',
    lang: 'ar',
    playerName: 'سيف',
    subscribers: 100,
  });
  assert.ok(/[\u0600-\u06FF]/.test(replyAr));

  const save = createNewGameSave();
  save.apartmentTransforms = snapB;
  save.settings.closeBehavior = 'exit_app';
  const roundTrip = parseSave(serializeSave(save));
  assert.equal(roundTrip?.apartmentTransforms?.desk_unit.x, 1.2);
  assert.equal(roundTrip?.settings.uiTheme?.presetId, 'obsidian_crimson');
  assert.equal(roundTrip?.settings.closeBehavior, 'exit_app');
});

import {
  SUPERMARKET_ITEMS,
  advanceCompetitorsDaily,
  applyDailyBankInterest,
  applyGroceryPurchase,
  computePcTelemetry,
  generateNpcStreetDialogue,
  generateTrendingTopics,
  getChannelRank,
  getTrendingMultiplierForCategory,
  isSponsorReadyToClaim,
  maybeIssueRecurringBills,
  payUtilityBill,
  transferCashBank,
} from './rules';

test('Master Directive: banking, bills, trending boosts, rivals, sponsors, PC telemetry, groceries, NPC dialogue & playerPos save', () => {
  const save = createNewGameSave();
  assert.ok(save.bank && save.bank.balance === 250);
  assert.ok(save.utilityBills && save.utilityBills.length === 3);
  assert.ok(save.trendingTopics && save.trendingTopics.length === 2);
  assert.ok(save.competitors && save.competitors.length === 6);
  assert.ok(save.sponsorContracts && save.sponsorContracts.length >= 4);

  // Banking deposit, withdraw, invalid overdraft, and daily interest
  const dep = transferCashBank(save.cash, save.bank!, 'deposit', 100, 1, 600);
  assert.equal(dep.ok, true);
  assert.equal(dep.cash, save.cash - 100);
  assert.equal(dep.bank.balance, 350);
  const failWithdraw = transferCashBank(dep.cash, dep.bank, 'withdraw', 9999, 1, 605);
  assert.equal(failWithdraw.ok, false);
  const okWithdraw = transferCashBank(dep.cash, dep.bank, 'withdraw', 50, 1, 610);
  assert.equal(okWithdraw.ok, true);
  assert.equal(okWithdraw.bank.balance, 300);
  const withInterest = applyDailyBankInterest(okWithdraw.bank, 2);
  assert.ok(withInterest.balance > okWithdraw.bank.balance);

  // Utility bill payment & recurring issuance
  const firstBill = save.utilityBills![0];
  const paid = payUtilityBill(save.cash, withInterest, save.utilityBills!, firstBill.id, 'bank', 2, 620);
  assert.equal(paid.ok, true);
  assert.equal(paid.bills.find((b) => b.id === firstBill.id)?.paid, true);
  assert.ok(paid.bank.creditScore > withInterest.creditScore);
  const recurring = maybeIssueRecurringBills(paid.bills, 4, 1, 3);
  assert.equal(recurring.lastBilledDay, 4);
  assert.ok(recurring.bills.some((b) => b.id === 'bill_rent_4'));

  // Trending multiplier boosts video views meaningfully
  const topics = generateTrendingTopics(1);
  const trendCat = topics[0].category;
  const trendMult = getTrendingMultiplierForCategory(topics, trendCat);
  assert.ok(trendMult > 1.4);
  const baseProj = calculateVideoProjection({
    quality: 60, subscribers: 100, reputation: 50, editedWithCapCut: false, category: trendCat, viralBoost: false, trendingMultiplier: 1,
  });
  const trendProj = calculateVideoProjection({
    quality: 60, subscribers: 100, reputation: 50, editedWithCapCut: false, category: trendCat, viralBoost: false, trendingMultiplier: trendMult,
  });
  assert.ok(trendProj.views > baseProj.views);

  // Competitors advance & rank reacts to subscriber count
  const initialRank = getChannelRank(12, save.competitors!);
  assert.equal(initialRank, 7);
  assert.equal(getChannelRank(500000, save.competitors!), 1);
  const grown = advanceCompetitorsDaily(save.competitors!);
  assert.ok(grown[0].subscribers > save.competitors![0].subscribers);

  // Sponsorship readiness logic
  const contract = { ...save.sponsorContracts![0], status: 'active' as const, startVideos: 0, startStreams: 0 };
  assert.equal(isSponsorReadyToClaim(contract, 0, 0), false);
  assert.equal(isSponsorReadyToClaim(contract, 1, 0), true);

  // PC telemetry compatibility & bottleneck detection
  const tel = computePcTelemetry(save.equipped);
  assert.ok(tel.wattDraw > 0 && tel.psuCapacity >= tel.wattDraw);
  assert.ok(tel.stabilityPct >= 62 && tel.stabilityPct <= 100);
  assert.ok(tel.renderSpeedMult >= 1);

  // Supermarket grocery item effects stay bounded
  const hungry = { ...save.needs, hunger: 20, thirst: 15, mood: 40 };
  const afterGro = applyGroceryPurchase(hungry, SUPERMARKET_ITEMS[1]);
  assert.ok(afterGro.hunger > hungry.hunger + 40);

  // NPC street dialogue in EN & AR
  const npcEn = generateNpcStreetDialogue({ name: 'Sam', role: 'creator', hour: 21, weather: 'rain', subscribers: 120, fameLevel: 2, lang: 'en' });
  assert.ok(npcEn.line.includes('Sam') && npcEn.bonusSubs > 0);
  const npcAr = generateNpcStreetDialogue({ name: 'سامي', role: 'neighbor', hour: 12, weather: 'clear', subscribers: 120, fameLevel: 2, lang: 'ar' });
  assert.ok(/[\u0600-\u06FF]/.test(npcAr.line));

  // Save/load preserves playerPos & bank balance
  save.bank = paid.bank;
  save.playerPos = { x: 1.5, y: 1.65, z: -0.8, yaw: 0.5, pitch: -0.1, zone: 'apartment' };
  const restored = parseSave(serializeSave(save));
  assert.equal(restored?.bank?.balance, paid.bank.balance);
  assert.equal(restored?.playerPos?.x, 1.5);
  assert.equal(restored?.playerPos?.zone, 'apartment');
});


