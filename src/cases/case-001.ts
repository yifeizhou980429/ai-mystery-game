import type { Clue, MysteryCase, NpcId, Suspect } from "../game/types.js";

const suspects: Suspect[] = [
  {
    id: "suspect_a_chen_zhen",
    code: "A",
    name: "Chen Zhen",
    role: "Former security chief",
    publicPersona: "Blunt, imposing, and visibly angry at Lin Wei.",
    relationshipToVictim: "Former employee with a public grudge.",
    secret: "He came to pressure Lin Wei for money, but he is not the killer."
  },
  {
    id: "suspect_b_bai_yue",
    code: "B",
    name: "Bai Yue",
    role: "Charity director",
    publicPersona: "Composed, warm, and institutionally polished.",
    relationshipToVictim: "Longtime family friend and charity partner.",
    secret: "She replaced the victim's tonic capsule with a poisoned one."
  },
  {
    id: "suspect_c_gu_an",
    code: "C",
    name: "Gu An",
    role: "House manager",
    publicPersona: "Precise, anxious, and procedural.",
    relationshipToVictim: "Oversaw event logistics and house operations.",
    secret: "He hid a route inconsistency to cover his own operational failure."
  },
  {
    id: "suspect_d_su_nian",
    code: "D",
    name: "Su Nian",
    role: "Art curator",
    publicPersona: "Elegant, guarded, and emotionally sharp.",
    relationshipToVictim: "Former partner with unresolved personal history.",
    secret: "She confronted Lin Wei that night but left him alive."
  }
];

const allSuspectIds = suspects.map((suspect) => suspect.id) as NpcId[];

const clues: Clue[] = [
  {
    id: "clue_broken_glass",
    sceneId: "dining_hall",
    name: "Broken Glass",
    description: "Shards beside the dining table suggest a brief struggle.",
    isCore: false,
    unlockConditions: ["search:dining_hall"],
    followUpFactIds: ["fact_chen_public_argument"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_argument_audio",
    sceneId: "terrace",
    name: "Argument Audio",
    description: "A short phone recording captures Chen threatening Lin.",
    isCore: true,
    unlockConditions: ["search:terrace"],
    followUpFactIds: ["fact_chen_public_argument"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_blackout_timestamp",
    sceneId: "control_room",
    name: "Fuse Log",
    description: "The outage started later than several witnesses implied.",
    isCore: true,
    unlockConditions: ["search:control_room"],
    followUpFactIds: ["fact_blackout_after_poisoning_window"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_tonic_case",
    sceneId: "study",
    name: "Tonic Capsule Case",
    description: "A small case where Lin stored digestive capsules after dinner.",
    isCore: true,
    unlockConditions: ["search:study"],
    followUpFactIds: ["fact_capsule_routine"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_service_corridor_camera_gap",
    sceneId: "service_corridor",
    name: "Camera Gap",
    description: "A two-minute coverage gap appears in the service corridor feed.",
    isCore: true,
    unlockConditions: ["search:service_corridor", "fact_blackout_after_poisoning_window"],
    followUpFactIds: ["fact_bai_yue_route_gap"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_guest_route_notes",
    sceneId: "service_corridor",
    name: "Route Planner Notes",
    description: "Handwritten movement notes contradict Bai Yue's claimed location.",
    isCore: true,
    unlockConditions: ["search:service_corridor"],
    followUpFactIds: ["fact_bai_yue_route_gap"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_charity_transfer",
    sceneId: "study",
    name: "Charity Transfer Record",
    description: "A financial record shows charity funds were moved off-book.",
    isCore: true,
    unlockConditions: ["search:study", "fact_chen_public_argument"],
    followUpFactIds: ["fact_charity_financial_motive"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_torn_foil",
    sceneId: "guest_suite_b",
    name: "Torn Foil Backing",
    description: "A foil backing fragment matches the capsule packaging.",
    isCore: true,
    unlockConditions: ["search:guest_suite_b", "fact_bai_yue_route_gap"],
    followUpFactIds: ["fact_capsule_poisoning_path"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_lab_residue_report",
    sceneId: "study",
    name: "Residue Trace",
    description: "Residue inside the capsule case indicates poison exposure.",
    isCore: true,
    unlockConditions: ["inspect:clue_tonic_case"],
    followUpFactIds: ["fact_capsule_poisoning_path"],
    canPresentToNpcIds: allSuspectIds
  },
  {
    id: "clue_unsent_message",
    sceneId: "study",
    name: "Unsent Draft Message",
    description: "A draft email shows Lin planned to expose Bai Yue.",
    isCore: true,
    unlockConditions: ["search:study", "fact_charity_financial_motive"],
    followUpFactIds: ["fact_charity_financial_motive"],
    canPresentToNpcIds: allSuspectIds
  }
];

export const case001: MysteryCase = {
  id: "case_001",
  title: "Glass House Dinner",
  publicSynopsis:
    "A charity dinner ends in a storm, a blackout, and the sudden death of host Lin Wei. Four guests remain under suspicion inside the house.",
  solution: {
    killerId: "suspect_b_bai_yue",
    motiveKeywords: ["charity", "fund", "money", "expose", "exposure", "debt", "trust"],
    methodKeywords: ["poison", "capsule", "tonic", "switch", "replaced"],
    keyClueIds: ["clue_torn_foil", "clue_lab_residue_report", "clue_charity_transfer"]
  },
  suspects,
  clues
};
