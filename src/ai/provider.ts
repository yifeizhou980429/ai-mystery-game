import type { MysteryCase } from "../game/types.js";
import type { PlayerAction, SessionState } from "../game/types.js";

export type ProviderConfig = {
  provider: "mock" | "openai" | "local";
  model: string;
  temperature: number;
  maxOutputTokens: number;
  timeoutMs: number;
  jsonSchemaMode: boolean;
};

export type ActionClassificationInput = {
  playerInput: string;
  sessionState: SessionState;
  mysteryCase: MysteryCase;
};

export type DialogueGenerationInput = {
  mysteryCase: MysteryCase;
  sessionState: SessionState;
  action: PlayerAction;
  systemNotes: string[];
  speaker: "host" | "resolution" | SessionState["askedNpcIds"][number];
};

export interface AIProvider {
  readonly config: ProviderConfig;
  classifyPlayerAction(input: ActionClassificationInput): Promise<PlayerAction>;
  generateReply(input: DialogueGenerationInput): Promise<string>;
}
