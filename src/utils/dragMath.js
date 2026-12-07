import * as THREE from "three";

// Reused temporary vectors (avoids creating new objects on every mouse move).
const _normal = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();

// Called once when the mouse goes down on a part.
// `point` is where the ray hit the part (world space).
export function beginDrag(mesh, camera, point) {
  mesh.parent.updateWorldMatrix(true, false);
  camera.getWorldDirection(_normal);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(_normal, point);
  mesh.getWorldPosition(_worldPos);
  const offset = _worldPos.clone().sub(point);
  return { mesh, plane, offset };
}

// Called on every mouse move while dragging. `ray` is the pointer ray (world space).
export function dragTo(drag, ray) {
  if (!ray.intersectPlane(drag.plane, _hitPoint)) return;
  _hitPoint.add(drag.offset);
  drag.mesh.parent.worldToLocal(_hitPoint);
  drag.mesh.position.copy(_hitPoint);
}
