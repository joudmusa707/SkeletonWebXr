import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";

const PINCH_ON = 0.025; // metres: fingers this close = pinching
const PINCH_OFF = 0.04; // metres: fingers this far = released
const MIN_START_DIST = 0.05; // ignore the gesture if hands start touching

// Works out, for one hand, "is it holding?" and "where is it?"
function readHand(frame, source, refSpace, pinchState) {
  // Tracked hand: holding = thumb and index fingertips pinched together
  if (source.hand) {
    const thumb = source.hand.get("thumb-tip");
    const index = source.hand.get("index-finger-tip");
    const tp = thumb && frame.getJointPose(thumb, refSpace);
    const ip = index && frame.getJointPose(index, refSpace);
    if (!tp || !ip) return null;
    const a = new Vector3().copy(tp.transform.position);
    const b = new Vector3().copy(ip.transform.position);
    const gap = a.distanceTo(b);
    // Two thresholds stop it flickering at the edge
    if (pinchState.on) pinchState.on = gap < PINCH_OFF;
    else pinchState.on = gap < PINCH_ON;
    return { active: pinchState.on, pos: a.add(b).multiplyScalar(0.5) };
  }

  // Controller: holding = squeeze (grip) button pressed
  const space = source.gripSpace ?? source.targetRaySpace;
  const pose = space && frame.getPose(space, refSpace);
  if (!pose) return null;
  const squeeze = source.gamepad?.buttons?.[1]; // buttons[1] = squeeze
  return {
    active: !!squeeze?.pressed,
    pos: new Vector3().copy(pose.transform.position),
  };
}

export function useTwoHandScale(targetRef, { min, max, enabled }) {
  const gesture = useRef(null); // { startDist, startScale } while scaling
  const leftPinch = useRef({ on: false });
  const rightPinch = useRef({ on: false });

  useFrame((state, _delta, frame) => {
    const target = targetRef.current;
    const refSpace = state.gl.xr.getReferenceSpace();
    if (!enabled || !frame || !target || !refSpace) {
      gesture.current = null;
      return;
    }

    let left = null;
    let right = null;
    for (const source of frame.session.inputSources) {
      if (source.handedness === "left") {
        left = readHand(frame, source, refSpace, leftPinch.current);
      } else if (source.handedness === "right") {
        right = readHand(frame, source, refSpace, rightPinch.current);
      }
    }

    // Both hands must be holding, otherwise stop the gesture
    if (!left?.active || !right?.active) {
      gesture.current = null;
      return;
    }

    const dist = left.pos.distanceTo(right.pos);

    // First frame of the gesture: remember where we started
    if (!gesture.current) {
      if (dist < MIN_START_DIST) return;
      gesture.current = { startDist: dist, startScale: target.scale.x };
      return;
    }

    // Every frame after: scale by how much the hands moved apart or together
    const next =
      gesture.current.startScale * (dist / gesture.current.startDist);
    target.scale.setScalar(Math.min(max, Math.max(min, next)));
  });
}
