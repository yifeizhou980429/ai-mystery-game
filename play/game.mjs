import { CASE, NPC_NAMES } from "./data.mjs";

const ALL_NPC_IDS = CASE.suspects.map((suspect) => suspect.id);
const CORE_CLUE_IDS = new Set(CASE.clues.filter((clue) => clue.isCore).map((clue) => clue.id));
const PUBLIC_ACT_1_SCENES = new Set(["dining_hall", "terrace", "control_room"]);

function uniquePush(list, value) {
  if (!list.includes(value)) {
    list.push(value);
  }
}

function includesAny(text, patterns) {
  const normalized = text.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern));
}

function hasWord(text, word) {
  return new RegExp(`\\b${word}\\b`, "i").test(text);
}

function pickNpcId(text) {
  const normalized = text.toLowerCase();
  if (includesAny(normalized, ["chen", "陈振", "陈"])) {
    return "suspect_a_chen_zhen";
  }
  if (includesAny(normalized, ["bai yue", "bai", "白玥", "白"])) {
    return "suspect_b_bai_yue";
  }
  if (includesAny(normalized, ["gu an", "gu", "顾安", "顾"])) {
    return "suspect_c_gu_an";
  }
  if (includesAny(normalized, ["su nian", "su", "苏念", "苏"])) {
    return "suspect_d_su_nian";
  }
  if (hasWord(normalized, "a")) {
    return "suspect_a_chen_zhen";
  }
  if (hasWord(normalized, "b")) {
    return "suspect_b_bai_yue";
  }
  if (hasWord(normalized, "c")) {
    return "suspect_c_gu_an";
  }
  if (hasWord(normalized, "d")) {
    return "suspect_d_su_nian";
  }
  return "suspect_d_su_nian";
}

function pickClueId(text) {
  const normalized = text.toLowerCase();
  if (includesAny(normalized, ["audio", "录音", "argument", "争吵"])) {
    return "clue_argument_audio";
  }
  if (includesAny(normalized, ["blackout", "fuse", "停电", "配电"])) {
    return "clue_blackout_timestamp";
  }
  if (includesAny(normalized, ["tonic", "capsule", "药", "胶囊"])) {
    return "clue_tonic_case";
  }
  if (includesAny(normalized, ["transfer", "charity", "账", "慈善"])) {
    return "clue_charity_transfer";
  }
  if (includesAny(normalized, ["foil", "包装"])) {
    return "clue_torn_foil";
  }
  if (includesAny(normalized, ["message", "邮件"])) {
    return "clue_unsent_message";
  }
  return "clue_guest_route_notes";
}

function pickSceneId(text) {
  const normalized = text.toLowerCase();
  if (includesAny(normalized, ["study", "书房"])) {
    return "study";
  }
  if (includesAny(normalized, ["corridor", "走廊", "service"])) {
    return "service_corridor";
  }
  if (includesAny(normalized, ["control", "配电", "机房"])) {
    return "control_room";
  }
  if (includesAny(normalized, ["suite", "客房"])) {
    return "guest_suite_b";
  }
  if (includesAny(normalized, ["terrace", "露台"])) {
    return "terrace";
  }
  return "dining_hall";
}

function keywordMatch(input, keywords) {
  const normalized = input.toLowerCase();
  return keywords.some((keyword) => normalized.includes(keyword.toLowerCase()));
}

function countCoreClues(unlockedClueIds) {
  return unlockedClueIds.filter((clueId) => CORE_CLUE_IDS.has(clueId)).length;
}

function computeProgressFlags(state) {
  if (state.phase === "act_1") {
    return {
      canAdvancePhase:
        state.askedNpcIds.length === 4 &&
        countCoreClues(state.unlockedClueIds) >= 2 &&
        state.discoveredFactIds.some((factId) =>
          ["fact_chen_public_argument", "fact_blackout_after_poisoning_window", "fact_bai_yue_route_gap"].includes(
            factId
          )
        ),
      canAccuse: false
    };
  }

  if (state.phase === "act_2") {
    const hasPoisonTrack =
      state.discoveredFactIds.includes("fact_capsule_poisoning_path") ||
      state.discoveredFactIds.includes("fact_bai_yue_route_gap");
    return {
      canAdvancePhase: countCoreClues(state.unlockedClueIds) >= 5 && state.presentedCluePairs.length >= 1 && hasPoisonTrack,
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

function canUnlockClue(clue, state) {
  return clue.unlockConditions.every((condition) => {
    if (condition.startsWith("search:")) {
      return state.searchedSceneIds.includes(condition.slice(7));
    }
    if (condition.startsWith("inspect:")) {
      return state.inspectedItemIds.includes(condition.slice(8));
    }
    return state.discoveredFactIds.includes(condition);
  });
}

function refreshAutoUnlocks(state, newlyUnlocked, newlyFacts) {
  for (const clue of CASE.clues) {
    if (state.unlockedClueIds.includes(clue.id)) {
      continue;
    }
    if (canUnlockClue(clue, state)) {
      state.unlockedClueIds.push(clue.id);
      newlyUnlocked.push(clue.id);
      for (const factId of clue.followUpFacts) {
        if (!state.discoveredFactIds.includes(factId)) {
          state.discoveredFactIds.push(factId);
          newlyFacts.push(factId);
        }
      }
    }
  }
}

function scoreAccusation(action) {
  const killerCorrect = action.suspectId === CASE.solution.killerId;
  const motiveCorrect = keywordMatch(action.motive, CASE.solution.motiveKeywords);
  const methodCorrect = keywordMatch(action.method, CASE.solution.methodKeywords);
  const keyEvidenceCorrect = CASE.solution.keyClueIds.includes(action.keyClueId);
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
  };
}

export function createSession() {
  const sessionId = `session_${Math.random().toString(36).slice(2, 10)}`;
  const state = {
    sessionId,
    caseId: CASE.id,
    phase: "act_1",
    turnCount: 0,
    askedNpcIds: [],
    unlockedClueIds: [],
    inspectedItemIds: [],
    discoveredFactIds: [],
    searchedSceneIds: [],
    presentedCluePairs: [],
    npcStates: Object.fromEntries(
      ALL_NPC_IDS.map((npcId) => [
        npcId,
        {
          pressureLevel: 0,
          disclosureStage: "baseline"
        }
      ])
    ),
    hintTierByPhase: {
      act_1: 0,
      act_2: 0,
      act_3: 0
    },
    canAdvancePhase: false,
    canAccuse: false,
    transcript: [
      {
        speaker: "host",
        text: `Storm clouds trap everyone inside the glass house. Host Lin Wei is dead, and the room turns to you. Four suspects remain: ${CASE.suspects
          .map((suspect) => suspect.name)
          .join(", ")}. Start by questioning them or searching a public area.`
      }
    ]
  };

  Object.assign(state, computeProgressFlags(state));
  return state;
}

export function classifyAction(playerInput) {
  const text = playerInput.trim().toLowerCase();

  if (includesAny(text, ["总结", "summary", "recap"])) {
    return { type: "request_summary" };
  }
  if (includesAny(text, ["提示", "hint"])) {
    return { type: "request_hint" };
  }
  if (includesAny(text, ["下一幕", "next phase", "advance"])) {
    return { type: "advance_phase" };
  }
  if (includesAny(text, ["指认", "accuse", "凶手"])) {
    return {
      type: "accuse",
      suspectId: pickNpcId(text),
      motive: playerInput,
      method: playerInput,
      keyClueId: pickClueId(text)
    };
  }
  if (includesAny(text, ["出示", "present", "给他看", "evidence"])) {
    return {
      type: "present_clue",
      npcId: pickNpcId(text),
      clueId: pickClueId(text),
      prompt: playerInput
    };
  }
  if (includesAny(text, ["查看", "inspect", "检查"])) {
    return {
      type: "inspect_item",
      itemId: pickClueId(text)
    };
  }
  if (includesAny(text, ["搜", "search", "调查", "look around"])) {
    return {
      type: "search_scene",
      sceneId: pickSceneId(text)
    };
  }
  return {
    type: "ask_npc",
    npcId: pickNpcId(text),
    question: playerInput
  };
}

export function applyAction(state, action) {
  const next = structuredClone(state);
  next.turnCount += 1;

  const newlyUnlocked = [];
  const newlyFacts = [];
  const notes = [];
  let speaker = "host";

  const fail = (message) => {
    next.transcript.push({ speaker: "player", text: renderActionForTranscript(action) });
    return {
      state: next,
      action,
      reply: { speaker: "host", text: message },
      newlyUnlocked,
      responseMode: "host",
      responseContext: {
        speaker: "host",
        notes: [message],
        fallbackText: message
      },
      playerTranscriptAdded: true
    };
  };

  switch (action.type) {
    case "ask_npc":
      uniquePush(next.askedNpcIds, action.npcId);
      speaker = action.npcId;
      if (next.askedNpcIds.length === 4 && !next.discoveredFactIds.includes("fact_all_suspects_questioned")) {
        next.discoveredFactIds.push("fact_all_suspects_questioned");
        newlyFacts.push("fact_all_suspects_questioned");
      }
      if (action.npcId === "suspect_a_chen_zhen" && !next.discoveredFactIds.includes("fact_chen_public_argument")) {
        next.discoveredFactIds.push("fact_chen_public_argument");
        newlyFacts.push("fact_chen_public_argument");
      }
      if (
        action.npcId === "suspect_d_su_nian" &&
        includesAny(action.question, ["relationship", "过去", "lin", "感情"]) &&
        !next.discoveredFactIds.includes("fact_su_nian_private_confrontation")
      ) {
        next.discoveredFactIds.push("fact_su_nian_private_confrontation");
        newlyFacts.push("fact_su_nian_private_confrontation");
      }
      break;
    case "search_scene":
      if (next.phase === "act_3") {
        return fail("You cannot search new scenes during the accusation phase.");
      }
      if (next.phase === "act_1" && !PUBLIC_ACT_1_SCENES.has(action.sceneId)) {
        return fail("That scene is locked until Act 2.");
      }
      uniquePush(next.searchedSceneIds, action.sceneId);
      if (
        action.sceneId === "control_room" &&
        !next.discoveredFactIds.includes("fact_blackout_after_poisoning_window")
      ) {
        next.discoveredFactIds.push("fact_blackout_after_poisoning_window");
        newlyFacts.push("fact_blackout_after_poisoning_window");
      }
      refreshAutoUnlocks(next, newlyUnlocked, newlyFacts);
      break;
    case "inspect_item":
      if (!next.unlockedClueIds.includes(action.itemId)) {
        return fail("You cannot inspect an item that has not been found.");
      }
      uniquePush(next.inspectedItemIds, action.itemId);
      if (action.itemId === "clue_tonic_case" && !next.discoveredFactIds.includes("fact_capsule_routine")) {
        next.discoveredFactIds.push("fact_capsule_routine");
        newlyFacts.push("fact_capsule_routine");
      }
      refreshAutoUnlocks(next, newlyUnlocked, newlyFacts);
      break;
    case "present_clue": {
      if (!next.unlockedClueIds.includes(action.clueId)) {
        return fail("You cannot present a clue you have not unlocked.");
      }
      if (next.phase === "act_1") {
        return fail("Presenting evidence becomes available in Act 2.");
      }
      next.presentedCluePairs.push({ clueId: action.clueId, npcId: action.npcId });
      const npcState = next.npcStates[action.npcId];
      npcState.pressureLevel += 1;
      npcState.disclosureStage =
        npcState.pressureLevel >= 3 ? "cornered" : npcState.pressureLevel >= 2 ? "shaken" : "guarded";
      speaker = action.npcId;

      if (
        action.npcId === "suspect_b_bai_yue" &&
        ["clue_guest_route_notes", "clue_service_corridor_camera_gap"].includes(action.clueId) &&
        !next.discoveredFactIds.includes("fact_bai_yue_route_gap")
      ) {
        next.discoveredFactIds.push("fact_bai_yue_route_gap");
        newlyFacts.push("fact_bai_yue_route_gap");
      }
      if (
        action.npcId === "suspect_b_bai_yue" &&
        action.clueId === "clue_charity_transfer" &&
        !next.discoveredFactIds.includes("fact_charity_financial_motive")
      ) {
        next.discoveredFactIds.push("fact_charity_financial_motive");
        newlyFacts.push("fact_charity_financial_motive");
      }
      if (
        action.npcId === "suspect_b_bai_yue" &&
        ["clue_torn_foil", "clue_lab_residue_report"].includes(action.clueId) &&
        !next.discoveredFactIds.includes("fact_capsule_poisoning_path")
      ) {
        next.discoveredFactIds.push("fact_capsule_poisoning_path");
        newlyFacts.push("fact_capsule_poisoning_path");
      }
      refreshAutoUnlocks(next, newlyUnlocked, newlyFacts);
      break;
    }
    case "request_summary":
      notes.push("summary");
      break;
    case "request_hint": {
      const tier = Math.min((next.hintTierByPhase[next.phase] ?? 0) + 1, 4);
      next.hintTierByPhase[next.phase] = tier;
      notes.push(`hint:${tier}`);
      break;
    }
    case "advance_phase":
      if (!next.canAdvancePhase) {
        return fail("Phase requirements are not met yet.");
      }
      next.phase = next.phase === "act_1" ? "act_2" : "act_3";
      notes.push(`phase:${next.phase}`);
      break;
    case "accuse":
      if (!(next.phase === "act_3" && next.canAccuse)) {
        return fail("You cannot accuse yet.");
      }
      next.accusationResult = scoreAccusation(action);
      next.phase = "resolved";
      notes.push(`ending:${next.accusationResult.ending}`);
      break;
  }

  return finalize(next, action, speaker, newlyUnlocked, notes);
}

function finalize(next, action, speaker, newlyUnlocked, notes) {
  Object.assign(next, computeProgressFlags(next));
  const fallbackReply = generateReply(next, action, speaker, newlyUnlocked, notes);
  next.transcript.push({ speaker: "player", text: renderActionForTranscript(action) });

  return {
    state: next,
    action,
    reply: fallbackReply,
    newlyUnlocked,
    responseMode: speaker === "host" || action.type === "accuse" ? "host" : "npc",
    responseContext: {
      speaker: action.type === "accuse" ? "host" : speaker,
      notes,
      newlyUnlocked,
      fallbackText: fallbackReply.text
    },
    playerTranscriptAdded: true
  };
}

function renderActionForTranscript(action) {
  switch (action.type) {
    case "ask_npc":
      return `Ask ${NPC_NAMES[action.npcId]}: ${action.question}`;
    case "search_scene":
      return `Search scene: ${action.sceneId}`;
    case "inspect_item":
      return `Inspect item: ${action.itemId}`;
    case "present_clue":
      return `Present ${action.clueId} to ${NPC_NAMES[action.npcId]}`;
    case "request_summary":
      return "Request summary";
    case "request_hint":
      return "Request hint";
    case "advance_phase":
      return "Advance phase";
    case "accuse":
      return `Accuse ${NPC_NAMES[action.suspectId]}`;
  }
}

function generateReply(state, action, speaker, newlyUnlocked, notes) {
  if (action.type === "accuse") {
    return { speaker: "host", text: generateResolutionReply(state) };
  }
  if (speaker === "host") {
    return { speaker: "host", text: generateHostReply(state, action, newlyUnlocked, notes) };
  }
  return {
    speaker,
    text: generateNpcReply(speaker, state)
  };
}

export async function submitTurn(state, playerInput, provider) {
  const action = await provider.classifyAction({
    playerInput,
    state
  });

  const result = applyAction(state, action);
  let replyText = result.responseContext.fallbackText;

  try {
    replyText = await provider.generateReply({
      state: result.state,
      action: result.action,
      responseContext: result.responseContext
    });
  } catch (error) {
    replyText = `${result.responseContext.fallbackText}\n\n[Provider fallback: ${
      error instanceof Error ? error.message : "unknown provider error"
    }]`;
  }

  const speaker = result.responseContext.speaker;
  const reply = { speaker, text: replyText };
  if (!result.playerTranscriptAdded) {
    result.state.transcript.push({ speaker: "player", text: renderActionForTranscript(result.action) });
  }
  result.state.transcript.push(reply);

  return {
    state: result.state,
    action: result.action,
    reply,
    newlyUnlocked: result.newlyUnlocked
  };
}

export function appendSystemReply(state, text) {
  state.transcript.push({ speaker: "host", text });
  return state;
}

function generateHostReply(state, action, newlyUnlocked, notes) {
  if (action.type === "request_summary") {
    return `Phase ${state.phase}. You have unlocked ${state.unlockedClueIds.length} clues. Strong leads: Chen's public argument, the blackout timing, and the victim's tonic routine.`;
  }
  if (action.type === "request_hint") {
    const tier = state.hintTierByPhase[state.phase] ?? 1;
    if (tier <= 1) {
      return "Put every suspect on the same timeline before you guess. Ask who was where right after dinner.";
    }
    if (tier === 2) {
      return "The public fight may be too obvious. Focus on the victim's habits and the timing of the blackout.";
    }
    if (tier === 3) {
      return "Search the study, then compare that with service corridor movement.";
    }
    return "Bai Yue's calm mask matters less than her access to the capsule routine.";
  }
  if (action.type === "advance_phase") {
    return notes.includes("phase:act_2")
      ? "Act 2 begins. Private spaces open up. You can now search the study, service corridor, and guest suite, and present clues to suspects."
      : "Act 3 begins. Stop gathering and start reconstructing: killer, motive, method, and the decisive clue.";
  }
  if (action.type === "search_scene") {
    if (newlyUnlocked.length === 0) {
      return `You search ${action.sceneId}. Nothing decisive turns up yet.`;
    }
    const names = newlyUnlocked
      .map((clueId) => CASE.clues.find((clue) => clue.id === clueId)?.name)
      .filter(Boolean)
      .join(", ");
    return `You search ${action.sceneId} and uncover: ${names}.`;
  }
  if (action.type === "inspect_item") {
    return `A closer look at ${action.itemId} sharpens the picture. Small details matter more than first impressions here.`;
  }
  return notes.join(" ") || "The host notes the development and urges you to keep comparing stories with evidence.";
}

function generateResolutionReply(state) {
  const result = state.accusationResult;
  if (!result) {
    return "Resolution data is missing.";
  }
  if (result.ending === "perfect") {
    return "You reconstruct the case correctly. Bai Yue poisoned Lin Wei by replacing the tonic capsule, driven by imminent exposure over diverted charity funds.";
  }
  if (result.ending === "partial") {
    return "You reach the right killer, but your reconstruction is incomplete. The decisive chain runs through the capsule routine, the route gap, and the charity records.";
  }
  return "The accusation fails. The logic does not land on the real killer or the real method.";
}

function generateNpcReply(npcId, state) {
  const stage = state.npcStates[npcId]?.disclosureStage ?? "baseline";
  switch (npcId) {
    case "suspect_a_chen_zhen":
      return stage === "baseline"
        ? "Chen Zhen folds his arms. We argued, yes. That makes me loud, not guilty."
        : "Chen Zhen exhales. Everyone keeps replaying that fight. Fewer people ask who had quiet access to Lin after dinner.";
    case "suspect_b_bai_yue":
      return stage === "baseline"
        ? "Bai Yue answers evenly. I will cooperate, but calm is not the same thing as deceit."
        : stage === "guarded"
          ? "Bai Yue pauses. I stepped away briefly. That does not make me a murderer."
          : "Bai Yue's composure slips. Lin Wei was about to ruin lives, and you still speak of him like a victim without history.";
    case "suspect_c_gu_an":
      return stage === "baseline"
        ? "Gu An adjusts his glasses. The blackout damaged the record. I can only tell you what the logs still show."
        : "Gu An lowers his voice. There was a gap in the service corridor coverage. I did not want that failure traced back to me.";
    case "suspect_d_su_nian":
      return stage === "baseline"
        ? "Su Nian studies you. Lin Wei collected leverage the way some people collect art."
        : "Su Nian speaks quietly. His cruelty was never theatrical. It was administrative, intimate, and precise.";
    default:
      return "The suspect says nothing useful.";
  }
}
