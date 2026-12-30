// The camera: what the player holds or turns around must stay under the pointer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Plane, Vector3 } from 'three';
import type { Ray } from 'three';
import { CameraRig, CORNER, STRAIGHT_DOWN } from '../src/scene/camera-rig.ts';

const FLOOR = new Plane(new Vector3(0, 1, 0), 0);
/** A wall that looks to the front, from x -5 to 5 and 20 high. */
const WALL = new Plane(new Vector3(0, 0, 1), 0);

function wallHit(ray: Ray) {
	const point = ray.intersectPlane(WALL, new Vector3());
	return point && Math.abs(point.x) <= 5 && point.y >= 0 && point.y <= 20 ? { point, isWall: true } : null;
}

function newRig(hasWall = false) {
	const camera = new PerspectiveCamera(38, 1.6, 0.2, 700);
	const rig = new CameraRig(camera, {
		hit: (ray) => {
			const point = ray.intersectPlane(FLOOR, new Vector3());
			return (hasWall && wallHit(ray)) || (point && point.length() < 60 ? { point, isWall: false } : null);
		},
		middle: () => new Vector3(0, 3, 0),
		groundAt: () => 0,
		farthest: () => 200,
	});
	rig.view = { position: new Vector3(20, 18, 28), ...CORNER };
	return { rig, camera };
}

const near = (a: number, b: number, room = 1e-6) => assert.ok(Math.abs(a - b) <= room, `${a} is not ${b}`);
function isOnScreenAt(camera: PerspectiveCamera, point: Vector3, x: number, y: number) {
	const at = point.clone().project(camera);
	near(at.x, x);
	near(at.y, y);
}
function finish(rig: CameraRig) {
	for (let frame = 0; frame < 300; frame++) if (!rig.step(1 / 60)) return;
	assert.fail('the camera never stops');
}

test('it turns around the point under the pointer, and that point stays there', () => {
	const { rig, camera } = newRig();
	const { point } = rig.targetAt({ x: 0.5, y: -0.4 });
	const away = camera.position.distanceTo(point);
	rig.turn(point, 0.7, -0.2);
	isOnScreenAt(camera, point, 0.5, -0.4);
	near(camera.position.distanceTo(point), away);
	near(rig.view.yaw, CORNER.yaw + 0.7);
});

test('a drag takes the ground along, and stays at the same height', () => {
	const { rig, camera } = newRig();
	const { point } = rig.targetAt({ x: 0.2, y: -0.3 });
	const { y } = camera.position;
	rig.grab({ x: 0.2, y: -0.3 });
	rig.dragTo({ x: -0.5, y: -0.7 });
	isOnScreenAt(camera, point, -0.5, -0.7);
	near(camera.position.y, y);
});

test('a drag on a wall also goes up and down', () => {
	const { rig, camera } = newRig(true);
	rig.view = { position: new Vector3(0, 10, 25), yaw: 0, pitch: -0.1 };
	const { point, isWall } = rig.targetAt({ x: 0, y: 0 });
	assert.ok(isWall);
	rig.grab({ x: 0, y: 0 });
	rig.dragTo({ x: 0.1, y: -0.4 });
	isOnScreenAt(camera, point, 0.1, -0.4);
	assert.ok(camera.position.y > 11);
	near(camera.position.z, 25);
});

test('a drag to the horizon does not throw the camera away', () => {
	const { rig, camera } = newRig();
	const start = camera.position.clone();
	rig.grab({ x: 0, y: -0.8 });
	for (let y = -0.8; y <= 1; y += 0.05) rig.dragTo({ x: 0, y });
	assert.ok(camera.position.distanceTo(start) < 160);
	assert.ok(camera.position.y >= 0.5);
});

test('the wheel comes closer to what is under the pointer, and goes back the same way', () => {
	const { rig, camera } = newRig();
	const at = { x: -0.4, y: -0.2 };
	const start = camera.position.clone();
	const { point } = rig.targetAt(at);
	const away = start.distanceTo(point);
	rig.zoomAt(at, -0.5);
	finish(rig);
	isOnScreenAt(camera, point, at.x, at.y);
	near(camera.position.distanceTo(point), away * Math.exp(-0.5), 0.02);
	rig.zoomAt({ ...at }, 0.5);
	finish(rig);
	near(camera.position.distanceTo(start), 0, 0.05);
});

test('the wheel goes on through a wall', () => {
	const { rig, camera } = newRig(true);
	rig.view = { position: new Vector3(0, 10, 25), yaw: 0, pitch: 0 };
	for (let turn = 0; turn < 40; turn++) {
		rig.zoomAt({ x: 0, y: 0 }, -0.3);
		finish(rig);
	}
	assert.ok(camera.position.z < -1);
});

test('two fingers move, zoom and turn, and the place between them stays there', () => {
	const { rig, camera } = newRig();
	const { point } = rig.targetAt({ x: 0, y: -0.2 });
	const away = camera.position.distanceTo(point);
	rig.grab({ x: 0, y: -0.2 });
	rig.pinchTo({ x: 0.2, y: -0.1 }, 1.5, 0.3);
	isOnScreenAt(camera, point, 0.2, -0.1);
	near(rig.view.yaw, CORNER.yaw + 0.3);
	assert.ok(camera.position.distanceTo(point) < away);
});

test('the keys fly forward and up, and it stops after the last key', () => {
	const { rig, camera } = newRig();
	rig.view = { position: new Vector3(0, 10, 30), yaw: 0, pitch: -0.4 };
	rig.fly(0, 0, 1, false);
	for (let frame = 0; frame < 30; frame++) assert.ok(rig.step(1 / 60));
	assert.ok(camera.position.z < 28);
	near(camera.position.y, 10);
	rig.fly(0, 1, 0, false);
	for (let frame = 0; frame < 30; frame++) rig.step(1 / 60);
	assert.ok(camera.position.y > 12);
	rig.fly(0, 0, 0, false);
	finish(rig);
});

test('it never goes under the ground', () => {
	const { rig, camera } = newRig();
	rig.turn(new Vector3(0, 0, 0), 0, 2);
	assert.ok(camera.position.y >= 0.5);
	rig.fly(0, -1, 0, true);
	for (let frame = 0; frame < 200; frame++) rig.step(1 / 60);
	near(camera.position.y, 0.5);
});

test('from above and back, and eight steps make a full turn', () => {
	const { rig } = newRig();
	rig.lookFromAbove(true);
	finish(rig);
	near(rig.view.pitch, STRAIGHT_DOWN);
	assert.ok(rig.isFromAbove);
	rig.lookFromAbove(false);
	finish(rig);
	near(rig.view.pitch, CORNER.pitch);
	// The first step goes to one of the eight sides and corners.
	rig.turnStep(1);
	finish(rig);
	const { yaw } = rig.view;
	near((yaw / (Math.PI / 4)) % 1, 0);
	for (let step = 0; step < 8; step++) {
		rig.turnStep(1);
		finish(rig);
	}
	near(rig.view.yaw - yaw, Math.PI * 2);
});

test('the eyes of the player look around from one place', () => {
	const { rig, camera } = newRig();
	rig.isStanding = true;
	rig.view = { position: new Vector3(1, 1.6, 2), yaw: 0, pitch: 0 };
	rig.lookAround(0.5, 0.4);
	rig.zoomAt({ x: 0, y: 0 }, -1);
	rig.fly(1, 1, 1, true);
	rig.grab({ x: 0, y: 0 });
	rig.dragTo({ x: 0.5, y: 0.5 });
	rig.step(0.5);
	near(camera.position.distanceTo(new Vector3(1, 1.6, 2)), 0);
	near(rig.view.yaw, 0.5);
});
