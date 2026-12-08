import assert from 'node:assert/strict';
import test from 'node:test';
import { STARTER_PROGRAMS } from '../data/starterPrograms';
import {
  createInitialPlayerState,
  createParkWorld,
  findClickedInteractable,
  findNearestInteractable,
  INTERACT_DISTANCE,
  PARK_OFFSET_X,
  PARK_OFFSET_Y,
  PLAYER_RADIUS,
  resolveObstacles,
  stepPlayerMovement,
} from './parkWorld';

test('createParkWorld populates service chalets, merchant, rides, and all program attractions', () => {
  const world = createParkWorld(STARTER_PROGRAMS);
  assert.ok(world.interactables.some((i) => i.kind === 'workshop'));
  assert.ok(world.interactables.some((i) => i.kind === 'merchant'));
  assert.ok(world.interactables.some((i) => i.kind === 'ferris-wheel'));
  assert.ok(world.interactables.some((i) => i.kind === 'carousel'));
  assert.ok(world.interactables.some((i) => i.kind === 'sapin'));

  const programStands = world.interactables.filter((i) => i.kind === 'program');
  assert.equal(programStands.length, STARTER_PROGRAMS.length);
});

test('stepPlayerMovement moves smoothly and clamps large dt spikes', () => {
  const world = createParkWorld(STARTER_PROGRAMS);
  const start = createInitialPlayerState();
  const res = stepPlayerMovement(
    start,
    { up: false, down: false, left: false, right: true },
    2.5,
    world.obstacles,
  );
  assert.ok(res.player.x > start.x);
  assert.ok(res.player.x - start.x <= 265 * 0.05 + 0.01);
  assert.equal(res.player.facing, 'right');
});

test('resolveObstacles prevents player from entering the central Grand Sapin or leaving bounds', () => {
  const world = createParkWorld(STARTER_PROGRAMS);
  const cx = 1100 + PARK_OFFSET_X;
  const cy = 740 + PARK_OFFSET_Y;
  const pushedOut = resolveObstacles(cx, cy, PLAYER_RADIUS, world.obstacles);
  const distFromCenter = Math.hypot(pushedOut.x - cx, pushedOut.y - cy);
  assert.ok(distFromCenter >= 52 + PLAYER_RADIUS - 0.5);

  const clamped = resolveObstacles(-500, 5000, PLAYER_RADIUS, world.obstacles);
  assert.ok(clamped.x >= PLAYER_RADIUS + 36);
  assert.ok(clamped.y <= world.height - PLAYER_RADIUS - 36);
});

test('findNearestInteractable picks the closest attraction within interaction range', () => {
  const world = createParkWorld(STARTER_PROGRAMS);
  const workshop = world.interactables.find((i) => i.id === 'chalet-workshop');
  assert.ok(workshop);

  const near = findNearestInteractable(
    { x: workshop.interactX + 12, y: workshop.interactY + 12 },
    world.interactables,
    INTERACT_DISTANCE,
  );
  assert.equal(near?.id, workshop.id);

  const far = findNearestInteractable(world.spawn, world.interactables, 40);
  assert.equal(far, null);
});

test('findClickedInteractable hits program booth bounds accurately', () => {
  const world = createParkWorld(STARTER_PROGRAMS);
  const firstProg = world.interactables.find((i) => i.kind === 'program');
  assert.ok(firstProg);

  const clicked = findClickedInteractable(
    { x: firstProg.x, y: firstProg.y },
    world.interactables,
  );
  assert.equal(clicked?.id, firstProg.id);
});
