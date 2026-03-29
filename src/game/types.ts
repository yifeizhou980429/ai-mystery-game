export type Phase = "act_1" | "act_2" | "act_3" | "resolved";

export type SceneId =
  | "dining_hall"
  | "terrace"
  | "study"
  | "service_corridor"
  | "control_room"
  | "guest_suite_b";

export type ClueId =
  | "clue_broken_glass"
  | "clue_argument_audio"
  | "clue_blackout_timestamp"
  | "clue_tonic_case"
  | "clue_service_corridor_camera_gap"
  | "clue_guest_route_notes"
  | "clue_charity_transfer"
  | "clue_torn_foil"
  | "clue_lab_residue_report"
  | "clue_unsent_message";

export type FactId =
  | "fact_all_suspects_questioned"
  | "fact_chen_public_argument"
  | "fact_blackout_after_poisoning_window"
  | "fact_bai_yue_route_gap"
  | "fact_charity_financial_motive"
  | "fact_capsule_routine"
  | "fact_capsule_poisoning_path"
  | "fact_su_nian_private_confrontation";

export type NpcId =
  | "suspect_a_chen_zhen"
  | "suspect_b_bai_yue"
  | "suspect_c_gu_an"
  | "suspect_d_su_nian";

export type DisclosureStage = "baseline" | "guarded" | "shaken" | "cornered";

export type AccusationScore = {
  killerCorrect: boolean;
  motiveCorrect: boolean;
  methodCorrect: boolean;
  keyEvidenceCorrect: boolean;
  score: number;
  ending: "perfect" | "partial" | "failed";
};

export type SessionState = {
  sessionId: string;
  caseId: string;
  phase: Phase;
  turnCount: number;
  askedNpcIds: NpcId[];
  unlockedClueIds: ClueId[];
  inspectedItemIds: ClueId[];
  discoveredFactIds: FactId[];
  searchedSceneIds: SceneId[];
  presentedCluePairs: Array<{
    clueId: ClueId;
    npcId: NpcId;
  }>;
  npcStates: Record<
    NpcId,
    {
      pressureLevel: number;
      disclosureStage: DisclosureStage;
      revealedFactIds: FactId[];
    }
  >;
  hintTierByPhase: Partial<Record<Exclude<Phase, "resolved">, number>>;
  triggeredEventIds: string[];
  canAdvancePhase: boolean;
  canAccuse: boolean;
  accusationResult?: AccusationScore;
};

export type AskNpcAction = {
  type: "ask_npc";
  npcId: NpcId;
  question: string;
};

export type SearchSceneAction = {
  type: "search_scene";
  sceneId: SceneId;
};

export type InspectItemAction = {
  type: "inspect_item";
  itemId: ClueId;
};

export type PresentClueAction = {
  type: "present_clue";
  npcId: NpcId;
  clueId: ClueId;
  prompt?: string;
};

export type RequestSummaryAction = {
  type: "request_summary";
};

export type RequestHintAction = {
  type: "request_hint";
};

export type AdvancePhaseAction = {
  type: "advance_phase";
};

export type AccuseAction = {
  type: "accuse";
  suspectId: NpcId;
  motive: string;
  method: string;
  keyClueId: ClueId;
};

export type PlayerAction =
  | AskNpcAction
  | SearchSceneAction
  | InspectItemAction
  | PresentClueAction
  | RequestSummaryAction
  | RequestHintAction
  | AdvancePhaseAction
  | AccuseAction;

export type Clue = {
  id: ClueId;
  sceneId: SceneId;
  name: string;
  description: string;
  isCore: boolean;
  unlockConditions: string[];
  followUpFactIds: FactId[];
  canPresentToNpcIds: NpcId[];
};

export type Suspect = {
  id: NpcId;
  code: "A" | "B" | "C" | "D";
  name: string;
  role: string;
  publicPersona: string;
  relationshipToVictim: string;
  secret: string;
};

export type MysteryCase = {
  id: string;
  title: string;
  publicSynopsis: string;
  solution: {
    killerId: NpcId;
    motiveKeywords: string[];
    methodKeywords: string[];
    keyClueIds: ClueId[];
  };
  suspects: Suspect[];
  clues: Clue[];
};

export type ValidationResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      reason: string;
    };

export type StateTransitionResult = {
  state: SessionState;
  unlockedClueIds: ClueId[];
  discoveredFactIds: FactId[];
  responseMode: "host" | "npc" | "resolution";
  responseNpcId?: NpcId;
  systemNotes: string[];
};

export type TurnOutcome = {
  action: PlayerAction;
  transition: StateTransitionResult;
  reply: {
    speaker: "host" | NpcId;
    text: string;
  };
};
