import { useEffect, useMemo } from "react";
import { PART_IDS } from "../skeletonConfig.js";

// One cloned material per part, plus the hover/drag glow and the cursor.
// Returns the materials, keyed by part id.
export function usePartAppearance(nodes, hoveredId, draggingId) {
  // Clones, so glowing one part does not light up the others.
  const materials = useMemo(() => {
    const entries = [];
    for (const id of PART_IDS) {
      const baseMaterial = nodes[id]?.material;
      if (baseMaterial) entries.push([id, baseMaterial.clone()]);
    }
    return Object.fromEntries(entries);
  }, [nodes]);

  // Free the clones when the component goes away.
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat?.dispose?.());
    };
  }, [materials]);

  // Glow: the dragged part, otherwise the hovered one.
  const activeId = draggingId ?? hoveredId;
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

  // Cursor: open hand over a part, closed hand while dragging.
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

  return materials;
}
