import type {
  AccuseAction,
  Clue,
  ClueId,
  FactId,
  MysteryCase,
  NpcId,
  PlayerAction,
  SessionState,
  StateTransitionResult,
  ValidationResult
} from "./types.js";

const PUBLIC_ACT_1_SCENES = new Set(["dining_hall", "terrace", "control_room"]);

function hasFact(state: SessionState, factId: FactId): boolean {
  return state.discoveredFactIds.includes(factId);
}

function withUnique<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list : [...list, value];
}

function getClueMap(mysteryCase: MysteryCase): Map<ClueId, Clue> {
  return new Map(mysteryCase.clues.map((clue) => [clue.id, clue]));
}

function canUnlockClue(clue: Clue, state: SessionState): boolean {
  return clue.unlockConditions.every((condition) => {
    if (condition.startsWith("search:")) {
      return state.searchedSceneIds.includes(condition.slice(7) as SessionState["searchedSceneIds"][number]);
    }

    if (condition.startsWith("inspect:")) {
      return state.inspectedItemIds.includes(condition.slice(8) as ClueId);
    }

    return state.discoveredFactIds.includes(condition as FactId);
  });
}

function computeProgressFlags(state: SessionState): Pick<SessionState, "canAdvancePhase" | "canAccuse"> {
  if (state.phase === "act_1") {
    const canAdvance =
      state.askedNpcIds.length === 4 &&
      countCoreClues(state.unlockedClueIds) >= 2 &&
      state.discoveredFactIds.some((factId) =>
        ["fact_chen_public_argument", "fact_blackout_after_poisoning_window", "fact_bai_yue_route_gap"].includes(
          factId
        )
      );

    return {
      canAdvancePhase: canAdvance,
      canAccuse: false
    };
  }

  if (state.phase === "act_2") {
    const hasPresent = state.presentedCluePairs.length >= 1;
    const hasPoisonTrack =
      hasFact(state, "fact_capsule_poisoning_path") || hasFact(state, "fact_bai_yue_route_gap");

    return {
      canAdvancePhase: countCoreClues(state.unlockedClueIds) >= 5 && hasPresent && hasPoisonTrack,
      canAccuse: false
    };
  }

  if (state.phase === "act_3") {
    return {
      canAdvancePhase: false,
      canAccuse: true
    };
  }

  return {
    canAdvancePhase: false,
    canAccuse: false
  };
}

function countCoreClues(unlockedClueIds: ClueId[]): number {
  const coreClues = new Set<ClueId>([
    "clue_argument_audio",
    "clue_blackout_timestamp",
    "clue_tonic_case",
    "clue_service_corridor_camera_gap",
    "clue_guest_route_notes",
    "clue_charity_transfer",
    "clue_torn_foil",
    "clue_lab_residue_report",
    "clue_unsent_message"
  ]);

  return unlockedClueIds.filter((clueId) => coreClues.has(clueId)).length;
}

function keywordMatch(input: string, keywords: string[]): boolean {
  const normalized = input.toLowerCase();
  return keywords.some((keyword) => normalized.includes(keyword.toLowerCase()));
}

function scoreAccusation(action: AccuseAction, mysteryCase: MysteryCase) {
  const killerCorrect = action.suspectId === mysteryCase.solution.killerId;
  const motiveCorrect = keywordMatch(action.motive, mysteryCase.solution.motiveKeywords);
  const methodCorrect = keywordMatch(action.method, mysteryCase.solution.methodKeywords);
  const keyEvidenceCorrect = mysteryCase.solution.keyClueIds.includes(action.keyClueId);
  const score =
    (killerCorrect ? 40 : 0) +
    (motiveCorrect ? 20 : 0) +
    (methodCorrect ? 20 : 0) +
    (keyEvidenceCorrect ? 20 : 0);

  return {
    killerCorrect,
    motiveCorrect,
    methodCorrect,
    keyEvidenceCorrect,
    score,
    ending: !killerCorrect ? "failed" : score >= 80 ? "perfect" : "partial"
  } as const;
}

export function validateAction(state: SessionState, action: PlayerAction): ValidationResult {
  if (state.phase === "resolved") {
    return { ok: false, reason: "The case has already been resolved." };
  }

  switch (action.type) {
    case "ask_npc":
      return { ok: true };
    case "search_scene":
      if (state.phase === "act_3") {
        return { ok: false, reason: "You cannot search new scenes during the accusation phase." };
      }

      if (state.phase === "act_1" && !PUBLIC_ACT_1_SCENES.has(action.sceneId)) {
        return { ok: false, reason: "That scene is not available until Act 2." };
      }

      return { ok: true };
    case "inspect_item":
      if (!state.unlockedClueIds.includes(action.itemId)) {
        return { ok: false, reason: "You cannot inspect an item that has not been found." };
      }

      return { ok: true };
    case "present_clue":
      if (!state.unlockedClueIds.includes(action.clueId)) {
        return { ok: false, reason: "You cannot present a clue you have not unlocked." };
      }

      if (state.phase === "act_1") {
        return { ok: false, reason: "Presenting evidence is only available from Act 2 onward." };
      }

      return { ok: true };
    case "request_summary":
    case "request_hint":
      return { ok: true };
    case "advance_phase":
      if (!state.canAdvancePhase) {
        return { ok: false, reason: "Phase requirements are not met yet." };
      }

      return { ok: true };
    case "accuse":
      if (state.phase !== "act_3" || !state.canAccuse) {
        return { ok: false, reason: "You cannot accuse yet." };
      }

      return { ok: true };
    default: {
      const exhaustiveCheck: never = action;
      throw new Error(`Unhandled action variant: ${JSON.stringify(exhaustiveCheck)}`);
    }
  }
}

export function applyAction(
  mysteryCase: MysteryCase,
  prevState: SessionState,
  action: PlayerAction
): StateTransitionResult {
  const validation = validateAction(prevState, action);

  if (!validation.ok) {
    return {
      state: prevState,
      unlockedClueIds: [],
      discoveredFactIds: [],
      responseMode: "host",
      systemNotes: [validation.reason]
    };
  }

  const clueMap = getClueMap(mysteryCase);
  const nextState: SessionState = {
    ...prevState,
    turnCount: prevState.turnCount + 1,
    askedNpcIds: [...prevState.askedNpcIds],
    unlockedClueIds: [...prevState.unlockedClueIds],
    inspectedItemIds: [...prevState.inspectedItemIds],
    discoveredFactIds: [...prevState.discoveredFactIds],
    searchedSceneIds: [...prevState.searchedSceneIds],
    presentedCluePairs: [...prevState.presentedCluePairs],
    npcStates: structuredClone(prevState.npcStates),
    hintTierByPhase: { ...prevState.hintTierByPhase },
    triggeredEventIds: [...prevState.triggeredEventIds]
  };

  const newlyUnlockedClues: ClueId[] = [];
  const newlyDiscoveredFacts: FactId[] = [];
  const systemNotes: string[] = [];
  let responseMode: StateTransitionResult["responseMode"] = "host";
  let responseNpcId: NpcId | undefined;

  const revealFact = (factId: FactId) => {
    if (!nextState.discoveredFactIds.includes(factId)) {
      nextState.discoveredFactIds.push(factId);
      newlyDiscoveredFacts.push(factId);
    }
  };

  const unlockClue = (clueId: ClueId) => {
    if (!nextState.unlockedClueIds.includes(clueId)) {
      nextState.unlockedClueIds.push(clueId);
      newlyUnlockedClues.push(clueId);
    }
  };

  const refreshAutoUnlocks = () => {
    for (const clue of mysteryCase.clues) {
      if (nextState.unlockedClueIds.includes(clue.id)) {
        continue;
      }

      if (canUnlockClue(clue, nextState)) {
        unlockClue(clue.id);
      }
    }
  };

  switch (action.type) {
    case "ask_npc":
      nextState.askedNpcIds = withUnique(nextState.askedNpcIds, action.npcId);
      responseMode = "npc";
      responseNpcId = action.npcId;

      if (nextState.askedNpcIds.length === 4) {
        revealFact("fact_all_suspects_questioned");
      }

      if (action.npcId === "suspect_a_chen_zhen") {
        revealFact("fact_chen_public_argument");
      }

      if (action.npcId === "suspect_d_su_nian" && action.question.includes("relationship")) {
        revealFact("fact_su_nian_private_confrontation");
      }

      break;
    case "search_scene":
      nextState.searchedSceneIds = withUnique(nextState.searchedSceneIds, action.sceneId);
      if (action.sceneId === "control_room") {
        revealFact("fact_blackout_after_poisoning_window");
      }

      refreshAutoUnlocks();
      break;
    case "inspect_item":
      nextState.inspectedItemIds = withUnique(nextState.inspectedItemIds, action.itemId);
      refreshAutoUnlocks();

      if (action.itemId === "clue_tonic_case") {
        revealFact("fact_capsule_routine");
      }

      if (action.itemId === "clue_lab_residue_report") {
        revealFact("fact_capsule_poisoning_path");
      }

      break;
    case "present_clue": {
      nextState.presentedCluePairs.push({
        clueId: action.clueId,
        npcId: action.npcId
      });

      const npcState = nextState.npcStates[action.npcId];
      npcState.pressureLevel += 1;
      npcState.disclosureStage =
        npcState.pressureLevel >= 3 ? "cornered" : npcState.pressureLevel >= 2 ? "shaken" : "guarded";

      if (
        action.npcId === "suspect_b_bai_yue" &&
        (action.clueId === "clue_guest_route_notes" || action.clueId === "clue_service_corridor_camera_gap")
      ) {
        revealFact("fact_bai_yue_route_gap");
      }

      if (action.npcId === "suspect_b_bai_yue" && action.clueId === "clue_charity_transfer") {
        revealFact("fact_charity_financial_motive");
      }

      if (
        action.npcId === "suspect_b_bai_yue" &&
        (action.clueId === "clue_torn_foil" || action.clueId === "clue_lab_residue_report")
      ) {
        revealFact("fact_capsule_poisoning_path");
      }

      responseMode = "npc";
      responseNpcId = action.npcId;
      break;
    }
    case "request_summary":
      systemNotes.push("Return a concise summary of known facts, open questions, and strongest leads.");
      break;
    case "request_hint": {
      const phase = nextState.phase;
      if (phase !== "resolved") {
        const currentTier = nextState.hintTierByPhase[phase] ?? 0;
        nextState.hintTierByPhase[phase] = Math.min(currentTier + 1, 4);
        systemNotes.push(`Hint tier for ${phase} is now ${nextState.hintTierByPhase[phase]}.`);
      }
      break;
    }
    case "advance_phase":
      nextState.phase =
        nextState.phase === "act_1" ? "act_2" : nextState.phase === "act_2" ? "act_3" : nextState.phase;
      systemNotes.push(`Session advanced to ${nextState.phase}.`);
      break;
    case "accuse":
      nextState.accusationResult = scoreAccusation(action, mysteryCase);
      nextState.phase = "resolved";
      responseMode = "resolution";
      systemNotes.push(`Accusation resolved with ending ${nextState.accusationResult.ending}.`);
      break;
  }

  for (const clueId of newlyUnlockedClues) {
    const clue = clueMap.get(clueId);
    if (!clue) {
      continue;
    }

    for (const factId of clue.followUpFactIds) {
      revealFact(factId);
    }
  }

  const progressFlags = computeProgressFlags(nextState);
  nextState.canAdvancePhase = progressFlags.canAdvancePhase;
  nextState.canAccuse = progressFlags.canAccuse;

  return {
    state: nextState,
    unlockedClueIds: newlyUnlockedClues,
    discoveredFactIds: newlyDiscoveredFacts,
    responseMode,
    responseNpcId,
    systemNotes
  };
}
