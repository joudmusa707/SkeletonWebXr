import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { beginDrag, dragTo } from "../utils/dragMath.js";

// Reused objects (no new objects on every mouse move).
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

// Drag a part with the pointer (mouse or VR controller).
//   onGrab(mesh)            called when a drag starts
//   onRelease(mesh, id)     called when it ends
// Returns the id being dragged and the pointer handlers to spread on each part's <mesh>.
//
// On a normal screen the drag follows the MOUSE directly (window listeners), so it
// does not depend on the event system. In VR it follows the controller ray (e.ray).
export function usePartDrag({ onGrab, onRelease }) {
  const controls = useThree((state) => state.controls);
  const get = useThree((state) => state.get);
  const inXR = useXR((s) => s.mode) != null;
  const dragRef = useRef(null); // data for the drag in progress
  const [draggingId, setDraggingId] = useState(null);

  // In VR the orbit controls must stay off, so never switch them back on there.
  function setOrbit(enabled) {
    if (controls) controls.enabled = enabled && !inXR;
  }

  // The mouse position on screen -> a ray into the 3D scene.
  function mouseRay(clientX, clientY) {
    const { camera, gl } = get();
    const rect = gl.domElement.getBoundingClientRect();
    _ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    _raycaster.setFromCamera(_ndc, camera);
    return _raycaster.ray;
  }

  function startDrag(e) {
    e.stopPropagation();

    if (dragRef.current) return;
    if (e.pointerTyper === "touch") return;
    const mesh = e.eventObject;
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch (err) {
      console.warn("Failed to set pointer capture", err);
    }
    // Controller events may not carry a camera, so fall back to the scene's camera.
    const camera = inXR ? (e.camera ?? get().camera) : get().camera;
    const drag = {
      id: mesh.name,
      pointerId: e.pointerId,
      target: e.target,
      screen: !inXR, // true = follow the mouse, false = follow the VR ray
      cleanup: null,
      ...beginDrag(mesh, camera, e.point),
    };
    dragRef.current = drag;

    if (drag.screen) {
      const onMove = (ev) => dragTo(drag, mouseRay(ev.clientX, ev.clientY));
      const onUp = () => endDrag();
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      drag.cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };
    }

    setOrbit(false);
    setDraggingId(mesh.name);
    onGrab?.(mesh);
  }

  // VR only: follow the controller ray.
  function moveDrag(e) {
    const drag = dragRef.current;
    if (!drag || drag.screen || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragTo(drag, e.ray); // e.ray stays current while captured (e.point does not)
  }

  // Safe to call more than once (pointer up, cancel and lost-capture can all fire).
  function endDrag(e) {
    const drag = dragRef.current;
    if (!drag) return;
    // In VR, ignore events that belong to another controller.
    if (!drag.screen && e && drag.pointerId !== e.pointerId) return;
    dragRef.current = null; // clear first, so the other end-events do nothing
    drag.cleanup?.();
    setDraggingId(null);
    setOrbit(true);
    onRelease?.(drag.mesh, drag.id);
    try {
      drag.target.releasePointerCapture(drag.pointerId);
    } catch (err) {
      console.warn("Failed to release pointer capture", err);
    }
  }
  // Stop a drag WITHOUT treating it as a release (used when the server refuses my grab).
  function cancelDrag(id) {
    const drag = dragRef.current;
    if (!drag || (id && drag.id !== id)) return;
    dragRef.current = null;
    drag.cleanup?.();
    setDraggingId(null);
    setOrbit(true);
    try {
      drag.target.releasePointerCapture(drag.pointerId);
    } catch (err) {
      console.warn("Failed to release pointer capture", err);
    }
  }

  // If the component goes away mid-drag, remove the window listeners.
  useEffect(() => {
    return () => dragRef.current?.cleanup?.();
  }, []);

  const handlers = {
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: endDrag,
  };

  return { draggingId, handlers, cancelDrag };
}
