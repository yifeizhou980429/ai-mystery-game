export { MockProvider } from "./ai/mock-provider.js";
export type { AIProvider, ProviderConfig } from "./ai/provider.js";
export { case001 } from "./cases/case-001.js";
export { GameService } from "./game/game-service.js";
export { createInitialSessionState } from "./game/session.js";
export { applyAction, validateAction } from "./game/state-machine.js";
export type {
  AccusationScore,
  Clue,
  ClueId,
  FactId,
  MysteryCase,
  NpcId,
  Phase,
  PlayerAction,
  SessionState,
  StateTransitionResult,
  Suspect,
  TurnOutcome
} from "./game/types.js";
