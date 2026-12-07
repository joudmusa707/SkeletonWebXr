import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { InfoCard } from "./InfoCard";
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

const _normal = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();
const HOME = new THREE.Vector3(0, 0, 0);
const SNAP_DISTANCE = 0.15;

function beginDrag(mesh, camera, point) {
  mesh.parent.updateWorldMatrix(true, false);
  camera.getWorldDirection(_normal);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(_normal, point);
  mesh.getWorldPosition(_worldPos);
  const offset = _worldPos.clone().sub(point);
  return { mesh, plane, offset };
}

function dragTo(drag, ray) {
  if (!ray.intersectPlane(drag.plane, _hitPoint)) return;
  _hitPoint.add(drag.offset);
  drag.mesh.parent.worldToLocal(_hitPoint);
  drag.mesh.position.copy(_hitPoint);
}
// Put skeleton_split.glb in the public folder.
export function Skeleton({ scale = 2.5, position = [0, 0, 0], onHoverChange }) {
  // `nodes` is an object that maps each node name in the file to its Three.js object.
  const { nodes } = useGLTF("/skeleton_split.glb");
  const materials = useMemo(() => {
    const entries = [];
    for (const id of PART_IDS) {
      const baseMaterial = nodes[id]?.material;
      if (baseMaterial) {
        const material = baseMaterial.clone();
        entries.push([id, material]);
      }
    }
    return Object.fromEntries(entries);
  }, [nodes]);
  const [hoveredId, setHoveredId] = useState(null);
  const dragRef = useRef(null);
  const get = useThree((state) => state.get);
  const [draggingId, setDraggingId] = useState(null);
  const activeId = draggingId ?? hoveredId;
  const [detectedIds, setDetectedIds] = useState([]);
  const snapping = useRef(new Set());
  const meshesRef = useRef({});

  useFrame((_, delta) => {
    for (const mesh of snapping.current) {
      mesh.position.lerp(HOME, 1 - Math.exp(-12 * delta));
      if (mesh.position.distanceTo(HOME) < 0.001) {
        mesh.position.copy(HOME);
        snapping.current.delete(mesh);
      }
    }
  });
  function markDetected(id) {
    setDetectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }
  function markAttached(id) {
    setDetectedIds((prev) => prev.filter((x) => x !== id));
  }

  //cleanup
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat?.dispose?.());
    };
  }, [materials]);
  // Glow
  useEffect(() => {
    for (const id of PART_IDS) {
      const material = materials[id];
      if (!material) continue;
      if (id === activeId) {
        material.emissive.set("#fff200");
        material.emissiveIntensity = 0.6;
      } else {
        material.emissive.set("#000000");
        material.emissiveIntensity = 0;
      }
    }
  }, [activeId, materials]);

  // Cursor: open hand over a part, closed hand while dragging
  useEffect(() => {
    document.body.style.cursor = draggingId
      ? "grabbing"
      : hoveredId
        ? "grab"
        : "default";
    return () => {
      document.body.style.cursor = "default";
    };
  }, [hoveredId, draggingId]);

  // Tell the parent which part is hovered (hover only, not dragging)
  useEffect(() => {
    onHoverChange?.(hoveredId);
  }, [hoveredId, onHoverChange]);
  function setOrbit(enabled) {
    const controls = get().controls;
    if (controls) controls.enabled = enabled;
  }

  function startDrag(e) {
    e.stopPropagation();
    if (dragRef.current) return;
    const mesh = e.eventObject;
    e.target.setPointerCapture(e.pointerId);
    snapping.current.delete(mesh);
    dragRef.current = {
      id: mesh.name,
      pointerId: e.pointerId,
      target: e.target,
      ...beginDrag(mesh, e.camera, e.point),
    };
    setOrbit(false);
    markDetected(mesh.name);
    setDraggingId(mesh.name);
  }

  function endDrag(e) {
    const drag = dragRef.current;

    if (!drag || (e && drag.pointerId !== e.pointerId)) return;
    dragRef.current = null;
    setDraggingId(null);
    setOrbit(true);
    if (drag.mesh.position.distanceTo(HOME) < SNAP_DISTANCE) {
      snapping.current.add(drag.mesh);
      markAttached(drag.id);
    }
    try {
      drag.target.releasePointerCapture(drag.pointerId);
    } catch (err) {
      console.warn("Failed to release pointer capture", err);
    }
  }

  function moveDrag(e) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragTo(drag, e.ray);
  }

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
          }}
          onPointerOut={() => {
            setHoveredId((prev) => (prev === id ? null : prev));
          }}
          onPointerDown={startDrag}
          onPointerUp={endDrag}
          onPointerMove={moveDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        />
      ))}
      {detectedIds.map((id) => (
        <mesh
          key={`ghost-${id}`}
          geometry={nodes[id].geometry}
          raycast={() => null}
        >
          <meshBasicMaterial
            color="#00e5ff"
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      ))}
      {detectedIds.map((id) => (
        <InfoCard
          key={id}
          id={id}
          geometry={nodes[id].geometry}
          meshesRef={meshesRef}
        />
      ))}
    </group>
  );
}

useGLTF.preload("/skeleton_split.glb");
