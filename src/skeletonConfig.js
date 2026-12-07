import * as THREE from "three";

// The nine parts, named exactly as in skeleton_split.glb.
export const PART_IDS = [
  "skull_head",
  "ribcage_spine",
  "pelvis",
  "left_arm",
  "left_hand",
  "right_arm",
  "right_hand",
  "left_leg",
  "right_leg",
];

// A part's home is position (0, 0, 0) in the skeleton group's local space.
export const HOME = new THREE.Vector3(0, 0, 0);
export const SNAP_DISTANCE = 0.15; // release closer than this to home = snap back
export const FRONT = new THREE.Vector3(0, 0, 1); // the direction the skeleton faces
// Task 11: how far the camera stands from a part (and its info card) when focusing.
export const FIT_MARGIN = 1.25; // 1.25 = leave 25% empty space around the part and its card
export const MIN_DISTANCE = 1.5; // never come closer than this
export const MAX_DISTANCE = 9; // never go further than this
