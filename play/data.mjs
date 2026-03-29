export const CASE = {
  id: "case_001",
  title: "Glass House Dinner",
  synopsis:
    "A charity dinner ends in a storm, a blackout, and the sudden death of host Lin Wei. Four guests remain trapped in the house.",
  hostStyle: {
    tone: "sharp, atmospheric, concise",
    responsibilities: [
      "frame the current situation",
      "surface what changed this turn",
      "guide the player without spoiling unrevealed truth",
      "push the player toward contradictions, time windows, and evidence use"
    ]
  },
  suspects: [
    {
      id: "suspect_a_chen_zhen",
      code: "A",
      name: "Chen Zhen",
      role: "Former security chief",
      publicPersona: "Blunt, physically imposing, already looks guilty.",
      secret: "He publicly threatened Lin Wei but did not kill him.",
      talkRules: [
        "Feels insulted when treated as the obvious killer.",
        "Can redirect suspicion toward quieter opportunities around the study."
      ]
    },
    {
      id: "suspect_b_bai_yue",
      code: "B",
      name: "Bai Yue",
      role: "Charity director",
      publicPersona: "Composed, polished, and socially credible.",
      secret: "She is the real killer and replaced the tonic capsule.",
      talkRules: [
        "Never confess early.",
        "Use moral framing and institutional language while calm.",
        "When pressured, shift into resentment toward Lin Wei."
      ]
    },
    {
      id: "suspect_c_gu_an",
      code: "C",
      name: "Gu An",
      role: "House manager",
      publicPersona: "Precise and nervous.",
      secret: "He hid a route inconsistency to cover his own failure.",
      talkRules: [
        "Prefers exact timestamps and procedural details.",
        "Avoids blame until pressed."
      ]
    },
    {
      id: "suspect_d_su_nian",
      code: "D",
      name: "Su Nian",
      role: "Art curator",
      publicPersona: "Elegant, guarded, emotionally sharp.",
      secret: "She confronted Lin Wei about coercion, but left him alive.",
      talkRules: [
        "Speaks in cutting, emotionally precise language.",
        "Useful for social truth and emotional leverage, not hard forensics."
      ]
    }
  ],
  solution: {
    killerId: "suspect_b_bai_yue",
    motiveKeywords: ["charity", "fund", "money", "expose", "debt", "账", "慈善"],
    methodKeywords: ["poison", "capsule", "tonic", "switch", "投毒", "胶囊"],
    keyClueIds: ["clue_torn_foil", "clue_lab_residue_report", "clue_charity_transfer"]
  },
  clues: [
    {
      id: "clue_broken_glass",
      sceneId: "dining_hall",
      name: "Broken Glass",
      description: "Shards beside the dining table suggest a brief struggle.",
      isCore: false,
      unlockConditions: ["search:dining_hall"],
      followUpFacts: ["fact_chen_public_argument"]
    },
    {
      id: "clue_argument_audio",
      sceneId: "terrace",
      name: "Argument Audio",
      description: "A short phone recording captures Chen threatening Lin.",
      isCore: true,
      unlockConditions: ["search:terrace"],
      followUpFacts: ["fact_chen_public_argument"]
    },
    {
      id: "clue_blackout_timestamp",
      sceneId: "control_room",
      name: "Fuse Log",
      description: "The outage started later than several witnesses implied.",
      isCore: true,
      unlockConditions: ["search:control_room"],
      followUpFacts: ["fact_blackout_after_poisoning_window"]
    },
    {
      id: "clue_tonic_case",
      sceneId: "study",
      name: "Tonic Capsule Case",
      description: "A small case where Lin stored digestive capsules after dinner.",
      isCore: true,
      unlockConditions: ["search:study"],
      followUpFacts: ["fact_capsule_routine"]
    },
    {
      id: "clue_service_corridor_camera_gap",
      sceneId: "service_corridor",
      name: "Camera Gap",
      description: "A two-minute coverage gap appears in the service corridor feed.",
      isCore: true,
      unlockConditions: ["search:service_corridor", "fact_blackout_after_poisoning_window"],
      followUpFacts: ["fact_bai_yue_route_gap"]
    },
    {
      id: "clue_guest_route_notes",
      sceneId: "service_corridor",
      name: "Route Planner Notes",
      description: "Movement notes contradict Bai Yue's claimed location.",
      isCore: true,
      unlockConditions: ["search:service_corridor"],
      followUpFacts: ["fact_bai_yue_route_gap"]
    },
    {
      id: "clue_charity_transfer",
      sceneId: "study",
      name: "Charity Transfer Record",
      description: "A record shows charity funds were moved off-book.",
      isCore: true,
      unlockConditions: ["search:study", "fact_chen_public_argument"],
      followUpFacts: ["fact_charity_financial_motive"]
    },
    {
      id: "clue_torn_foil",
      sceneId: "guest_suite_b",
      name: "Torn Foil Backing",
      description: "A foil fragment matches the capsule packaging.",
      isCore: true,
      unlockConditions: ["search:guest_suite_b", "fact_bai_yue_route_gap"],
      followUpFacts: ["fact_capsule_poisoning_path"]
    },
    {
      id: "clue_lab_residue_report",
      sceneId: "study",
      name: "Residue Trace",
      description: "Residue inside the capsule case indicates poison exposure.",
      isCore: true,
      unlockConditions: ["inspect:clue_tonic_case"],
      followUpFacts: ["fact_capsule_poisoning_path"]
    },
    {
      id: "clue_unsent_message",
      sceneId: "study",
      name: "Unsent Draft Message",
      description: "A draft email shows Lin planned to expose Bai Yue.",
      isCore: true,
      unlockConditions: ["search:study", "fact_charity_financial_motive"],
      followUpFacts: ["fact_charity_financial_motive"]
    }
  ]
};

export const NPC_NAMES = Object.fromEntries(CASE.suspects.map((suspect) => [suspect.id, suspect.name]));
