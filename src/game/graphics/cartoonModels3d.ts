import * as THREE from 'three';
import { ACTIVE_PARK_THEME } from '../../themes/activeTheme';
import type { ParkTheme } from '../../themes/parkTheme.types';
import { HERO_CLASSES, type HeroClass, type MonsterKind } from '../mmoEngine';
import type { ParkInteractable } from '../parkWorld';
import type { CartoonTextures } from './cartoonTextures';

export interface HeroRig3D {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  weaponPivot: THREE.Group;
  ringMesh: THREE.Mesh;
}

export interface MonsterRig3D {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  arms: THREE.Object3D[];
  flashMaterials: (THREE.MeshStandardMaterial | THREE.MeshToonMaterial)[];
  baseColors: number[];
}

export interface FerrisWheelRig3D {
  group: THREE.Group;
  wheelSpinner: THREE.Group;
  gondolas: THREE.Group[];
}

export interface CarouselRig3D {
  group: THREE.Group;
  spinner: THREE.Group;
  ponies: THREE.Group[];
}

export interface QuestBeaconRig3D {
  group: THREE.Group;
  beamMesh: THREE.Mesh;
  pulseRing: THREE.Mesh;
  starEmblem: THREE.Group;
}

function makeContactShadow(shadowTex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

function makeToonMat(
  color: number | string,
  roughness = 0.65,
  metalness = 0.05,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function makeCelMat(
  color: number | string,
  gradientMap: THREE.DataTexture,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    emissive,
    emissiveIntensity,
  });
}

function addInkOutline(
  geometry: THREE.BufferGeometry,
  sx = 1.16,
  sy = sx,
  sz = sx,
): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x091512,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(geometry, outlineMat);
  outline.scale.set(sx, sy, sz);
  return outline;
}

function makeOutlinedMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  sx = 1.15,
  sy = sx,
  sz = sx,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.add(addInkOutline(geometry, sx, sy, sz));
  return mesh;
}

function buildCartoonEyes(
  headGroup: THREE.Object3D,
  gradientMap: THREE.DataTexture,
  options: {
    eyeY: number;
    eyeZ: number;
    eyeSpacing: number;
    eyeScale?: number;
    irisColor?: number | string;
    browTilt?: number;
    browColor?: number | string;
    cheekColor?: number | string;
    noseColor?: number | string;
  },
) {
  const s = options.eyeScale ?? 1;
  const whiteMat = makeCelMat(0xffffff, gradientMap);
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x091512 });
  const irisMat = options.irisColor
    ? makeCelMat(options.irisColor, gradientMap, 0x000000, 0)
    : darkMat;
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = makeCelMat(options.browColor ?? 0x1e293b, gradientMap);

  const scleraGeo = new THREE.SphereGeometry(0.115 * s, 10, 8);
  const irisGeo = new THREE.SphereGeometry(0.068 * s, 8, 8);
  const shineGeo = new THREE.SphereGeometry(0.026 * s, 6, 6);
  const browGeo = new THREE.BoxGeometry(0.19 * s, 0.055 * s, 0.055 * s);

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(scleraGeo, whiteMat);
    sclera.position.set(side * options.eyeSpacing, options.eyeY, options.eyeZ);
    sclera.scale.set(0.95, 1.25, 0.55);

    const pupil = new THREE.Mesh(irisGeo, irisMat);
    pupil.position.set(
      side * (options.eyeSpacing - 0.01 * s),
      options.eyeY - 0.01 * s,
      options.eyeZ + 0.05 * s,
    );
    pupil.scale.set(0.9, 1.1, 0.6);

    const shine = new THREE.Mesh(shineGeo, shineMat);
    shine.position.set(
      side * options.eyeSpacing + 0.025 * s,
      options.eyeY + 0.04 * s,
      options.eyeZ + 0.08 * s,
    );

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(
      side * (options.eyeSpacing + 0.01 * s),
      options.eyeY + 0.145 * s,
      options.eyeZ + 0.01 * s,
    );
    brow.rotation.z = side * (options.browTilt ?? -0.18);

    headGroup.add(sclera, pupil, shine, brow);
  }

  if (options.noseColor !== undefined) {
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.065 * s, 8, 8),
      makeCelMat(options.noseColor, gradientMap),
    );
    nose.position.set(0, options.eyeY - 0.1 * s, options.eyeZ + 0.065 * s);
    nose.scale.set(1.1, 0.85, 0.9);
    headGroup.add(nose);
  }

  if (options.cheekColor !== undefined) {
    const cheekMat = makeCelMat(options.cheekColor, gradientMap);
    const cheekGeo = new THREE.SphereGeometry(0.068 * s, 8, 8);
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(cheekGeo, cheekMat);
      cheek.position.set(
        side * (options.eyeSpacing + 0.12 * s),
        options.eyeY - 0.11 * s,
        options.eyeZ - 0.05 * s,
      );
      cheek.scale.set(1.1, 0.72, 0.5);
      headGroup.add(cheek);
    }
  }
}

export function buildCartoonHeroMesh(
  heroClass: HeroClass,
  textures: CartoonTextures,
  isLocal: boolean,
): HeroRig3D {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const meta = HERO_CLASSES[heroClass];
  const primaryHex = new THREE.Color(meta.accentColor).getHex();
  const secondaryHex =
    heroClass === 'paladin'
      ? 0x991b1b
      : heroClass === 'mage'
        ? 0x1d4ed8
        : 0x065f46;

  const tunicMat = makeCelMat(primaryHex, grad);
  const secondaryMat = makeCelMat(secondaryHex, grad);
  const skinMat = makeCelMat(0xffd6a5, grad);
  const trimMat = makeCelMat(0xf8fafc, grad);
  const goldMat = makeCelMat(0xfacc15, grad);
  const darkLeatherMat = makeCelMat(0x452412, grad);
  const shoeBodyMat = makeCelMat(
    heroClass === 'paladin' ? 0x7f1d1d : heroClass === 'mage' ? 0x1e3a8a : 0x14532d,
    grad,
  );
  const soleMat = makeCelMat(0xf8fafc, grad);

  // Contact shadow & crisp comic ground ring
  group.add(makeContactShadow(textures.contactShadow, 1.05));

  const ringMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonShockwave,
      color: isLocal ? 0xfde047 : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isLocal ? 0.92 : 0.62,
      depthWrite: false,
    }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.025;
  group.add(ringMesh);

  // === CHUNKY SUBWAY SURFERS / BRAWL STARS SNEAKERS & LEGS ===
  const buildChunkyLeg = (side: -1 | 1): THREE.Mesh => {
    const upperGeo = new THREE.BoxGeometry(0.32, 0.24, 0.44);
    const legMesh = makeOutlinedMesh(upperGeo, shoeBodyMat, 1.18, 1.2, 1.14);
    legMesh.position.set(side * 0.23, 0.26, 0.04);

    // Thick white sneaker sole
    const soleGeo = new THREE.BoxGeometry(0.35, 0.1, 0.48);
    const sole = makeOutlinedMesh(soleGeo, soleMat, 1.16, 1.35, 1.12, false);
    sole.position.set(0, -0.14, 0.01);
    legMesh.add(sole);

    // White toe cap
    const toeGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const toe = new THREE.Mesh(toeGeo, soleMat);
    toe.position.set(0, -0.04, 0.2);
    toe.scale.set(1, 0.68, 0.7);
    legMesh.add(toe);

    // Short leg shaft
    const pantGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10);
    const pant = makeOutlinedMesh(pantGeo, darkLeatherMat, 1.2, 1.1, 1.2);
    pant.position.set(0, 0.2, -0.02);
    legMesh.add(pant);

    return legMesh;
  };

  const leftLeg = buildChunkyLeg(-1);
  const rightLeg = buildChunkyLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // === CHUNKY CEL-SHADED TORSO + BELT + FUR COLLAR ===
  const torsoGeo = new THREE.CylinderGeometry(0.45, 0.56, 0.84, 14);
  const torso = makeOutlinedMesh(torsoGeo, tunicMat, 1.13, 1.07, 1.13);
  torso.position.y = 0.86;
  bodyGroup.add(torso);

  const beltGeo = new THREE.CylinderGeometry(0.51, 0.54, 0.16, 14);
  const belt = makeOutlinedMesh(beltGeo, darkLeatherMat, 1.1, 1.22, 1.1, false);
  belt.position.y = 0.64;

  const buckleGeo = new THREE.BoxGeometry(0.24, 0.2, 0.14);
  const buckle = makeOutlinedMesh(buckleGeo, goldMat, 1.22, 1.22, 1.22, false);
  buckle.position.set(0, 0.64, 0.52);

  const furCollarGeo = new THREE.TorusGeometry(0.42, 0.13, 8, 16);
  const furCollar = makeOutlinedMesh(furCollarGeo, trimMat, 1.14, 1.14, 1.25, false);
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 1.28;
  bodyGroup.add(belt, buckle, furCollar);

  // === OVERSIZED EXPRESSIVE CARTOON HEAD ===
  const headGeo = new THREE.SphereGeometry(0.51, 18, 16);
  const head = makeOutlinedMesh(headGeo, skinMat, 1.12, 1.12, 1.12);
  head.position.y = 1.72;
  head.scale.set(1.06, 0.96, 1.02);
  bodyGroup.add(head);

  // Expressive Brawl Stars Eyes, Brows, Nose & Cheek Blushes
  const browHex =
    heroClass === 'paladin' ? 0x7c2d12 : heroClass === 'mage' ? 0x1e3a8a : 0x064e3b;
  const irisHex =
    heroClass === 'paladin' ? 0x1e293b : heroClass === 'mage' ? 0x0284c7 : 0x047857;
  buildCartoonEyes(bodyGroup, grad, {
    eyeY: 1.73,
    eyeZ: 0.45,
    eyeSpacing: 0.175,
    eyeScale: 1.02,
    irisColor: irisHex,
    browTilt: heroClass === 'paladin' ? -0.24 : -0.14,
    browColor: browHex,
    cheekColor: 0xfda4af,
    noseColor: 0xf4a27e,
  });

  // Confident comic smile
  const smileGeo = new THREE.TorusGeometry(0.09, 0.025, 6, 10, Math.PI * 0.75);
  const smile = new THREE.Mesh(smileGeo, new THREE.MeshBasicMaterial({ color: 0x091512 }));
  smile.position.set(0, 1.54, 0.48);
  smile.rotation.z = Math.PI * 1.12;
  bodyGroup.add(smile);

  // === CHUNKY ARMS + MITTEN FISTS + CLASS WEAPONS ===
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 1.12, 0);
  const leftSleeveGeo = new THREE.CapsuleGeometry(0.16, 0.24, 6, 8);
  const leftSleeve = makeOutlinedMesh(leftSleeveGeo, tunicMat, 1.22, 1.1, 1.22);
  leftSleeve.position.set(0, -0.13, 0);
  const leftFistGeo = new THREE.SphereGeometry(0.2, 10, 10);
  const leftFist = makeOutlinedMesh(leftFistGeo, trimMat, 1.2, 1.2, 1.2);
  leftFist.position.set(0, -0.32, 0.08);
  leftArm.add(leftSleeve, leftFist);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.62, 1.12, 0);
  const rightSleeveGeo = new THREE.CapsuleGeometry(0.16, 0.24, 6, 8);
  const rightSleeve = makeOutlinedMesh(rightSleeveGeo, tunicMat, 1.22, 1.1, 1.22);
  rightSleeve.position.set(0, -0.13, 0);
  const rightFistGeo = new THREE.SphereGeometry(0.2, 10, 10);
  const rightFist = makeOutlinedMesh(rightFistGeo, trimMat, 1.2, 1.2, 1.2);
  rightFist.position.set(0, -0.32, 0.1);
  rightArm.add(rightSleeve, rightFist);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.32, 0.18);
  rightArm.add(weaponPivot);

  if (heroClass === 'paladin') {
    // Crimson Holiday Hero Cape on back
    const capeGeo = new THREE.BoxGeometry(0.76, 0.85, 0.1);
    const cape = makeOutlinedMesh(capeGeo, secondaryMat, 1.1, 1.08, 1.35);
    cape.position.set(0, 0.84, -0.48);
    cape.rotation.x = 0.2;
    bodyGroup.add(cape);

    // Big Golden Shoulder Pauldrons
    const pauldronGeo = new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const pLeft = makeOutlinedMesh(pauldronGeo, goldMat, 1.18, 1.18, 1.18);
    pLeft.position.set(-0.02, 0.08, 0);
    pLeft.rotation.z = 0.35;
    leftArm.add(pLeft);

    const pRight = makeOutlinedMesh(pauldronGeo, goldMat, 1.18, 1.18, 1.18);
    pRight.position.set(0.02, 0.08, 0);
    pRight.rotation.z = -0.35;
    rightArm.add(pRight);

    // Knight-Holiday Visor Helmet / Hood + Golden Crest & Plume
    const helmetGeo = new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const helmet = makeOutlinedMesh(helmetGeo, tunicMat, 1.11, 1.12, 1.11);
    helmet.position.set(0, 1.76, -0.02);
    helmet.rotation.x = -0.2;

    const furRimGeo = new THREE.TorusGeometry(0.51, 0.11, 8, 16);
    const furRim = makeOutlinedMesh(furRimGeo, trimMat, 1.12, 1.12, 1.24, false);
    furRim.rotation.x = Math.PI / 2 - 0.18;
    furRim.position.set(0, 1.98, -0.04);

    // Golden Crown/Winged Crest + Red Plume
    const crestGeo = new THREE.BoxGeometry(0.18, 0.34, 0.38);
    const crest = makeOutlinedMesh(crestGeo, goldMat, 1.2, 1.16, 1.15);
    crest.position.set(0, 2.34, -0.02);

    const wingGeo = new THREE.ConeGeometry(0.11, 0.36, 6);
    for (const side of [-1, 1]) {
      const wing = makeOutlinedMesh(wingGeo, goldMat, 1.2, 1.15, 1.2);
      wing.position.set(side * 0.56, 2.08, 0.02);
      wing.rotation.z = -side * 0.55;
      bodyGroup.add(wing);
    }
    bodyGroup.add(helmet, furRim, crest);

    // Chunky Outlined Broadsword
    const bladeGeo = new THREE.BoxGeometry(0.24, 1.12, 0.09);
    const blade = makeOutlinedMesh(bladeGeo, makeCelMat(0xe2e8f0, grad), 1.24, 1.07, 1.55);
    blade.position.set(0, 0.56, 0.24);
    blade.rotation.x = 0.45;
    const guardGeo = new THREE.BoxGeometry(0.5, 0.14, 0.16);
    const guard = makeOutlinedMesh(guardGeo, goldMat, 1.16, 1.28, 1.28);
    guard.position.set(0, 0.08, 0.06);
    weaponPivot.add(blade, guard);

    // Chunky Round Crest Shield on leftArm
    const shieldGeo = new THREE.CylinderGeometry(0.46, 0.42, 0.14, 12);
    const shield = makeOutlinedMesh(shieldGeo, secondaryMat, 1.14, 1.32, 1.14);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.18, -0.18, 0.24);
    const shieldBossGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const shieldBoss = makeOutlinedMesh(shieldBossGeo, goldMat, 1.22, 1.22, 1.22, false);
    shieldBoss.position.set(-0.18, -0.18, 0.33);
    leftArm.add(shield, shieldBoss);
  } else if (heroClass === 'mage') {
    // Wrapped Chunky Winter Scarf + Trailing Tails
    const scarfCollarGeo = new THREE.TorusGeometry(0.45, 0.13, 8, 16);
    const scarfCollar = makeOutlinedMesh(scarfCollarGeo, secondaryMat, 1.14, 1.14, 1.26, false);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 1.32;
    const scarfTailGeo = new THREE.BoxGeometry(0.24, 0.65, 0.08);
    const scarfTail = makeOutlinedMesh(scarfTailGeo, secondaryMat, 1.2, 1.12, 1.4);
    scarfTail.position.set(-0.2, 1.0, -0.5);
    scarfTail.rotation.x = 0.28;
    scarfTail.rotation.z = -0.18;
    bodyGroup.add(scarfCollar, scarfTail);

    // Oversized Wizard-Holiday Hat with Gold Band + Floppy Tip + Pompom
    const hatBrimGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.09, 16);
    const hatBrim = makeOutlinedMesh(hatBrimGeo, tunicMat, 1.1, 1.35, 1.1);
    hatBrim.position.set(0, 2.02, -0.02);
    hatBrim.rotation.x = -0.14;

    const hatBandGeo = new THREE.CylinderGeometry(0.46, 0.49, 0.14, 14);
    const hatBand = makeOutlinedMesh(hatBandGeo, goldMat, 1.12, 1.2, 1.12, false);
    hatBand.position.set(0, 2.1, -0.04);
    hatBand.rotation.x = -0.14;

    const hatConeGeo = new THREE.ConeGeometry(0.48, 0.96, 14);
    const hatCone = makeOutlinedMesh(hatConeGeo, tunicMat, 1.14, 1.09, 1.14);
    hatCone.position.set(0, 2.54, -0.14);
    hatCone.rotation.x = -0.32;

    const pompomGeo = new THREE.SphereGeometry(0.17, 10, 10);
    const pompom = makeOutlinedMesh(pompomGeo, trimMat, 1.22, 1.22, 1.22, false);
    pompom.position.set(0, 2.94, -0.3);

    // Subway Surfers / Brawl Stars Brass Goggles on hat brim
    const goggleRimGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12);
    const lensMat = makeCelMat(0x7dd3fc, grad, 0x38bdf8, 0.35);
    for (const side of [-1, 1]) {
      const gRim = makeOutlinedMesh(goggleRimGeo, goldMat, 1.2, 1.25, 1.2, false);
      gRim.rotation.x = Math.PI / 2 - 0.15;
      gRim.position.set(side * 0.18, 2.1, 0.44);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 10), lensMat);
      lens.rotation.x = Math.PI / 2 - 0.15;
      lens.position.set(side * 0.18, 2.1, 0.45);
      bodyGroup.add(gRim, lens);
    }
    bodyGroup.add(hatBrim, hatBand, hatCone, pompom);

    // Chunky Outlined Ice-Crystal Staff
    const staffGeo = new THREE.CylinderGeometry(0.075, 0.075, 1.5, 10);
    const staff = makeOutlinedMesh(staffGeo, darkLeatherMat, 1.35, 1.04, 1.35);
    staff.position.set(0, 0.35, 0.16);
    staff.rotation.x = 0.35;

    const staffCollarGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.16, 8);
    const staffCollar = makeOutlinedMesh(staffCollarGeo, goldMat, 1.2, 1.2, 1.2, false);
    staffCollar.position.set(0, 0.96, 0.38);
    staffCollar.rotation.x = 0.35;

    const orbGeo = new THREE.OctahedronGeometry(0.28, 0);
    const orb = makeOutlinedMesh(
      orbGeo,
      makeCelMat(0x38bdf8, grad, 0x0284c7, 0.55),
      1.22,
      1.22,
      1.22,
    );
    orb.position.set(0, 1.18, 0.46);
    weaponPivot.add(staff, staffCollar, orb);
  } else {
    // Rôdeur: Ranger Hood / Cap with Ear Flaps + Crimson Feather + Quiver Backpack
    const hoodGeo = new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const hood = makeOutlinedMesh(hoodGeo, tunicMat, 1.11, 1.12, 1.11);
    hood.position.set(0, 1.76, -0.04);
    hood.rotation.x = -0.22;

    // Trendy Subway-Surfers Cap Peak in front
    const capPeakGeo = new THREE.BoxGeometry(0.54, 0.08, 0.34);
    const capPeak = makeOutlinedMesh(capPeakGeo, secondaryMat, 1.14, 1.35, 1.16, false);
    capPeak.position.set(0, 1.97, 0.44);
    capPeak.rotation.x = 0.18;

    const hatConeGeo = new THREE.ConeGeometry(0.45, 0.84, 12);
    const hatCone = makeOutlinedMesh(hatConeGeo, tunicMat, 1.14, 1.09, 1.14);
    hatCone.position.set(0, 2.34, -0.14);
    hatCone.rotation.x = -0.35;

    const pompomGeo = new THREE.SphereGeometry(0.15, 10, 10);
    const pompom = makeOutlinedMesh(pompomGeo, goldMat, 1.22, 1.22, 1.22, false);
    pompom.position.set(0, 2.7, -0.28);

    // Bright Red Feather on side of cap
    const featherGeo = new THREE.ConeGeometry(0.09, 0.45, 6);
    const feather = makeOutlinedMesh(featherGeo, makeCelMat(0xef4444, grad), 1.22, 1.14, 1.22);
    feather.position.set(0.46, 2.18, -0.02);
    feather.rotation.z = -0.48;
    bodyGroup.add(hood, capPeak, hatCone, pompom, feather);

    // Chunky Quiver Backpack with Colorful Fletched Arrows
    const quiverGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.72, 10);
    const quiver = makeOutlinedMesh(quiverGeo, darkLeatherMat, 1.22, 1.08, 1.22);
    quiver.position.set(-0.16, 1.0, -0.52);
    quiver.rotation.z = -0.3;
    bodyGroup.add(quiver);

    const arrowColors = [0xef4444, 0xfacc15, 0xf8fafc];
    arrowColors.forEach((col, idx) => {
      const fletch = makeOutlinedMesh(
        new THREE.ConeGeometry(0.075, 0.2, 6),
        makeCelMat(col, grad),
        1.25,
        1.2,
        1.25,
        false,
      );
      fletch.position.set(-0.04 + idx * 0.08, 1.42, -0.52);
      fletch.rotation.z = -0.3;
      bodyGroup.add(fletch);
    });

    // Chunky Outlined Golden Recurve Bow + Bowstring + Nocked Arrow
    const bowArcGeo = new THREE.TorusGeometry(0.58, 0.07, 8, 16, Math.PI);
    const bowArc = makeOutlinedMesh(bowArcGeo, goldMat, 1.15, 1.15, 1.35);
    bowArc.rotation.z = -Math.PI / 2;
    bowArc.position.set(0.06, 0.18, 0.28);
    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 1.12, 6),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    );
    bowString.position.set(0.06, 0.18, 0.28);
    weaponPivot.add(bowArc, bowString);
  }

  bodyGroup.add(leftArm, rightArm);

  return {
    group,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponPivot,
    ringMesh,
  };
}

export function buildCartoonMonsterMesh(
  kind: MonsterKind,
  textures: CartoonTextures,
): MonsterRig3D {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const flashMaterials: (THREE.MeshStandardMaterial | THREE.MeshToonMaterial)[] = [];
  const baseColors: number[] = [];
  const arms: THREE.Object3D[] = [];

  const reg = <T extends THREE.MeshStandardMaterial | THREE.MeshToonMaterial>(mat: T): T => {
    flashMaterials.push(mat);
    baseColors.push(mat.color.getHex());
    return mat;
  };

  const shadowRadius = kind === 'yeti-boss' ? 2.0 : kind === 'bonhomme' ? 1.35 : 1.05;
  group.add(makeContactShadow(textures.contactShadow, shadowRadius));

  if (kind === 'yeti-boss') {
    const furMat = reg(makeCelMat(0xdbeafe, grad));
    const chestMat = reg(makeCelMat(0xf8fafc, grad));
    const iceMat = reg(makeCelMat(0x38bdf8, grad, 0x0ea5e9, 0.28));
    const goldMat = makeCelMat(0xfacc15, grad);

    const torsoGeo = new THREE.SphereGeometry(1.26, 16, 14);
    const torso = makeOutlinedMesh(torsoGeo, furMat, 1.1, 1.1, 1.1);
    torso.scale.set(1.12, 1.04, 0.96);
    torso.position.y = 1.48;

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 12), chestMat);
    belly.position.set(0, 1.38, 0.48);

    const headGeo = new THREE.SphereGeometry(0.78, 16, 14);
    const head = makeOutlinedMesh(headGeo, furMat, 1.12, 1.12, 1.12);
    head.position.set(0, 2.58, 0.22);

    buildCartoonEyes(bodyGroup, grad, {
      eyeY: 2.66,
      eyeZ: 0.92,
      eyeSpacing: 0.26,
      eyeScale: 1.45,
      irisColor: 0x0ea5e9,
      browTilt: -0.34,
      browColor: 0x1e3a8a,
    });

    // Roaring Mouth & White Tusks
    const mouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.22, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x091512 }),
    );
    mouth.position.set(0, 2.34, 0.92);
    const tuskGeo = new THREE.ConeGeometry(0.08, 0.24, 6);
    for (const side of [-1, 1]) {
      const tusk = makeOutlinedMesh(tuskGeo, chestMat, 1.22, 1.15, 1.22, false);
      tusk.position.set(side * 0.2, 2.42, 0.98);
      bodyGroup.add(tusk);
    }

    // Spiked Golden King's Crown
    const crownRingGeo = new THREE.CylinderGeometry(0.56, 0.46, 0.36, 8);
    const crownRing = makeOutlinedMesh(crownRingGeo, goldMat, 1.15, 1.18, 1.15);
    crownRing.position.set(0, 3.3, 0.22);
    crownRing.rotation.z = -0.08;

    // Jagged Ice Shoulder Spikes
    const spikeGeo = new THREE.ConeGeometry(0.28, 0.92, 6);
    const spikeL = makeOutlinedMesh(spikeGeo, iceMat, 1.18, 1.12, 1.18);
    spikeL.position.set(-1.24, 2.18, 0);
    spikeL.rotation.z = 0.65;
    const spikeR = makeOutlinedMesh(spikeGeo, iceMat, 1.18, 1.12, 1.18);
    spikeR.position.set(1.24, 2.18, 0);
    spikeR.rotation.z = -0.65;

    // Massive Outlined Brawler Arms
    const armGeo = new THREE.CapsuleGeometry(0.38, 0.82, 8, 10);
    const armL = makeOutlinedMesh(armGeo, furMat, 1.16, 1.09, 1.16);
    armL.position.set(-1.42, 1.32, 0.16);
    armL.rotation.z = 0.32;
    const armR = makeOutlinedMesh(armGeo, furMat, 1.16, 1.09, 1.16);
    armR.position.set(1.42, 1.32, 0.16);
    armR.rotation.z = -0.32;
    arms.push(armL, armR);

    // Crisp Comic Boss Shockwave Ring on ground
    const bossRing = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({
        map: textures.cartoonShockwave,
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    bossRing.rotation.x = -Math.PI / 2;
    bossRing.position.y = 0.03;
    group.add(bossRing);

    bodyGroup.add(torso, belly, head, mouth, crownRing, spikeL, spikeR, armL, armR);
  } else if (kind === 'bonhomme') {
    const snowMat = reg(makeCelMat(0xf8fafc, grad));
    const scarfMat = reg(makeCelMat(0xef4444, grad));
    const hatMat = makeCelMat(0x1e293b, grad);
    const carrotMat = makeCelMat(0xf97316, grad);
    const goldMat = makeCelMat(0xfacc15, grad);

    const baseGeo = new THREE.SphereGeometry(0.86, 16, 14);
    const baseBall = makeOutlinedMesh(baseGeo, snowMat, 1.11, 1.11, 1.11);
    baseBall.position.y = 0.78;
    const midGeo = new THREE.SphereGeometry(0.66, 16, 14);
    const midBall = makeOutlinedMesh(midGeo, snowMat, 1.12, 1.12, 1.12);
    midBall.position.y = 1.66;
    const headGeo = new THREE.SphereGeometry(0.5, 16, 14);
    const headBall = makeOutlinedMesh(headGeo, snowMat, 1.13, 1.13, 1.13);
    headBall.position.y = 2.4;

    const scarfGeo = new THREE.TorusGeometry(0.5, 0.15, 8, 16);
    const scarf = makeOutlinedMesh(scarfGeo, scarfMat, 1.13, 1.13, 1.24, false);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.04;

    const noseGeo = new THREE.ConeGeometry(0.12, 0.5, 8);
    const nose = makeOutlinedMesh(noseGeo, carrotMat, 1.22, 1.14, 1.22, false);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.36, 0.58);

    buildCartoonEyes(bodyGroup, grad, {
      eyeY: 2.5,
      eyeZ: 0.44,
      eyeSpacing: 0.17,
      eyeScale: 0.98,
      irisColor: 0x091512,
      browTilt: -0.28,
      browColor: 0x1e293b,
    });

    // Jauntily Tilted Outlined Top Hat + Red/Gold Band
    const brimGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.09, 14);
    const brim = makeOutlinedMesh(brimGeo, hatMat, 1.12, 1.35, 1.12);
    brim.position.set(0, 2.8, 0);
    brim.rotation.z = -0.1;
    const topHatGeo = new THREE.CylinderGeometry(0.38, 0.36, 0.5, 12);
    const topHat = makeOutlinedMesh(topHatGeo, hatMat, 1.15, 1.12, 1.15);
    topHat.position.set(0.05, 3.06, 0);
    topHat.rotation.z = -0.1;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.1, 12), scarfMat);
    hatBand.position.set(0.02, 2.88, 0);
    hatBand.rotation.z = -0.1;

    // Coal Buttons
    const btnGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const btn1 = new THREE.Mesh(btnGeo, hatMat);
    btn1.position.set(0, 1.75, 0.65);
    const btn2 = new THREE.Mesh(btnGeo, goldMat);
    btn2.position.set(0, 1.48, 0.64);

    // Chunky Branch Brawler Arms
    const armMat = makeCelMat(0x78350f, grad);
    const armGeo = new THREE.CapsuleGeometry(0.15, 0.56, 6, 8);
    const armL = makeOutlinedMesh(armGeo, armMat, 1.24, 1.1, 1.24);
    armL.position.set(-0.82, 1.66, 0.12);
    armL.rotation.z = 0.65;
    const armR = makeOutlinedMesh(armGeo, armMat, 1.24, 1.1, 1.24);
    armR.position.set(0.82, 1.66, 0.12);
    armR.rotation.z = -0.65;
    arms.push(armL, armR);

    bodyGroup.add(
      baseBall,
      midBall,
      headBall,
      scarf,
      nose,
      brim,
      topHat,
      hatBand,
      btn1,
      btn2,
      armL,
      armR,
    );
  } else if (kind === 'loup') {
    const coatMat = reg(makeCelMat(0x475569, grad));
    const maneMat = reg(makeCelMat(0xe2e8f0, grad));

    const torsoGeo = new THREE.CapsuleGeometry(0.48, 0.76, 8, 10);
    const torso = makeOutlinedMesh(torsoGeo, coatMat, 1.15, 1.09, 1.15);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.74, 0);

    const chestGeo = new THREE.SphereGeometry(0.55, 12, 10);
    const chest = makeOutlinedMesh(chestGeo, maneMat, 1.14, 1.14, 1.14, false);
    chest.position.set(0, 0.84, 0.38);

    const headGeo = new THREE.BoxGeometry(0.62, 0.56, 0.64);
    const head = makeOutlinedMesh(headGeo, coatMat, 1.15, 1.15, 1.15);
    head.position.set(0, 1.08, 0.68);
    const snoutGeo = new THREE.BoxGeometry(0.36, 0.26, 0.38);
    const snout = makeOutlinedMesh(snoutGeo, maneMat, 1.18, 1.2, 1.18, false);
    snout.position.set(0, 0.97, 1.08);

    // Little Wolf Fangs + Dark Nose
    const wolfNose = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x091512 }),
    );
    wolfNose.position.set(0, 1.08, 1.28);

    const earGeo = new THREE.ConeGeometry(0.16, 0.4, 4);
    const earL = makeOutlinedMesh(earGeo, coatMat, 1.22, 1.14, 1.22);
    earL.position.set(-0.22, 1.46, 0.58);
    const earR = makeOutlinedMesh(earGeo, coatMat, 1.22, 1.14, 1.22);
    earR.position.set(0.22, 1.46, 0.58);

    buildCartoonEyes(bodyGroup, grad, {
      eyeY: 1.17,
      eyeZ: 0.97,
      eyeSpacing: 0.165,
      eyeScale: 0.92,
      irisColor: 0x0ea5e9,
      browTilt: -0.32,
      browColor: 0x0f172a,
    });

    const tailGeo = new THREE.ConeGeometry(0.2, 0.68, 6);
    const tail = makeOutlinedMesh(tailGeo, coatMat, 1.2, 1.1, 1.2);
    tail.position.set(0, 0.95, -0.82);
    tail.rotation.x = -0.85;

    const legGeo = new THREE.CapsuleGeometry(0.13, 0.32, 6, 8);
    const fl = makeOutlinedMesh(legGeo, coatMat, 1.22, 1.12, 1.22);
    fl.position.set(-0.26, 0.3, 0.42);
    const fr = makeOutlinedMesh(legGeo, coatMat, 1.22, 1.12, 1.22);
    fr.position.set(0.26, 0.3, 0.42);
    const bl = makeOutlinedMesh(legGeo, coatMat, 1.22, 1.12, 1.22);
    bl.position.set(-0.26, 0.3, -0.42);
    const br = makeOutlinedMesh(legGeo, coatMat, 1.22, 1.12, 1.22);
    br.position.set(0.26, 0.3, -0.42);
    arms.push(fl, fr);

    bodyGroup.add(torso, chest, head, snout, wolfNose, earL, earR, tail, fl, fr, bl, br);
  } else {
    // Lutin Farceur (Brawl Stars mischievous cartoon elf with pointy ears & red club)
    const greenMat = reg(makeCelMat(0x22c55e, grad));
    const redMat = reg(makeCelMat(0xef4444, grad));
    const whiteMat = makeCelMat(0xf8fafc, grad);
    const goldMat = makeCelMat(0xfacc15, grad);

    const torsoGeo = new THREE.CylinderGeometry(0.36, 0.46, 0.72, 12);
    const torso = makeOutlinedMesh(torsoGeo, redMat, 1.15, 1.09, 1.15);
    torso.position.y = 0.62;

    const belt = makeOutlinedMesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.14, 12),
      makeCelMat(0x452412, grad),
      1.12,
      1.2,
      1.12,
      false,
    );
    belt.position.y = 0.48;
    const buckle = makeOutlinedMesh(
      new THREE.BoxGeometry(0.18, 0.16, 0.1),
      goldMat,
      1.2,
      1.2,
      1.2,
      false,
    );
    buckle.position.set(0, 0.48, 0.42);

    const headGeo = new THREE.SphereGeometry(0.46, 16, 14);
    const head = makeOutlinedMesh(headGeo, greenMat, 1.14, 1.14, 1.14);
    head.position.y = 1.26;
    head.scale.set(1.06, 0.96, 1.02);

    // Oversized Pointy Elf Ears
    const elfEarGeo = new THREE.ConeGeometry(0.11, 0.38, 6);
    for (const side of [-1, 1]) {
      const ear = makeOutlinedMesh(elfEarGeo, greenMat, 1.24, 1.14, 1.24, false);
      ear.position.set(side * 0.56, 1.28, 0);
      ear.rotation.z = -side * 1.18;
      bodyGroup.add(ear);
    }

    buildCartoonEyes(bodyGroup, grad, {
      eyeY: 1.28,
      eyeZ: 0.41,
      eyeSpacing: 0.155,
      eyeScale: 0.96,
      irisColor: 0xd97706,
      browTilt: -0.3,
      browColor: 0x064e3b,
      noseColor: 0x16a34a,
    });

    const brimGeo = new THREE.TorusGeometry(0.44, 0.11, 8, 16);
    const brim = makeOutlinedMesh(brimGeo, whiteMat, 1.14, 1.14, 1.25, false);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = 1.54;
    const capGeo = new THREE.ConeGeometry(0.44, 0.78, 12);
    const cap = makeOutlinedMesh(capGeo, redMat, 1.15, 1.1, 1.15);
    cap.position.set(0, 1.92, -0.06);
    cap.rotation.x = -0.24;
    const pom = makeOutlinedMesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      whiteMat,
      1.22,
      1.22,
      1.22,
      false,
    );
    pom.position.set(0, 2.28, -0.18);

    const clubGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.88, 10);
    const club = makeOutlinedMesh(clubGeo, redMat, 1.25, 1.07, 1.25);
    club.position.set(0.56, 0.88, 0.26);
    club.rotation.x = 0.6;
    arms.push(club);

    bodyGroup.add(torso, belt, buckle, head, brim, cap, pom, club);
  }

  return { group, bodyGroup, arms, flashMaterials, baseColors };
}

export function buildGrandSapinMesh(
  textures: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): THREE.Group {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  group.add(makeContactShadow(textures.contactShadow, 4.4));

  const baseRing = makeOutlinedMesh(
    new THREE.CylinderGeometry(3.2, 3.6, 0.44, 24),
    makeCelMat(0x94a3b8, grad),
    1.055,
    1.08,
    1.055,
    false,
  );
  baseRing.position.y = 0.22;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const trunk = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.65, 0.85, 2.2, 12),
    makeCelMat(theme.foliage.trunkHex, grad),
    1.12,
    1.04,
    1.12,
  );
  trunk.position.y = 1.3;
  group.add(trunk);

  const tiers = theme.foliage.centerpieceTiers;
  const snowMat = makeCelMat(theme.foliage.centerpieceCollarHex, grad);
  const orbColors = theme.foliage.centerpieceOrnamentColors;

  tiers.forEach((tier, idx) => {
    const cone = makeOutlinedMesh(
      new THREE.ConeGeometry(tier.r, tier.h, 14),
      makeCelMat(tier.color, grad),
      1.05,
      1.05,
      1.05,
    );
    cone.position.y = tier.y + tier.h / 2;
    group.add(cone);

    if (theme.foliage.showCenterpieceCollars) {
      const snowCollar = makeOutlinedMesh(
        new THREE.TorusGeometry(tier.r * 0.84, 0.16, 8, 16),
        snowMat,
        1.06,
        1.06,
        1.22,
        false,
      );
      snowCollar.rotation.x = Math.PI / 2;
      snowCollar.position.y = tier.y + 0.14;
      group.add(snowCollar);
    }

    for (let o = 0; o < 4; o++) {
      const ang = (o * Math.PI) / 2 + idx * 0.5;
      const orbColor = orbColors[(idx + o) % orbColors.length];
      const orb = makeOutlinedMesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        makeCelMat(orbColor, grad, orbColor, 0.25),
        1.22,
        1.22,
        1.22,
        false,
      );
      orb.position.set(
        Math.cos(ang) * tier.r * 0.82,
        tier.y + 0.36,
        Math.sin(ang) * tier.r * 0.82,
      );
      orb.userData.nightGlow = 'ornament';
      group.add(orb);
    }
  });

  const star = makeOutlinedMesh(
    new THREE.OctahedronGeometry(0.68, 0),
    makeCelMat(theme.foliage.centerpieceStarHex, grad, theme.foliage.centerpieceStarEmissiveHex, 0.35),
    1.18,
    1.18,
    1.18,
    false,
  );
  star.position.y = 8.8;
  star.userData.nightGlow = 'star';
  group.add(star);

  const starHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.09, 8, 24),
    makeCelMat(theme.foliage.centerpieceStarHex, grad, theme.foliage.centerpieceStarEmissiveHex, 0.35),
  );
  starHalo.rotation.x = Math.PI / 2;
  starHalo.position.y = 8.8;
  starHalo.userData.nightGlow = 'star';
  const starHaloOut = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.13, 8, 24),
    new THREE.MeshBasicMaterial({ color: theme.inkOutlineHex, side: THREE.BackSide }),
  );
  starHaloOut.rotation.x = Math.PI / 2;
  starHaloOut.position.y = 8.8;
  group.add(starHalo, starHaloOut);

  for (const g of theme.foliage.giftBoxes) {
    const box = makeOutlinedMesh(
      new THREE.BoxGeometry(g.w, g.h, g.w),
      makeCelMat(g.boxColor, grad),
      1.1,
      1.1,
      1.1,
    );
    box.position.set(g.x, 0.42 + g.h / 2, g.z);
    const ribMat = makeCelMat(g.ribbonColor, grad);
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.04, g.h + 0.03, 0.16), ribMat);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, g.h + 0.03, g.w + 0.04), ribMat);
    const bow = makeOutlinedMesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      ribMat,
      1.24,
      1.24,
      1.24,
      false,
    );
    bow.position.y = g.h / 2 + 0.08;
    box.add(rib1, rib2, bow);
    group.add(box);
  }

  return group;
}

export function buildChaletMesh(
  item: ParkInteractable,
  textures: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): { group: THREE.Group; badgeMesh: THREE.Mesh } {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  const w = Math.max(4.4, item.width * 0.048);
  const d = Math.max(3.4, item.height * 0.048);
  const h = 2.6;

  group.add(makeContactShadow(textures.contactShadow, Math.max(w, d) * 0.68));

  // Outlined Stone Plinth
  const plinth = makeOutlinedMesh(
    new THREE.BoxGeometry(w + 0.42, 0.32, d + 0.42),
    makeCelMat(0x94a3b8, grad),
    1.04,
    1.18,
    1.04,
    false,
  );
  plinth.position.y = 0.16;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Warm Cel-Shaded Timber Cabin Body + Comic Outline
  const cabinMat = new THREE.MeshToonMaterial({
    map: textures.woodPlank,
    color: 0xffffff,
    gradientMap: grad,
  });
  const cabin = makeOutlinedMesh(
    new THREE.BoxGeometry(w, h, d),
    cabinMat,
    1.04,
    1.05,
    1.04,
  );
  cabin.position.y = 0.32 + h / 2;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Glowing Golden Shop Window + Counter + Dark Mullion Frame
  const win = makeOutlinedMesh(
    new THREE.BoxGeometry(w * 0.66, 1.05, 0.18),
    makeCelMat(0xfef08a, grad, 0xfbbf24, 0.35),
    1.06,
    1.08,
    1.25,
    false,
  );
  win.position.set(0, 1.55, d / 2 + 0.04);
  win.userData.nightGlow = 'window';
  const frameH = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.66, 0.08, 0.22),
    makeCelMat(0x1f1209, grad),
  );
  frameH.position.set(0, 1.55, d / 2 + 0.06);
  const frameV = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.05, 0.22),
    makeCelMat(0x1f1209, grad),
  );
  frameV.position.set(0, 1.55, d / 2 + 0.06);

  const counter = makeOutlinedMesh(
    new THREE.BoxGeometry(w * 0.76, 0.24, 0.56),
    makeCelMat(0x6b3e26, grad),
    1.05,
    1.25,
    1.12,
    false,
  );
  counter.position.set(0, 0.96, d / 2 + 0.22);
  group.add(win, frameH, frameV, counter);

  // Candy-Striped Cel-Shaded Festive Awning + Outline
  const awningMat = new THREE.MeshToonMaterial({
    map: textures.getAwningTexture(item.accentColor),
    color: 0xffffff,
    gradientMap: grad,
  });
  const awning = makeOutlinedMesh(
    new THREE.BoxGeometry(w + 0.34, 0.2, 1.12),
    awningMat,
    1.04,
    1.32,
    1.09,
  );
  awning.position.set(0, 2.38, d / 2 + 0.42);
  awning.rotation.x = 0.28;
  group.add(awning);

  // Festive Garland string lights across awning front
  const garlandGeo = new THREE.PlaneGeometry(w * 0.88, 0.32);
  const garlandMat = new THREE.MeshBasicMaterial({
    map: textures.festiveGarland,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const garland = new THREE.Mesh(garlandGeo, garlandMat);
  garland.position.set(0, 2.24, d / 2 + 0.58);
  group.add(garland);

  // Scalloped Cartoon Shingle Pitched Roof + Snow Trim Cap + Outlines
  const roofMat = new THREE.MeshToonMaterial({
    map: textures.getRoofTexture(item.accentColor),
    color: 0xffffff,
    gradientMap: grad,
  });
  const roof = makeOutlinedMesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.85, 1.88, 4),
    roofMat,
    1.05,
    1.07,
    1.05,
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.32 + h + 0.94;
  group.add(roof);

  if (theme.architecture.showRoofSnowCap) {
    const roofSnowCap = makeOutlinedMesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.3, 0.64, 4),
      makeCelMat(theme.architecture.roofSnowCapHex, grad),
      1.08,
      1.1,
      1.08,
      false,
    );
    roofSnowCap.rotation.y = Math.PI / 4;
    roofSnowCap.position.y = 0.32 + h + 1.62;
    group.add(roofSnowCap);
  }

  // Chimney + Cartoon Smoke Puff
  const chimney = makeOutlinedMesh(
    new THREE.BoxGeometry(0.58, 1.12, 0.58),
    makeCelMat(0x9a3412, grad),
    1.14,
    1.08,
    1.14,
    false,
  );
  chimney.position.set(w * 0.28, 0.32 + h + 0.85, -d * 0.18);
  group.add(chimney);

  const smokePuff = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.68),
    new THREE.MeshBasicMaterial({
      map: textures.smokeParticle,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  smokePuff.position.set(w * 0.28, 0.32 + h + 1.64, -d * 0.18);
  group.add(smokePuff);

  // Floating Outlined Gold Emblem Star above Roof
  const badgeMesh = makeOutlinedMesh(
    new THREE.OctahedronGeometry(0.48, 0),
    makeCelMat(0xfde047, grad, 0xfbbf24, 0.3),
    1.2,
    1.2,
    1.2,
    false,
  );
  badgeMesh.position.set(0, 0.32 + h + 2.38, 0);
  group.add(badgeMesh);

  return { group, badgeMesh };
}

export function buildFerrisWheelMesh(
  textures: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): FerrisWheelRig3D {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  group.add(makeContactShadow(textures.contactShadow, 5.2));

  const strutMat = makeCelMat(0x854d27, grad);
  const goldMat = makeCelMat(0xfacc15, grad);
  const hubMat = makeCelMat(0xef4444, grad);

  // Support A-frame legs with comic ink outlines
  const legGeo = new THREE.CylinderGeometry(0.24, 0.3, 6.2, 8);
  const offsets = [
    [-1.8, -1.3, 0.35],
    [1.8, -1.3, -0.35],
    [-1.8, 1.3, 0.35],
    [1.8, 1.3, -0.35],
  ];
  for (const [lx, lz, rz] of offsets) {
    const leg = makeOutlinedMesh(legGeo, strutMat, 1.18, 1.03, 1.18);
    leg.position.set(lx, 2.8, lz);
    leg.rotation.z = rz;
    group.add(leg);
  }

  const wheelSpinner = new THREE.Group();
  wheelSpinner.position.set(0, 5.4, 0);
  group.add(wheelSpinner);

  const rimGeo = new THREE.TorusGeometry(4.2, 0.2, 10, 32);
  const rim = new THREE.Mesh(rimGeo, goldMat);
  const rimOut = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.26, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x091512, side: THREE.BackSide }),
  );
  rim.position.z = 0.65;
  rimOut.position.z = 0.65;
  const rimBack = rim.clone();
  const rimBackOut = rimOut.clone();
  rimBack.position.z = -0.65;
  rimBackOut.position.z = -0.65;

  const hub = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.9, 14),
    hubMat,
    1.12,
    1.05,
    1.12,
    false,
  );
  hub.rotation.x = Math.PI / 2;
  wheelSpinner.add(rim, rimOut, rimBack, rimBackOut, hub);

  const gondolas: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI * 2) / 8;
    const gx = Math.cos(ang) * 4.2;
    const gy = Math.sin(ang) * 4.2;

    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 4.2, 6),
      makeCelMat(0xfde68a, grad),
    );
    spoke.position.set(gx * 0.5, gy * 0.5, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    wheelSpinner.add(spoke);

    const gGroup = new THREE.Group();
    gGroup.position.set(gx, gy, 0);
    const cabin = makeOutlinedMesh(
      new THREE.BoxGeometry(1.12, 0.9, 1.12),
      makeCelMat(
        i % 2 === 0
          ? theme.architecture.ferrisCabinEvenHex
          : theme.architecture.ferrisCabinOddHex,
        grad,
      ),
      1.1,
      1.12,
      1.1,
      false,
    );
    cabin.position.y = -0.45;
    gGroup.add(cabin);
    wheelSpinner.add(gGroup);
    gondolas.push(gGroup);
  }

  return { group, wheelSpinner, gondolas };
}

export function buildCarouselMesh(
  textures: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): CarouselRig3D {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  group.add(makeContactShadow(textures.contactShadow, 4.2));

  const deck = makeOutlinedMesh(
    new THREE.CylinderGeometry(3.6, 3.9, 0.48, 20),
    makeCelMat(0xa16207, grad),
    1.03,
    1.14,
    1.03,
    false,
  );
  deck.position.y = 0.24;
  deck.receiveShadow = true;
  group.add(deck);

  const spinner = new THREE.Group();
  group.add(spinner);

  const centerPole = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.34, 0.4, 4.3, 12),
    makeCelMat(0xfacc15, grad),
    1.14,
    1.03,
    1.14,
    false,
  );
  centerPole.position.y = 2.4;
  spinner.add(centerPole);

  const canopyMat = new THREE.MeshToonMaterial({
    map: textures.getAwningTexture(theme.architecture.carouselCanopyHex),
    color: 0xffffff,
    gradientMap: grad,
  });
  const canopy = makeOutlinedMesh(
    new THREE.ConeGeometry(3.95, 2.15, 16),
    canopyMat,
    1.04,
    1.06,
    1.04,
  );
  canopy.position.y = 5.1;
  const finial = makeOutlinedMesh(
    new THREE.SphereGeometry(0.42, 12, 12),
    makeCelMat(0xfde047, grad),
    1.18,
    1.18,
    1.18,
    false,
  );
  finial.position.y = 6.28;
  spinner.add(canopy, finial);

  const ponies: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const pGroup = new THREE.Group();
    pGroup.position.set(Math.cos(ang) * 2.4, 1.35, Math.sin(ang) * 2.4);
    pGroup.rotation.y = -ang;

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6),
      makeCelMat(0xfacc15, grad),
    );
    rod.position.y = 1.1;
    const ponyBody = makeOutlinedMesh(
      new THREE.CapsuleGeometry(0.3, 0.66, 6, 8),
      makeCelMat(
        i % 2 === 0
          ? theme.architecture.carouselPonyEvenHex
          : theme.architecture.carouselPonyOddHex,
        grad,
      ),
      1.15,
      1.1,
      1.15,
      false,
    );
    ponyBody.rotation.x = Math.PI / 2;
    pGroup.add(rod, ponyBody);
    spinner.add(pGroup);
    ponies.push(pGroup);
  }

  return { group, spinner, ponies };
}

export function buildForestGateArch(
  rotationY: number,
  textures?: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): THREE.Group {
  const grad = textures?.toonGradient;
  const group = new THREE.Group();
  group.rotation.y = rotationY;

  const woodMat = grad
    ? makeCelMat(theme.architecture.gateWoodHex, grad)
    : makeToonMat(theme.architecture.gateWoodHex, 0.8, 0.02);
  const snowMat = grad
    ? makeCelMat(theme.architecture.roofSnowCapHex, grad)
    : makeToonMat(theme.architecture.roofSnowCapHex, 0.88, 0.0);
  const lanternMat = grad
    ? makeCelMat(0xfde047, grad, 0xfbbf24, 0.65)
    : makeToonMat(0xfde047, 0.2, 0.1, 0xfbbf24, 0.95);
  const greenMat = grad
    ? makeCelMat(theme.architecture.gateWreathHex, grad)
    : makeToonMat(theme.architecture.gateWreathHex, 0.65, 0.05);
  const redMat = grad
    ? makeCelMat(theme.architecture.gateBowHex, grad)
    : makeToonMat(theme.architecture.gateBowHex, 0.6, 0.05);

  const postGeo = new THREE.CylinderGeometry(0.3, 0.36, 3.85, 10);
  const postL = makeOutlinedMesh(postGeo, woodMat, 1.16, 1.03, 1.16);
  postL.position.set(-3.4, 1.92, 0);
  const postR = makeOutlinedMesh(postGeo, woodMat, 1.16, 1.03, 1.16);
  postR.position.set(3.4, 1.92, 0);

  const beam = makeOutlinedMesh(
    new THREE.BoxGeometry(7.9, 0.56, 0.7),
    woodMat,
    1.03,
    1.16,
    1.16,
  );
  beam.position.set(0, 3.92, 0);
  if (theme.architecture.showGateSnowCap) {
    const snowCap = makeOutlinedMesh(
      new THREE.BoxGeometry(8.05, 0.24, 0.78),
      snowMat,
      1.03,
      1.28,
      1.14,
      false,
    );
    snowCap.position.set(0, 4.26, 0);
    group.add(snowCap);
  }

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.14, 8, 16), greenMat);
  wreath.position.set(0, 3.92, 0.38);
  const wreathOut = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.18, 8, 16),
    new THREE.MeshBasicMaterial({ color: theme.inkOutlineHex, side: THREE.BackSide }),
  );
  wreathOut.position.set(0, 3.92, 0.38);
  const bow = makeOutlinedMesh(
    new THREE.BoxGeometry(0.34, 0.2, 0.12),
    redMat,
    1.18,
    1.24,
    1.24,
    false,
  );
  bow.position.set(0, 4.4, 0.44);

  const lanternGeo = new THREE.SphereGeometry(0.34, 10, 10);
  const lanternL = makeOutlinedMesh(lanternGeo, lanternMat, 1.18, 1.18, 1.18, false);
  lanternL.position.set(-2.9, 3.32, 0.38);
  lanternL.userData.nightGlow = 'lanternCore';
  const lanternR = makeOutlinedMesh(lanternGeo, lanternMat, 1.18, 1.18, 1.18, false);
  lanternR.position.set(2.9, 3.32, 0.38);
  lanternR.userData.nightGlow = 'lanternCore';

  group.add(postL, postR, beam, wreath, wreathOut, bow, lanternL, lanternR);
  return group;
}

export function buildFestiveLampPost(
  textures: CartoonTextures,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): THREE.Group {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  group.add(makeContactShadow(textures.contactShadow, 1.4));

  const groundHalo = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 16),
    new THREE.MeshBasicMaterial({
      map: textures.lightGlow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  groundHalo.rotation.x = -Math.PI / 2;
  groundHalo.position.y = 0.02;
  groundHalo.userData.nightGlow = 'lanternHalo';
  group.add(groundHalo);

  const baseMat = makeCelMat(0x1e293b, grad);
  const goldMat = makeCelMat(0xfacc15, grad);
  const base = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.3, 0.44, 0.46, 8),
    baseMat,
    1.14,
    1.12,
    1.14,
  );
  base.position.y = 0.23;
  group.add(base);

  const poleMat = makeCelMat(theme.architecture.lampPostHex, grad);
  const pole = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.13, 0.16, 2.7, 8),
    poleMat,
    1.28,
    1.03,
    1.28,
  );
  pole.position.y = 1.8;
  group.add(pole);

  const whiteMat = makeCelMat(theme.architecture.lampStripeHex, grad);
  for (let r = 0; r < 4; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.045, 6, 12),
      whiteMat,
    );
    ring.rotation.x = Math.PI / 2 + 0.25;
    ring.position.y = 0.8 + r * 0.6;
    group.add(ring);
  }

  // Golden bracket ring at top
  const collar = makeOutlinedMesh(
    new THREE.CylinderGeometry(0.26, 0.2, 0.18, 8),
    goldMat,
    1.18,
    1.22,
    1.18,
    false,
  );
  collar.position.y = 3.22;
  group.add(collar);

  // Cartoon lantern cap
  const cap = makeOutlinedMesh(
    new THREE.ConeGeometry(0.42, 0.38, 6),
    baseMat,
    1.15,
    1.16,
    1.15,
    false,
  );
  cap.position.y = 3.84;
  group.add(cap);

  // Glowing warm lantern core with ink rim
  const core = makeOutlinedMesh(
    new THREE.SphereGeometry(0.25, 10, 10),
    makeCelMat(0xfef08a, grad, 0xfbbf24, 0.75),
    1.18,
    1.18,
    1.18,
    false,
  );
  core.position.y = 3.48;
  core.userData.nightGlow = 'lanternCore';
  group.add(core);

  // Golden top finial
  const finial = makeOutlinedMesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    goldMat,
    1.24,
    1.24,
    1.24,
    false,
  );
  finial.position.y = 4.08;
  group.add(finial);

  return group;
}

export function buildQuestBeaconMesh(textures: CartoonTextures): QuestBeaconRig3D {
  const grad = textures.toonGradient;
  const group = new THREE.Group();
  group.add(makeContactShadow(textures.contactShadow, 2.8));

  // 1. Soft glowing ground disc
  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 24),
    new THREE.MeshBasicMaterial({
      map: textures.lightGlow,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  groundDisc.rotation.x = -Math.PI / 2;
  groundDisc.position.y = 0.02;
  group.add(groundDisc);

  // 2. Crisp Cartoon Shockwave Target Ring (no additive sci-fi beam)
  const pulseRing = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonShockwave,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.04;
  group.add(pulseRing);

  // 3. Secondary Crisp Cartoon Inner Halo Ring on ground
  const beamGeo = new THREE.RingGeometry(0.65, 0.9, 24);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.rotation.x = -Math.PI / 2;
  beamMesh.position.y = 0.05;
  group.add(beamMesh);

  // 4. Floating 3D Star & Holiday Compass Emblem with #091512 Comic Outline
  const starEmblem = new THREE.Group();
  starEmblem.position.y = 4.6;

  const starCoreGeo = new THREE.OctahedronGeometry(0.62, 0);
  const starCore = new THREE.Mesh(
    starCoreGeo,
    makeCelMat(0xfde047, grad, 0xfbbf24, 0.2),
  );
  starEmblem.add(starCore, addInkOutline(starCoreGeo, 1.2));

  const starRingGeo = new THREE.TorusGeometry(0.95, 0.09, 8, 20);
  const starRing = new THREE.Mesh(
    starRingGeo,
    makeCelMat(0xf59e0b, grad),
  );
  starRing.rotation.x = Math.PI / 2;
  const starRingOut = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.13, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0x091512, side: THREE.BackSide }),
  );
  starRingOut.rotation.x = Math.PI / 2;
  starEmblem.add(starRing, starRingOut);

  // Floating downwards cartoon guide arrow
  const arrowGeo = new THREE.ConeGeometry(0.38, 0.72, 8);
  const arrow = new THREE.Mesh(
    arrowGeo,
    makeCelMat(0xef4444, grad),
  );
  arrow.rotation.x = Math.PI;
  arrow.position.y = -0.95;
  const arrowOut = addInkOutline(arrowGeo, 1.22);
  arrowOut.rotation.x = Math.PI;
  arrowOut.position.y = -0.95;
  starEmblem.add(arrow, arrowOut);

  group.add(starEmblem);

  return { group, beamMesh, pulseRing, starEmblem };
}

export interface SkillVfxRig3D {
  group: THREE.Group;
  ring: THREE.Mesh;
  slashArc: THREE.Mesh;
  frostBolt: THREE.Group;
  starBolt: THREE.Group;
  novaRingChunks: THREE.Group;
  healAura: THREE.Group;
  healCrosses: THREE.Group[];
  impactBurst: THREE.Mesh;
  trailPuffs: THREE.Mesh[];
}

function createStarShapeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  const outer = 0.48;
  const inner = 0.22;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

export function buildSkillVfxRig(textures: CartoonTextures): SkillVfxRig3D {
  const group = new THREE.Group();

  // 1. Crisp Comic Shockwave Ground Ring (Brawl Stars AoE indicator — no additive neon)
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonShockwave,
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  group.add(ring);

  // 2. Bold Comic Crescent Slash (Frappe Boréale — crisp #091512 ink outline)
  const slashArc = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonSlash,
      color: 0xfde047,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    }),
  );
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.visible = false;
  group.add(slashArc);

  // 3. Chunky Cartoon Frost Crystal / Snowball (Éclair de Givre) with dark ink outline
  const frostBolt = new THREE.Group();
  frostBolt.visible = false;
  const crystalGeo = new THREE.OctahedronGeometry(0.48, 0);
  const iceCrystal = new THREE.Mesh(crystalGeo, makeToonMat(0x38bdf8, 0.35, 0.1));
  const iceOutline = addInkOutline(crystalGeo, 1.22);
  const snowBallGeo = new THREE.SphereGeometry(0.32, 10, 10);
  const snowCore = new THREE.Mesh(snowBallGeo, makeToonMat(0xf8fafc, 0.8, 0.0));
  frostBolt.add(iceCrystal, iceOutline, snowCore);
  group.add(frostBolt);

  // 4. Chunky 3D 5-Pointed Golden Holiday Star (Tir d'Étoile) with dark ink outline
  const starBolt = new THREE.Group();
  starBolt.visible = false;
  const starGeo = createStarShapeGeometry();
  const starMesh = new THREE.Mesh(starGeo, makeToonMat(0xfde047, 0.35, 0.2));
  const starOutline = addInkOutline(starGeo, 1.2);
  starBolt.add(starMesh, starOutline);
  group.add(starBolt);

  // 5. Radial Chunky Cartoon Nova Projectiles (8 bouncing holiday snowballs/stars, replaces sci-fi beam!)
  const novaRingChunks = new THREE.Group();
  novaRingChunks.visible = false;
  const chunkGeo = new THREE.SphereGeometry(0.36, 10, 8);
  const chunkOutlineGeo = chunkGeo;
  const chunkMat = makeToonMat(0xfde047, 0.4, 0.1);
  for (let i = 0; i < 8; i++) {
    const chunkGroup = new THREE.Group();
    const ball = new THREE.Mesh(chunkGeo, chunkMat);
    const out = addInkOutline(chunkOutlineGeo, 1.24);
    chunkGroup.add(ball, out);
    novaRingChunks.add(chunkGroup);
  }
  group.add(novaRingChunks);

  // 6. Cartoon Healing Aura (crisp painted emerald ring + chunky 3D green crosses with ink outline)
  const healAura = new THREE.Group();
  healAura.visible = false;
  const healFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonShockwave,
      color: 0x10b981,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  healFloor.rotation.x = -Math.PI / 2;
  healFloor.position.y = 0.05;
  healAura.add(healFloor);

  const healCrosses: THREE.Group[] = [];
  const vBarGeo = new THREE.BoxGeometry(0.14, 0.44, 0.14);
  const hBarGeo = new THREE.BoxGeometry(0.44, 0.14, 0.14);
  const crossMat = makeToonMat(0x34d399, 0.45, 0.05);
  for (let c = 0; c < 4; c++) {
    const crossGroup = new THREE.Group();
    const ang = (c * Math.PI) / 2;
    crossGroup.position.set(Math.cos(ang) * 0.95, 0.8, Math.sin(ang) * 0.95);
    const vBar = new THREE.Mesh(vBarGeo, crossMat);
    const vOut = addInkOutline(vBarGeo, 1.28);
    const hBar = new THREE.Mesh(hBarGeo, crossMat);
    const hOut = addInkOutline(hBarGeo, 1.28);
    crossGroup.add(vBar, vOut, hBar, hOut);
    healAura.add(crossGroup);
    healCrosses.push(crossGroup);
  }
  group.add(healAura);

  // 7. Comic-Book Starburst Impact ("BAM!" sprite billboard with #091512 ink outline)
  const impactBurst = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({
      map: textures.cartoonBurst,
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  impactBurst.visible = false;
  group.add(impactBurst);

  // 8. Chunky Snow Puff Trail behind projectiles (3 solid cartoon puffs)
  const trailPuffs: THREE.Mesh[] = [];
  const puffGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const puffMat = makeToonMat(0xf8fafc, 0.85, 0.0);
  for (let p = 0; p < 3; p++) {
    const puff = new THREE.Mesh(puffGeo, puffMat);
    puff.visible = false;
    group.add(puff);
    trailPuffs.push(puff);
  }

  return {
    group,
    ring,
    slashArc,
    frostBolt,
    starBolt,
    novaRingChunks,
    healAura,
    healCrosses,
    impactBurst,
    trailPuffs,
  };
}

export function applyHeroSkillAnimation(
  rig: HeroRig3D,
  heroClass: HeroClass,
  stride: number,
  hop: number,
  squash: number,
  skillType: 0 | 1 | 2 | 3,
  skillProgress: number,
) {
  if (skillType === 0 || skillProgress >= 1) {
    rig.bodyGroup.position.set(0, hop, 0);
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.scale.set(1 + squash, 1 - squash, 1 + squash);
    rig.leftLeg.rotation.x = stride * 0.65;
    rig.rightLeg.rotation.x = -stride * 0.65;
    rig.leftArm.rotation.set(-stride * 0.55, 0, 0);
    rig.rightArm.rotation.set(stride * 0.55, 0, 0);
    rig.rightArm.position.z = 0;
    rig.weaponPivot.rotation.set(0, 0, 0);
    return;
  }

  const t = Math.max(0, Math.min(1, skillProgress));

  if (skillType === 1) {
    // === SKILL 1: CLASS SPECIFIC PRIMARY ATTACK ===
    if (heroClass === 'paladin') {
      // Big overhead downward slash
      if (t < 0.3) {
        const f = t / 0.3;
        rig.bodyGroup.rotation.y = -0.5 * f;
        rig.bodyGroup.rotation.x = -0.15 * f;
        rig.bodyGroup.position.y = hop + 0.15 * f;
        rig.rightArm.rotation.x = -1.2 - 1.4 * f;
        rig.rightArm.rotation.z = 0.4 * f;
        rig.weaponPivot.rotation.x = 0.8 * f;
        rig.leftArm.rotation.x = 0.4 * f;
      } else {
        const f = (t - 0.3) / 0.7;
        const pwr = 1 - f;
        rig.bodyGroup.rotation.y = -0.5 + 0.85 * Math.sin(f * Math.PI * 0.75);
        rig.bodyGroup.rotation.x = 0.3 * pwr;
        rig.bodyGroup.position.z = 0.35 * Math.sin(f * Math.PI);
        rig.bodyGroup.position.y = hop;
        rig.bodyGroup.scale.set(1 + 0.2 * pwr, 1 - 0.2 * pwr, 1 + 0.2 * pwr);
        rig.rightArm.rotation.x = -2.6 + 3.8 * Math.sin(f * Math.PI * 0.65);
        rig.rightArm.rotation.z = -0.25 * pwr;
        rig.weaponPivot.rotation.x = -1.4 * pwr;
        rig.leftArm.rotation.x = 0.6 * (1 - f);
      }
    } else if (heroClass === 'mage') {
      // Staff thrust & frost energy discharge
      if (t < 0.28) {
        const f = t / 0.28;
        rig.bodyGroup.rotation.x = -0.22 * f;
        rig.rightArm.rotation.x = -0.7 * f;
        rig.weaponPivot.rotation.x = -0.6 * f;
        rig.leftArm.rotation.x = -1.3 * f;
        rig.leftArm.rotation.z = -0.5 * f;
      } else {
        const f = (t - 0.28) / 0.72;
        const thrust = Math.sin(f * Math.PI);
        rig.bodyGroup.rotation.x = 0.28 * thrust;
        rig.bodyGroup.position.z = 0.3 * thrust;
        rig.rightArm.rotation.x = -1.9 * Math.sin(f * Math.PI * 0.75);
        rig.weaponPivot.rotation.x = 1.25 * thrust;
        rig.leftArm.rotation.x = -0.5 * (1 - f);
      }
    } else {
      // Rôdeur: bow draw & rapid arrow snap
      if (t < 0.35) {
        const f = t / 0.35;
        rig.bodyGroup.rotation.y = 0.65 * f;
        rig.leftArm.rotation.x = -1.55 * f;
        rig.leftArm.rotation.y = 0.45 * f;
        rig.rightArm.rotation.x = -1.4 * f;
        rig.rightArm.position.z = -0.2 * f;
      } else {
        const f = (t - 0.35) / 0.65;
        const recoil = Math.sin(f * Math.PI);
        rig.bodyGroup.rotation.y = 0.65 * (1 - f);
        rig.leftArm.rotation.x = -1.55 + 0.4 * recoil;
        rig.rightArm.rotation.x = -0.85 * (1 - f);
        rig.rightArm.position.z = 0.18 * recoil;
      }
    }
  } else if (skillType === 2) {
    // === SKILL 2: NOVA / AOE LEAP & IMPACT ===
    if (t < 0.32) {
      const f = t / 0.32;
      rig.bodyGroup.position.y = hop + 0.75 * f;
      rig.bodyGroup.rotation.x = -0.28 * f;
      rig.bodyGroup.scale.set(0.85, 1.3, 0.85);
      rig.leftArm.rotation.x = -2.2 * f;
      rig.leftArm.rotation.z = -0.7 * f;
      rig.rightArm.rotation.x = -2.2 * f;
      rig.rightArm.rotation.z = 0.7 * f;
      rig.weaponPivot.rotation.x = 0.9 * f;
    } else {
      const f = (t - 0.32) / 0.68;
      const squashP = Math.sin(f * Math.PI);
      rig.bodyGroup.position.y = hop;
      rig.bodyGroup.scale.set(1 + 0.38 * squashP, 1 - 0.38 * squashP, 1 + 0.38 * squashP);
      rig.leftArm.rotation.x = -0.7 * (1 - f);
      rig.rightArm.rotation.x = -0.7 * (1 - f);
      rig.weaponPivot.rotation.x = 0.25 * (1 - f);
    }
  } else if (skillType === 3) {
    // === SKILL 3: HEAL / HOLIDAY BLESSING ===
    const pulse = Math.sin(t * Math.PI);
    rig.bodyGroup.position.y = hop + 0.28 * pulse;
    rig.bodyGroup.scale.set(1 + 0.15 * pulse, 1 + 0.2 * pulse, 1 + 0.15 * pulse);
    rig.rightArm.rotation.x = -2.9 * pulse;
    rig.rightArm.rotation.z = 0.15 * pulse;
    rig.weaponPivot.rotation.x = 0.7 * pulse;
    rig.leftArm.rotation.x = -1.3 * pulse;
    rig.leftArm.rotation.z = 0.5 * pulse;
  }
}
