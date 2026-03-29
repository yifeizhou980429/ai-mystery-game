import type { AIProvider } from "../ai/provider.js";
import { case001 } from "../cases/case-001.js";
import { createInitialSessionState } from "./session.js";
import { applyAction } from "./state-machine.js";
import type { SessionState, TurnOutcome } from "./types.js";

function createSessionId(): string {
  return `session_${Math.random().toString(36).slice(2, 10)}`;
}

export class GameService {
  constructor(private readonly aiProvider: AIProvider) {}

  createSession(): SessionState {
    return createInitialSessionState(case001, createSessionId());
  }

  async submitTurn(sessionState: SessionState, playerInput: string): Promise<TurnOutcome> {
    const action = await this.aiProvider.classifyPlayerAction({
      playerInput,
      sessionState,
      mysteryCase: case001
    });

    const transition = applyAction(case001, sessionState, action);
    const speaker =
      transition.responseMode === "npc"
        ? transition.responseNpcId ?? "host"
        : transition.responseMode === "resolution"
          ? "resolution"
          : "host";

    const replyText = await this.aiProvider.generateReply({
      mysteryCase: case001,
      sessionState: transition.state,
      action,
      systemNotes: transition.systemNotes,
      speaker
    });

    return {
      action,
      transition,
      reply: {
        speaker: speaker === "resolution" ? "host" : speaker,
        text: replyText
      }
    };
  }
}
