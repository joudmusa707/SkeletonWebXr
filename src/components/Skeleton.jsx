import { useEffect, useRef, useState } from "react";
import { useGLTF } from "@react-three/drei";
import { useXR } from "@react-three/xr";
import { InfoCard, CARD_FOCUS_SHIFT, CARD_W, CARD_H, GAP } from "./InfoCard";
import { GhostParts } from "./GhostParts";
import { PART_IDS, HOME, SNAP_DISTANCE } from "../skeletonConfig.js";
import { usePartAppearance } from "../hooks/usePartAppearance.js";
import { usePartDrag } from "../hooks/usePartDrag.js";
import {
  sendPartClaim,
  sendPartRelease,
  sendPartsReset,
} from "../network/socketClient.js";
import { useRemoteParts } from "../hooks/useRemoteParts.js";
import { useSendDrag } from "../hooks/useSendDrag.js";

import { useSnapBack } from "../hooks/useSnapBack.js";
import { useCameraFocus } from "../hooks/useCameraFocus.js";
import { useMultiplayerStore } from "../store/useMultiplayerStore.js";
export { PART_IDS }; // kept so any file that imports PART_IDS from here still works

// Size of the info card, used to fit part + card on screen.
const CARD_SIZE = { width: CARD_W, height: CARD_H, gap: GAP };

// Put skeleton_split.glb in the public folder.
export function Skeleton({ scale = 2.5, position = [0, 0, 0], onHoverChange }) {
  const { nodes } = useGLTF("/skeleton_split.glb");
  const inXR = useXR((s) => s.mode) != null; // true inside a headset

  const meshesRef = useRef({}); // id -> mesh, used by the info card and the camera
  const [hoveredId, setHoveredId] = useState(null);
  const detachedIds = useMultiplayerStore((s) => s.detachedOrder);
  const [previewId, setPreviewId] = useState(null);
  const cardId = previewId ?? detachedIds[detachedIds.length - 1];
  // The LAST id in the list is the part grabbed most recently that is still out.
  // Only that part gets an info card, so cards never pile up on each other.

  const { snapHome, cancelSnap } = useSnapBack();
  const { focusOn, returnToStart, cancelFocus } = useCameraFocus({
    meshesRef,
    sideShift: CARD_FOCUS_SHIFT,
    cardSize: CARD_SIZE,
  });
  const grabPart = useMultiplayerStore((s) => s.grabPart);
  const releasePart = useMultiplayerStore((s) => s.releasePart);

  // True when every part is at (or within snapping distance of) its home position.
  function allPartsHome() {
    return PART_IDS.every((pid) => {
      const m = meshesRef.current[pid];
      return !m || m.position.distanceTo(HOME) < SNAP_DISTANCE;
    });
  }

  const { draggingId, handlers, cancelDrag } = usePartDrag({
    onGrab: (mesh) => {
      cancelSnap(mesh); // stop any glide still running on this part
      cancelFocus(); // cancel any camera focus or return
      grabPart(mesh.name); // store: out, and held by me
      sendPartClaim(mesh.name); // tell the others
    },
    onRelease: (mesh, id) => {
      const snapped = mesh.position.distanceTo(HOME) < SNAP_DISTANCE;
      if (snapped) {
        snapHome(mesh);
        releasePart(id, true);
        if (!inXR && allPartsHome()) returnToStart(); // camera moves only on a normal screen
      } else {
        releasePart(id, false);
        if (!inXR) focusOn(id); // in VR we leave the camera alone
      }
      sendPartRelease(id, snapped, mesh.position.toArray());
    },
  });

  useRemoteParts({ meshesRef, draggingId });
  useSendDrag({ meshesRef, draggingId });
  // The server refused my grab: stop the drag at once
  const claimRejection = useMultiplayerStore((s) => s.claimRejection);
  const clearClaimRejection = useMultiplayerStore((s) => s.clearClaimRejection);
  useEffect(() => {
    if (!claimRejection) return;
    cancelDrag(claimRejection.partId);
    clearClaimRejection();
  }, [claimRejection, cancelDrag, clearClaimRejection]);

  const materials = usePartAppearance(nodes, hoveredId, draggingId);

  // Tell the parent which part is hovered (hover only, not dragging)
  useEffect(() => {
    onHoverChange?.(hoveredId);
  }, [hoveredId, onHoverChange]);
  useEffect(() => {
    const { resetParts } = useMultiplayerStore.getState();
    resetParts();
    return () => {
      // The skeleton is being reset: bring every loose bone home for everyone
      if (useMultiplayerStore.getState().detachedOrder.length > 0) {
        sendPartsReset();
      }
      resetParts();
    };
  }, []);
  return (
    <group scale={scale} position={position}>
      {PART_IDS.map((id) => (
        <mesh
          key={id}
          name={id}
          geometry={nodes[id].geometry}
          material={materials[id]}
          ref={(el) => {
            meshesRef.current[id] = el;
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredId(id);
            if (e.pointerType === "touch") setPreviewId(id);
          }}
          onPointerOut={() => {
            setHoveredId((prev) => (prev === id ? null : prev));
            setPreviewId((prev) => (prev === id ? null : prev));
          }}
          {...handlers}
        />
      ))}

      {/* Ghost at home for every detached part */}
      <GhostParts nodes={nodes} ids={detachedIds} />

      {/* One info card only: for the part grabbed most recently that is still out */}
      {cardId && (
        <InfoCard
          key={cardId}
          id={cardId}
          geometry={nodes[cardId].geometry}
          meshesRef={meshesRef}
        />
      )}
    </group>
  );
}

useGLTF.preload("/skeleton_split.glb");
