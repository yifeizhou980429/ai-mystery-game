# Game State Machine

## Purpose

This document defines the backend authority for one match of the AI mystery game. The model never decides truth, clue existence, unlock rules, or win conditions.

## Core Principles

- backend owns facts
- backend owns progression
- backend validates every player action
- model only renders language from allowed state slices

## Session State

Each `game_session` should be able to reconstruct the whole playthrough from stored state plus logs.

Suggested session state shape:

```ts
type Phase = "act_1" | "act_2" | "act_3" | "resolved";

type SessionState = {
  sessionId: string;
  caseId: string;
  phase: Phase;
  turnCount: number;
  askedNpcIds: string[];
  unlockedClueIds: string[];
  inspectedItemIds: string[];
  discoveredFactIds: string[];
  presentedCluePairs: Array<{
    clueId: string;
    npcId: string;
  }>;
  triggeredEventIds: string[];
  canAdvancePhase: boolean;
  canAccuse: boolean;
  accusationResult?: {
    killerCorrect: boolean;
    motiveCorrect: boolean;
    methodCorrect: boolean;
    keyEvidenceCorrect: boolean;
    score: number;
  };
};
```

## Canonical Player Actions

Every natural-language input must be normalized into exactly one supported action.

```ts
type PlayerAction =
  | {
      type: "ask_npc";
      npcId: string;
      question: string;
    }
  | {
      type: "search_scene";
      sceneId: string;
    }
  | {
      type: "inspect_item";
      itemId: string;
    }
  | {
      type: "present_clue";
      npcId: string;
      clueId: string;
      prompt?: string;
    }
  | {
      type: "request_summary";
    }
  | {
      type: "request_hint";
    }
  | {
      type: "advance_phase";
    }
  | {
      type: "accuse";
      suspectId: string;
      motive: string;
      method: string;
      keyClueId: string;
    };
```

## Action Validation Rules

### `ask_npc`

- allowed in `act_1`, `act_2`, `act_3`
- `npcId` must be one of the four active suspects
- increments `turnCount`
- adds `npcId` to `askedNpcIds` if first contact
- may reveal a fact only if the backend determines the fact is currently allowed

### `search_scene`

- allowed in `act_1` only for public scenes
- allowed in `act_2` for all unlocked scenes
- blocked in `act_3`
- unlocks zero or more clue ids based on:
  - current phase
  - prior clue dependencies
  - whether the scene has already been exhausted

### `inspect_item`

- allowed only if the item or clue is already visible to the player
- may reveal derived facts or forensic interpretations
- can unlock follow-up clues

### `present_clue`

- allowed only if `clueId` is already unlocked
- allowed in `act_2` and `act_3`
- may change an NPC statement state from:
  - deny
  - deflect
  - partial admission
  - near confession

### `request_summary`

- allowed in all unresolved phases
- does not directly change truth state
- may return:
  - known facts
  - open questions
  - suggested next directions

### `request_hint`

- allowed in all unresolved phases
- backend computes hint level based on current stuckness
- must avoid direct spoiler unless the configured hint depth permits it

### `advance_phase`

- from `act_1` to `act_2` requires:
  - all four suspects asked at least once
  - at least `2` core clues unlocked
  - at least one contradiction fact discovered
- from `act_2` to `act_3` requires:
  - at least `5` core clues unlocked
  - at least one successful `present_clue`
  - poisoning path or Bai Yue timeline gap partially exposed
- blocked otherwise with host explanation

### `accuse`

- allowed only in `act_3`
- requires non-empty:
  - `suspectId`
  - `motive`
  - `method`
  - `keyClueId`
- triggers final scoring
- transitions phase to `resolved`

## Facts

Facts are backend-authored truth fragments. They should not be inferred live by the model.

Suggested fact categories:

- `victim_profile`
- `motive`
- `timeline`
- `relationship`
- `forensic`
- `behavioral`
- `contradiction`

Each fact should include:

```ts
type Fact = {
  id: string;
  caseId: string;
  category: string;
  text: string;
  hiddenFromPlayer: boolean;
  discoverable: boolean;
  unlockConditions: string[];
  providerScope: Array<"host" | "npc" | "summary" | "resolution">;
};
```

## Clues

Clues are player-facing evidence objects.

```ts
type Clue = {
  id: string;
  caseId: string;
  sceneId: string;
  name: string;
  description: string;
  type: "object" | "document" | "forensic" | "timeline" | "digital";
  isCore: boolean;
  unlockConditions: string[];
  followUpFactIds: string[];
  canPresentToNpcIds: string[];
};
```

## NPC Statement State

For each suspect, track confrontation progress separately.

```ts
type NpcStatementState = {
  npcId: string;
  pressureLevel: number;
  disclosureStage: "baseline" | "guarded" | "shaken" | "cornered";
  revealedFactIds: string[];
};
```

Rules:

- `pressureLevel` increases when the player presents relevant clues
- wrong or irrelevant clue presentation does not increase pressure
- disclosure stage gates which conditional lines the provider may generate

## Host Context Builder

The host reply generator should receive only:

- current phase
- recent player action
- currently known facts
- currently visible clues
- allowed next actions
- optional tone directive

The host should never receive:

- full hidden truth unless generating final resolution
- clues not yet unlocked
- future phase-only events

## NPC Context Builder

An NPC reply generator should receive only:

- suspect profile
- current disclosure stage
- relevant unlocked clues that involve that suspect
- facts that suspect is allowed to mention now
- the player question or presented clue

An NPC should never receive:

- another suspect's backend-only secrets
- direct "you are the killer" style truth labels
- unrevealed future evidence

## Hint Engine

Hint generation should be computed by code first, then rendered by the model.

Suggested hint tiers:

- tier 1:
  - suggest an unexplored suspect or scene
- tier 2:
  - point to a contradiction category
- tier 3:
  - point to a specific item or route
- tier 4:
  - point to the correct suspect or poisoning mechanism

Default MVP behavior:

- first hint request in a phase gives tier 1
- repeated requests escalate one tier at a time

## Resolution Logic

Score accusation on four dimensions:

```ts
type AccusationScore = {
  killerCorrect: boolean;
  motiveCorrect: boolean;
  methodCorrect: boolean;
  keyEvidenceCorrect: boolean;
  score: number;
  ending: "perfect" | "partial" | "failed";
};
```

Suggested score weights:

- killer: `40`
- motive: `20`
- method: `20`
- key evidence: `20`

Suggested ending rules:

- `perfect`: score >= `80` and killer correct
- `partial`: score >= `40` and killer correct
- `failed`: killer incorrect

## Recommended API Flow

For every player turn:

1. accept raw player input
2. classify into `PlayerAction` via AI provider or mock provider
3. validate action against current `SessionState`
4. execute state transition
5. build scoped context for host or NPC
6. generate response text
7. persist:
   - action
   - state delta
   - visible clues unlocked
   - facts discovered
   - AI call metadata
8. return UI payload

## Required Logs

Persist these for replay and debugging:

- raw player input
- normalized action
- validation result
- state before and after
- clues unlocked
- facts discovered
- AI provider used
- model name
- token counts if available
- latency

## MVP Non-Goals

- no freeform action execution outside the canonical action list
- no agent-to-agent autonomous conversations
- no hidden dynamic rewriting of the true solution mid-session
- no procedural clue generation at runtime
