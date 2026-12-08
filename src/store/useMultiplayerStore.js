import { create } from "zustand";
import { PART_IDS } from "../skeletonConfig.js";

const DEFAULT_PLAYER = {
  position: [0, 1.4, 0],
  quaternion: [0, 0, 0, 1],
  color: "#4ecdc4",
};

// Remove keys whose value is undefined, so a partial message never erases
// existing data. null is kept on purpose: it is a real value (e.g. "no owner").
function omitUndefined(obj) {
  const out = {};
  for (const [key, value] of Object.entries(obj || {})) {
    if (value !== undefined) out[key] = value;
  }
  return out;
}

// Keep the "most recently pulled out" bone at the END of the list.
function nextOrder(order, id, detached) {
  const without = order.filter((x) => x !== id);
  return detached ? [...without, id] : without;
}

// position and rotation are null while a bone is at home
function initialParts() {
  return Object.fromEntries(
    PART_IDS.map((id) => [
      id,
      { ownerId: null, detached: false, position: null, rotation: null },
    ]),
  );
}

export const useMultiplayerStore = create((set, get) => ({
  // ---- connection ----
  connected: false,
  localId: null,
  setConnection: (connected, localId = null) => set({ connected, localId }),

  // ---- other players: id -> { position, quaternion, color } ----
  remotePlayers: {},
  upsertRemotePlayer: (id, data) =>
    set((s) => ({
      remotePlayers: {
        ...s.remotePlayers,
        [id]: {
          ...(s.remotePlayers[id] || DEFAULT_PLAYER),
          ...omitUndefined(data),
        },
      },
    })),
  removeRemotePlayer: (id) =>
    set((s) => {
      const next = { ...s.remotePlayers };
      delete next[id];
      return { remotePlayers: next };
    }),
  clearRemotePlayers: () => set({ remotePlayers: {} }),

  // ---- bones: id -> { ownerId, detached, position, rotation } ----
  parts: initialParts(),
  detachedOrder: [], // ids of pulled-out bones, newest last

  updatePart: (id, data) =>
    set((s) => {
      const prev = s.parts[id];
      if (!prev) return s; // unknown bone id: ignore
      const clean = omitUndefined(data);
      return {
        parts: { ...s.parts, [id]: { ...prev, ...clean } },
        detachedOrder:
          clean.detached === undefined
            ? s.detachedOrder
            : nextOrder(s.detachedOrder, id, clean.detached),
      };
    }),

  markDetached: (id) => get().updatePart(id, { detached: true }),
  markAttached: (id) =>
    get().updatePart(id, {
      detached: false,
      ownerId: null,
      position: null,
      rotation: null,
    }),

  // Local player grabs a bone: it is out, and held by me.
  grabPart: (id) =>
    get().updatePart(id, {
      detached: true,
      ownerId: get().localId,
      position: null,
    }),

  // Local player lets go. Snapped = back home; otherwise it stays out where it is.
  releasePart: (id, snapped) =>
    get().updatePart(
      id,
      snapped
        ? { detached: false, ownerId: null, position: null }
        : { ownerId: null, position: null },
    ),
  resetParts: () => set({ parts: initialParts(), detachedOrder: [] }),
  // Set when the server refuses my grab (someone else holds the bone)
  claimRejection: null,
  rejectClaim: (partId) => set({ claimRejection: { partId } }),
  clearClaimRejection: () => set({ claimRejection: null }),
}));
