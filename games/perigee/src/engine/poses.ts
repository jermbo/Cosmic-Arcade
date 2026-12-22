/** The poses of the hero, as joint angles. */
import type { Pose } from './figure.ts';

const forwardSwing = (phase: number) => Math.max(0, Math.cos(phase));

export const running = (phase: number, acrossSpeed: number): Pose => ({
	body: [-0.06, 0, -acrossSpeed * 0.012],
	spine: [-0.2, Math.sin(phase) * 0.2, 0],
	head: 0.16,
	hipLeft: Math.sin(phase) * 0.92 + 0.22,
	kneeLeft: -(0.22 + forwardSwing(phase) * 1.5),
	hipRight: -Math.sin(phase) * 0.92 + 0.22,
	kneeRight: -(0.22 + forwardSwing(phase + Math.PI) * 1.5),
	shoulderLeft: [-Math.sin(phase) * 0.95, 0, -0.14],
	elbowLeft: 1.45,
	shoulderRight: [Math.sin(phase) * 0.95, 0, 0.14],
	elbowRight: 1.45,
});

export const leaping: Pose = {
	body: -0.1, spine: -0.18, head: 0.1, lift: 0.95,
	hipLeft: 1.35, kneeLeft: -1.5, hipRight: -0.35, kneeRight: -0.8,
	shoulderLeft: [-0.7, 0, -0.75], elbowLeft: 0.7, shoulderRight: [1.3, 0, 0.6], elbowRight: 0.8,
};

export const sliding: Pose = {
	body: [1.12, 0, 0.12], spine: -0.35, head: -0.6, lift: 0.3,
	hipLeft: 0.42, kneeLeft: -0.12, hipRight: 1.0, kneeRight: -1.45,
	shoulderLeft: [-0.7, 0, -0.7], elbowLeft: 0.3, shoulderRight: [0.8, 0, 0.5], elbowRight: 0.9,
};

/** Arms back, chest first: how the hero flies in a surge. */
export const flying: Pose = {
	body: [-1.05, 0, 0], spine: 0.1, head: 0.75, lift: 0.95,
	hipLeft: -0.12, kneeLeft: -0.2, hipRight: 0.1, kneeRight: -0.45,
	shoulderLeft: [-0.35, 0, -0.32], elbowLeft: 0.1, shoulderRight: [-0.35, 0, 0.32], elbowRight: 0.1,
};

export const surfing = (seconds: number, acrossSpeed: number): Pose => {
	const sway = Math.sin(seconds * 2.1) * 0.05;
	return {
		body: [0, -1.15, 0], spine: [-0.42, 0.45, sway - acrossSpeed * 0.018], head: [0.2, 0.62, 0],
		hipLeft: [0.72, 0, -0.5], kneeLeft: -1.0, hipRight: [0.72, 0, 0.5], kneeRight: -1.0,
		shoulderLeft: [0.15, 0, -1.15 + sway * 2], elbowLeft: 0.5, shoulderRight: [0.15, 0, 1.1 + sway * 2], elbowRight: 0.55,
	};
};

export const surfTuck: Pose = {
	body: [0, -1.15, 0], spine: [-1.05, 0.4, 0], head: [0.7, 0.5, 0],
	hipLeft: [1.75, 0, -0.45], kneeLeft: -2.35, hipRight: [1.75, 0, 0.45], kneeRight: -2.35,
	shoulderLeft: [0.9, 0, -0.6], elbowLeft: 0.9, shoulderRight: [-0.5, 0, 0.6], elbowRight: 0.3,
};

export const surfAir: Pose = {
	body: [0.1, -1.15, 0], spine: [-0.6, 0.4, 0], head: [0.3, 0.6, 0],
	hipLeft: [1.25, 0, -0.45], kneeLeft: -1.75, hipRight: [1.25, 0, 0.45], kneeRight: -1.75,
	shoulderLeft: [0.3, 0, -1.9], elbowLeft: 0.3, shoulderRight: [0.9, 0, 0.3], elbowRight: 0.5,
};

/** Arms wide and knees soft, for a rail. */
export const surfGrind = (seconds: number): Pose => ({
	...surfing(seconds, 0),
	body: [0, -1.5, 0], spine: [-0.3, 0.6, Math.sin(seconds * 9) * 0.08],
	shoulderLeft: [0, 0, -1.55 + Math.sin(seconds * 8) * 0.12], shoulderRight: [0, 0, 1.55 + Math.sin(seconds * 8) * 0.12],
});

export const falling = (seconds: number): Pose => ({
	body: [-0.8, 0, seconds * 2], spine: 0.3, head: 0.3, lift: 0.95,
	hipLeft: 0.8, kneeLeft: -0.9, hipRight: -0.4, kneeRight: -0.6,
	shoulderLeft: [1.5, 0, -1.4], elbowLeft: 0.4, shoulderRight: [1.0, 0, 1.5], elbowRight: 0.4,
});
