const arm = {
  description: "The arm bones allow reaching, lifting and carrying.",
  facts: [
    "Upper arm: the humerus",
    "Forearm: the radius and the ulna",
    "The elbow joins the humerus to the forearm bones",
  ],
};
const hand = {
  description: "The many small bones of the hand give it fine control.",
  facts: [
    "27 bones in each hand",
    "8 carpals, 5 metacarpals and 14 phalanges",
    "The thumb has 2 phalanges, each finger has 3",
  ],
};
const leg = {
  description:
    "The leg bones carry the body's weight and power walking and running.",
  facts: [
    "The femur is the longest and strongest bone in the body",
    "The shin is made of the tibia and the fibula",
    "The kneecap (patella) protects the knee joint",
  ],
};

export const PART_INFO = {
  skull_head: {
    title: "Skull",
    subtitle: "الجمجمة",
    description:
      "The skull protects the brain and gives the face its structure.",
    facts: [
      "22 bones: 8 cranial and 14 facial",
      "The mandible (jaw) is the only skull bone that moves",
      "Cranial bones are joined by immovable joints called sutures",
    ],
  },
  ribcage_spine: {
    title: "Ribcage and spine",
    subtitle: "القفص الصدري والعمود الفقري",
    description:
      "The ribcage shields the heart and lungs. The spine supports the body and protects the spinal cord.",
    facts: [
      "12 pairs of ribs",
      "24 movable vertebrae: 7 cervical, 12 thoracic, 5 lumbar",
      "The sternum joins the ribs at the front",
    ],
  },
  pelvis: {
    title: "Pelvis",
    subtitle: "الحوض",
    description:
      "The pelvis carries the weight of the upper body and connects the spine to the legs.",
    facts: [
      "Two hip bones joined to the sacrum",
      "Each hip bone fuses the ilium, ischium and pubis",
      "The hip sockets hold the heads of the thigh bones",
    ],
  },
  left_arm: { ...arm, title: "Left arm", subtitle: "الذراع اليسرى" },
  right_arm: { ...arm, title: "Right arm", subtitle: "الذراع اليمنى" },
  left_hand: { ...hand, title: "Left hand", subtitle: "اليد اليسرى" },
  right_hand: { ...hand, title: "Right hand", subtitle: "اليد اليمنى" },
  left_leg: { ...leg, title: "Left leg", subtitle: "الساق اليسرى" },
  right_leg: { ...leg, title: "Right leg", subtitle: "الساق اليمنى" },
};
