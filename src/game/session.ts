import type { MysteryCase, NpcId, SessionState } from "./types.js";

const npcIds: NpcId[] = [
  "suspect_a_chen_zhen",
  "suspect_b_bai_yue",
  "suspect_c_gu_an",
  "suspect_d_su_nian"
];

export function createInitialSessionState(mysteryCase: MysteryCase, sessionId: string): SessionState {
  return {
    sessionId,
    caseId: mysteryCase.id,
    phase: "act_1",
    turnCount: 0,
    askedNpcIds: [],
    unlockedClueIds: [],
    inspectedItemIds: [],
    discoveredFactIds: [],
    searchedSceneIds: [],
    presentedCluePairs: [],
    npcStates: Object.fromEntries(
      npcIds.map((npcId) => [
        npcId,
        {
          pressureLevel: 0,
          disclosureStage: "baseline",
          revealedFactIds: []
        }
      ])
    ) as SessionState["npcStates"],
    hintTierByPhase: {
      act_1: 0,
      act_2: 0,
      act_3: 0
    },
    triggeredEventIds: [],
    canAdvancePhase: false,
    canAccuse: false
  };
}
