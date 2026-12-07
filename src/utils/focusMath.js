import * as THREE from "three";
import { FIT_MARGIN, MIN_DISTANCE, MAX_DISTANCE } from "../skeletonConfig.js";

const _size = new THREE.Vector3();

export function getFocusPoint(mesh, target, sideShift = 0) {
  const geometry = mesh.geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  geometry.boundingBox.getCenter(target); // centre of the part, in its own space
  target.x += sideShift; // move toward the card
  mesh.updateWorldMatrix(true, false);
  return mesh.localToWorld(target); // convert to world space
}
// How far the camera must be so the part AND its info card fit on screen.
// `card` is { width, height, gap } in the skeleton's own units.
export function getFitDistance(mesh, camera, card) {
  const geometry = mesh.geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  geometry.boundingBox.getSize(_size);

  const s = mesh.parent.scale.x; // the group's scale (2.5)
  const height = Math.max(_size.y, card.height) * s;
  const width = (_size.x + card.gap + card.width) * s;

  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const forHeight = ((height / 2) * FIT_MARGIN) / tanHalf;
  const forWidth = ((width / 2) * FIT_MARGIN) / (tanHalf * camera.aspect);

  return THREE.MathUtils.clamp(
    Math.max(forHeight, forWidth),
    MIN_DISTANCE,
    MAX_DISTANCE,
  );
}
