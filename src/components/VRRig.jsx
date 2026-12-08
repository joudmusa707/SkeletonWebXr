import { Fragment, useCallback, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GrabDisc } from "./GrabDisc.jsx";
import { ScaleKnob } from "./ScaleKnob.jsx";
import { RotateKnob } from "./RotateKnob.jsx";
import { ResetButton } from "./ResetButton.jsx";
import { useTwoHandScale } from "../hooks/useTwoHandScale.js";

// Smallest and biggest the skeleton may be (relative to the VR starting size).
const MIN_SCALE = 0.4;
const MAX_SCALE = 2;

// The group the handles move. In VR it also shows the disc, knobs and reset button.
export function VRRig({ inXR, children }) {
  const targetRef = useRef(null);
  useTwoHandScale(targetRef, { min: MIN_SCALE, max: MAX_SCALE, enabled: inXR });
  const [ready, setReady] = useState(false);
  const [skeletonKey, setSkeletonKey] = useState(0);

  // React calls this when the group is created. The handles mount only after it.
  const setTarget = useCallback((el) => {
    targetRef.current = el;
    setReady(el !== null);
  }, []);

  // Every frame: if the scale went outside the limits, put it back inside.
  useFrame(() => {
    const target = targetRef.current;
    if (!target) return;
    const s = THREE.MathUtils.clamp(target.scale.x, MIN_SCALE, MAX_SCALE);
    if (s !== target.scale.x) target.scale.setScalar(s);
  });

  function reset() {
    const target = targetRef.current;
    if (target) {
      target.position.set(0, 0, 0);
      target.quaternion.identity();
      target.scale.setScalar(1);
    }
    // New key = React rebuilds the skeleton: all bones home, ghosts and cards gone.
    setSkeletonKey((k) => k + 1);
  }

  return (
    <group ref={setTarget}>
      <Fragment key={skeletonKey}>{children}</Fragment>
      {inXR && ready && (
        <>
          <GrabDisc targetRef={targetRef} />
          <RotateKnob targetRef={targetRef} />
          <ResetButton onReset={reset} />
        </>
      )}
    </group>
  );
}
