import * as THREE from 'three';
import { AiCompanionState, CompanionEmotion } from '../types/game';

export interface StylizedCharRefs {
  group: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  mouth: THREE.Mesh;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  hairMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  outfitMat: THREE.MeshStandardMaterial;
  hairGroup: THREE.Group;
  roleBadge?: THREE.Mesh;
}

export interface StylizedCharOptions {
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  pantsColor?: string;
  hairStyle: 'long' | 'bob' | 'ponytail' | 'wavy' | 'short' | 'curly';
  role?: 'neighbor' | 'creator' | 'friend' | 'pedestrian' | 'companion';
}

export function createStylizedCharacter(opts: StylizedCharOptions): StylizedCharRefs {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinColor, roughness: 0.58, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.72, metalness: 0.06 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: opts.outfitColor, roughness: 0.76, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor || '#1e293b', roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0b0f19', roughness: 0.25 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.45 });

  // Grounded legs (pivoted at hip y = 0.76)
  const makeLeg = (x: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.76, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.52, 6, 10), pantsMat);
    thigh.position.y = -0.34;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.26), shoeMat);
    shoe.position.set(0, -0.7, 0.05);
    leg.add(thigh, shoe);
    return leg;
  };
  const legL = makeLeg(-0.12);
  const legR = makeLeg(0.12);
  group.add(legL, legR);

  // Torso (layered hoodie/jacket silhouette)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.38, 8, 12), outfitMat);
  torso.scale.set(1.05, 1, 0.78);
  torso.position.y = 1.07;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12), outfitMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.38, 0.01);
  group.add(torso, collar);

  // Articulated arms (pivoted at shoulders y = 1.34)
  const makeArm = (x: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.34, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.4, 6, 10), outfitMat);
    sleeve.position.y = -0.24;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.position.y = -0.51;
    arm.add(sleeve, hand);
    return arm;
  };
  const armL = makeArm(-0.29);
  const armR = makeArm(0.29);
  group.add(armL, armR);

  // Detailed cartoon head (eyes, brows, nose, animated mouth, customizable hair)
  const head = new THREE.Group();
  head.position.set(0, 1.63, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 10), skinMat);
  neck.position.y = -0.2;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat);
  cranium.scale.set(0.95, 1.04, 0.96);

  // Expressive eyes
  const eyeGeo = new THREE.SphereGeometry(0.04, 10, 10);
  const pupilGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, whiteMat);
  eyeL.position.set(-0.076, 0.025, 0.18);
  const eyeR = new THREE.Mesh(eyeGeo, whiteMat);
  eyeR.position.set(0.076, 0.025, 0.18);
  const pupilL = new THREE.Mesh(pupilGeo, pupilMat);
  pupilL.position.set(0, 0, 0.026);
  const pupilR = new THREE.Mesh(pupilGeo, pupilMat);
  pupilR.position.set(0, 0, 0.026);
  eyeL.add(pupilL);
  eyeR.add(pupilR);

  // Eyebrows
  const browGeo = new THREE.BoxGeometry(0.072, 0.018, 0.02);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.076, 0.095, 0.19);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.position.set(0.076, 0.095, 0.19);

  // Cute nose & animated mouth
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
  nose.position.set(0, -0.02, 0.215);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.024, 0.02), mouthMat);
  mouth.position.set(0, -0.095, 0.19);

  // Hair group
  const hairGroup = new THREE.Group();
  buildHairMesh(hairGroup, opts.hairStyle, hairMat);

  head.add(neck, cranium, eyeL, eyeR, browL, browR, nose, mouth, hairGroup);
  group.add(head);

  // Creator camera prop if content creator NPC
  if (opts.role === 'creator') {
    const camProp = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, 0.12),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.5, roughness: 0.3 }),
    );
    camProp.position.set(0, -0.45, 0.16);
    armR.add(camProp);
  }

  return {
    group,
    head,
    armL,
    armR,
    legL,
    legR,
    mouth,
    eyeL,
    eyeR,
    browL,
    browR,
    hairMat,
    skinMat,
    outfitMat,
    hairGroup,
  };
}

function buildHairMesh(hairGroup: THREE.Group, style: StylizedCharOptions['hairStyle'], mat: THREE.Material) {
  while (hairGroup.children.length > 0) hairGroup.remove(hairGroup.children[0]);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), mat);
  cap.position.set(0, 0.02, -0.01);
  hairGroup.add(cap);

  if (style === 'long' || style === 'wavy') {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), mat);
    back.position.set(0, -0.14, -0.13);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.12), mat);
    sideL.position.set(-0.18, -0.08, 0.04);
    const sideR = sideL.clone();
    sideR.position.x = 0.18;
    hairGroup.add(back, sideL, sideR);
  } else if (style === 'bob') {
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.26, 12, 1, false, Math.PI * 0.65, Math.PI * 1.7), mat);
    bob.position.set(0, -0.04, -0.02);
    hairGroup.add(bob);
  } else if (style === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 10), mat);
    tail.position.set(0, -0.04, -0.25);
    tail.rotation.x = 0.45;
    hairGroup.add(tail);
  } else if (style === 'curly') {
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), mat);
      const a = (i / 6) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 0.15, 0.16, Math.sin(a) * 0.14);
      hairGroup.add(puff);
    }
  }
}

export function applyCompanionAppearance(refs: StylizedCharRefs, state: AiCompanionState) {
  refs.hairMat.color.set(state.hairColor);
  refs.skinMat.color.set(state.skinColor);
  refs.outfitMat.color.set(state.outfitColor);
  buildHairMesh(refs.hairGroup, state.hairStyle, refs.hairMat);
}

export function animateStylizedCharacter(
  refs: StylizedCharRefs,
  elapsed: number,
  walkSpeed: number,
  emotion: CompanionEmotion = 'happy',
  isSpeaking = false,
) {
  const swing = walkSpeed > 0.15 ? Math.sin(elapsed * 7.5) * Math.min(0.55, walkSpeed * 0.18) : 0;
  refs.legL.rotation.x = swing;
  refs.legR.rotation.x = -swing;
  refs.armL.rotation.x = -swing * 0.85;
  refs.armR.rotation.x = swing * 0.85;

  // Idle breathing + blinking
  refs.head.position.y = 1.63 + Math.sin(elapsed * 2.2) * 0.012;
  const blink = Math.sin(elapsed * 0.85) > 0.985 ? 0.15 : 1;
  refs.eyeL.scale.y = blink;
  refs.eyeR.scale.y = blink;

  // Facial expressions
  if (emotion === 'excited' || emotion === 'happy') {
    refs.browL.rotation.z = 0.08;
    refs.browR.rotation.z = -0.08;
    refs.mouth.scale.x = 1.15;
  } else if (emotion === 'shy') {
    refs.browL.rotation.z = -0.14;
    refs.browR.rotation.z = 0.14;
    refs.mouth.scale.x = 0.8;
  } else if (emotion === 'curious') {
    refs.browL.rotation.z = 0.2;
    refs.browR.rotation.z = -0.04;
    refs.mouth.scale.x = 0.9;
  } else {
    refs.browL.rotation.z = 0;
    refs.browR.rotation.z = 0;
    refs.mouth.scale.x = 1;
  }

  // Speaking lip-sync
  refs.mouth.scale.y = isSpeaking ? 1 + Math.abs(Math.sin(elapsed * 18)) * 1.4 : 0.85;
}
