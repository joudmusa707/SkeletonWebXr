import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getFocusPoint, getFitDistance } from "../utils/focusMath.js";
import { FRONT } from "../skeletonConfig.js";

const _center = new THREE.Vector3();
const _dest = new THREE.Vector3();

// Moves the orbit camera for you.
//   focusOn(id)      glide to a part, far enough back to fit the part and its card.
//                    The first call also saves the camera's current view.
//   returnToStart()  glide back to that saved view (does nothing if none is saved)
//   cancelFocus()    stop whatever the camera is doing
// It also stops by itself when the user orbits, pans or zooms.
export function useCameraFocus({ meshesRef, sideShift = 0, cardSize }) {
  const controls = useThree((state) => state.controls);
  const camera = useThree((state) => state.camera);

  const focusRef = useRef(null); // { id, distance } of the part to look at, or null
  const savedViewRef = useRef(null); // { position, target } from before the first focus
  const returnRef = useRef(false); // true while flying back to the saved view

  // Glide to the focused part.
  useFrame((state, delta) => {
    const focus = focusRef.current;
    const orbit = state.controls;
    const mesh = focus && meshesRef.current[focus.id];
    if (!mesh || !orbit) return;

    getFocusPoint(mesh, _center, sideShift);
    _dest.copy(_center).addScaledVector(FRONT, focus.distance);

    const k = 1 - Math.exp(-4 * delta);
    orbit.target.lerp(_center, k);
    state.camera.position.lerp(_dest, k);
    orbit.update();

    if (
      orbit.target.distanceTo(_center) < 0.01 &&
      state.camera.position.distanceTo(_dest) < 0.01
    ) {
      focusRef.current = null; // arrived
    }
  });

  // Glide back to the saved view.
  useFrame((state, delta) => {
    if (!returnRef.current) return;
    const orbit = state.controls;
    const saved = savedViewRef.current;
    if (!orbit || !saved) {
      returnRef.current = false;
      return;
    }

    const k = 1 - Math.exp(-3 * delta);
    orbit.target.lerp(saved.target, k);
    state.camera.position.lerp(saved.position, k);
    orbit.update();

    if (
      orbit.target.distanceTo(saved.target) < 0.01 &&
      state.camera.position.distanceTo(saved.position) < 0.01
    ) {
      returnRef.current = false;
      savedViewRef.current = null; // back home, forget the saved view
    }
  });

  // Stop as soon as the user takes over the camera.
  useEffect(() => {
    if (!controls) return;
    const onStart = () => {
      focusRef.current = null;
      if (returnRef.current) {
        returnRef.current = false; // stop the return...
        savedViewRef.current = null; // ...and forget the saved view
      }
    };
    controls.addEventListener("start", onStart);
    return () => controls.removeEventListener("start", onStart);
  }, [controls]);

  const focusOn = useCallback(
    (id) => {
      const mesh = meshesRef.current[id];
      if (!mesh) return;
      // Only the FIRST focus saves the view, so later ones don't overwrite it.
      if (!savedViewRef.current && controls) {
        savedViewRef.current = {
          position: camera.position.clone(),
          target: controls.target.clone(),
        };
      }
      returnRef.current = false;
      focusRef.current = {
        id,
        distance: getFitDistance(mesh, camera, cardSize),
      };
    },
    [meshesRef, controls, camera, cardSize],
  );

  const returnToStart = useCallback(() => {
    if (!savedViewRef.current) return;
    focusRef.current = null;
    returnRef.current = true;
  }, []);

  const cancelFocus = useCallback(() => {
    focusRef.current = null;
    returnRef.current = false;
  }, []);

  return { focusOn, returnToStart, cancelFocus };
}
