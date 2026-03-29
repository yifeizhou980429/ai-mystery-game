import { CASE } from "./data.mjs";
import { classifyAction } from "./game.mjs";

const ACTION_SCHEMA = {
  name: "player_action",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["type"],
    properties: {
      type: {
        type: "string",
        enum: [
          "ask_npc",
          "search_scene",
          "inspect_item",
          "present_clue",
          "request_summary",
          "request_hint",
          "advance_phase",
          "accuse"
        ]
      },
      npcId: {
        type: "string",
        enum: CASE.suspects.map((suspect) => suspect.id)
      },
      sceneId: {
        type: "string",
        enum: ["dining_hall", "terrace", "study", "service_corridor", "control_room", "guest_suite_b"]
      },
      itemId: {
        type: "string",
        enum: CASE.clues.map((clue) => clue.id)
      },
      clueId: {
        type: "string",
        enum: CASE.clues.map((clue) => clue.id)
      },
      question: {
        type: "string"
      },
      prompt: {
        type: "string"
      },
      suspectId: {
        type: "string",
        enum: CASE.suspects.map((suspect) => suspect.id)
      },
      motive: {
        type: "string"
      },
      method: {
        type: "string"
      },
      keyClueId: {
        type: "string",
        enum: CASE.clues.map((clue) => clue.id)
      }
    }
  }
};

const DIALOGUE_SCHEMA = {
  name: "dialogue_turn",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["text"],
    properties: {
      text: {
        type: "string"
      }
    }
  }
};

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function clampText(text, maxLength = 700) {
  return typeof text === "string" ? text.trim().slice(0, maxLength) : "";
}

function getProviderConfig() {
  return {
    mode: process.env.AI_PROVIDER || "mock",
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    openaiModel: process.env.OPENAI_MODEL || "gpt-5-mini",
    localBaseUrl: process.env.LOCAL_MODEL_BASE_URL || "http://127.0.0.1:11434/v1",
    localApiKey: process.env.LOCAL_MODEL_API_KEY || "local",
    localModel: process.env.LOCAL_MODEL_NAME || "qwen2.5:7b-instruct",
    timeoutMs: Number(process.env.AI_TIMEOUT_MS || 30000),
    maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 280)
  };
}

function buildStateDigest(state) {
  return {
    phase: state.phase,
    turnCount: state.turnCount,
    canAdvancePhase: state.canAdvancePhase,
    canAccuse: state.canAccuse,
    unlockedClueIds: state.unlockedClueIds,
    discoveredFactIds: state.discoveredFactIds,
    askedNpcIds: state.askedNpcIds,
    npcStates: state.npcStates
  };
}

function getSuspectProfile(speaker) {
  return CASE.suspects.find((suspect) => suspect.id === speaker) || null;
}

function buildDialoguePayload(state, action, responseContext) {
  const suspectProfile = responseContext.speaker === "host" ? null : getSuspectProfile(responseContext.speaker);

  return {
    caseTitle: CASE.title,
    caseSynopsis: CASE.synopsis,
    speaker: responseContext.speaker,
    action,
    state: buildStateDigest(state),
    hostStyle: CASE.hostStyle,
    suspectProfile,
    newlyUnlockedClues: responseContext.newlyUnlocked,
    visibleClues: CASE.clues
      .filter((clue) => state.unlockedClueIds.includes(clue.id))
      .map((clue) => ({
        id: clue.id,
        name: clue.name,
        description: clue.description
      })),
    systemNotes: responseContext.notes,
    fallbackText: responseContext.fallbackText
  };
}

function buildOpenAITextFormat(schemaObject) {
  return {
    format: {
      type: "json_schema",
      json_schema: schemaObject
    }
  };
}

async function postJson(url, body, headers, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });

    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || data?.error || `HTTP ${response.status}`;
      throw new Error(message);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeAction(rawAction, playerInput) {
  if (!rawAction || typeof rawAction !== "object") {
    return classifyAction(playerInput);
  }

  if (rawAction.type === "ask_npc" && rawAction.npcId && rawAction.question) {
    return {
      type: "ask_npc",
      npcId: rawAction.npcId,
      question: clampText(rawAction.question, 400) || playerInput
    };
  }

  if (rawAction.type === "search_scene" && rawAction.sceneId) {
    return {
      type: "search_scene",
      sceneId: rawAction.sceneId
    };
  }

  if (rawAction.type === "inspect_item" && rawAction.itemId) {
    return {
      type: "inspect_item",
      itemId: rawAction.itemId
    };
  }

  if (rawAction.type === "present_clue" && rawAction.npcId && rawAction.clueId) {
    return {
      type: "present_clue",
      npcId: rawAction.npcId,
      clueId: rawAction.clueId,
      prompt: clampText(rawAction.prompt || playerInput, 400)
    };
  }

  if (rawAction.type === "request_summary" || rawAction.type === "request_hint" || rawAction.type === "advance_phase") {
    return {
      type: rawAction.type
    };
  }

  if (rawAction.type === "accuse" && rawAction.suspectId && rawAction.motive && rawAction.method && rawAction.keyClueId) {
    return {
      type: "accuse",
      suspectId: rawAction.suspectId,
      motive: clampText(rawAction.motive, 400),
      method: clampText(rawAction.method, 400),
      keyClueId: rawAction.keyClueId
    };
  }

  return classifyAction(playerInput);
}

class MockProvider {
  constructor(config) {
    this.config = config;
  }

  async classifyAction({ playerInput }) {
    return classifyAction(playerInput);
  }

  async generateReply({ responseContext }) {
    return responseContext.fallbackText;
  }
}

class OpenAIResponsesProvider {
  constructor(config) {
    this.config = config;
    if (!config.openaiApiKey) {
      throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
    }
  }

  async classifyAction({ playerInput, state }) {
    const prompt = [
      "Convert the player's input into one valid game action.",
      "Return only JSON matching the schema.",
      "Prefer request_summary/request_hint/advance_phase only when the input clearly asks for that.",
      "Do not invent unavailable scenes, clues, or suspects.",
      `Player input: ${playerInput}`,
      `Game state: ${JSON.stringify(buildStateDigest(state))}`
    ].join("\n");

    const data = await postJson(
      "https://api.openai.com/v1/responses",
      {
        model: this.config.openaiModel,
        instructions:
          "You normalize player input for a detective game. Return exactly one action in strict JSON. Use only available suspects, clues, and scenes.",
        input: prompt,
        max_output_tokens: 220,
        text: buildOpenAITextFormat(ACTION_SCHEMA)
      },
      {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.openaiApiKey}`
      },
      this.config.timeoutMs
    );

    const text = data.output_text || data.output?.[0]?.content?.[0]?.text || "";
    return normalizeAction(parseJson(text), playerInput);
  }

  async generateReply({ state, action, responseContext }) {
    const instructions = [
      "You are writing one turn of a single-player murder mystery game.",
      "Backend truth is authoritative. Never contradict the provided state.",
      "Do not reveal clues or facts that are not already visible in state.",
      "Stay concise: 1 short paragraph, at most 120 words.",
      "If the speaker is a suspect, answer in first person as that suspect.",
      "If the speaker is host, guide the player and reflect newly unlocked clues or phase changes without spoiling the solution.",
      "Do not repeat the fallback text verbatim unless the payload leaves you no better option."
    ].join("\n");

    const prompt = JSON.stringify(buildDialoguePayload(state, action, responseContext), null, 2);

    const data = await postJson(
      "https://api.openai.com/v1/responses",
      {
        model: this.config.openaiModel,
        instructions,
        input: prompt,
        max_output_tokens: this.config.maxOutputTokens,
        text: buildOpenAITextFormat(DIALOGUE_SCHEMA)
      },
      {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.openaiApiKey}`
      },
      this.config.timeoutMs
    );

    const rawText = data.output_text || data.output?.[0]?.content?.[0]?.text || "";
    const parsed = parseJson(rawText);
    return clampText(parsed?.text || responseContext.fallbackText, 900);
  }
}

class CompatibleLocalProvider {
  constructor(config) {
    this.config = config;
  }

  async classifyAction({ playerInput, state }) {
    const system = [
      "You classify player input for a detective game.",
      "Return JSON only.",
      "Use exactly one supported action.",
      `Supported schema: ${JSON.stringify(ACTION_SCHEMA.schema)}`
    ].join("\n");

    const user = JSON.stringify(
      {
        playerInput,
        state: buildStateDigest(state)
      },
      null,
      2
    );

    const data = await postJson(
      `${this.config.localBaseUrl.replace(/\/$/, "")}/chat/completions`,
      {
        model: this.config.localModel,
        temperature: 0,
        response_format: {
          type: "json_object"
        },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      },
      {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.localApiKey}`
      },
      this.config.timeoutMs
    );

    const text = data.choices?.[0]?.message?.content || "";
    return normalizeAction(parseJson(text), playerInput);
  }

  async generateReply({ state, action, responseContext }) {
    const system = [
      "You write one turn of dialogue for a single-player mystery game.",
      "Never reveal hidden truth not present in state.",
      "Keep the reply under 120 words.",
      "Stay in character when the speaker is a suspect."
    ].join("\n");

    const user = JSON.stringify(buildDialoguePayload(state, action, responseContext), null, 2);

    const data = await postJson(
      `${this.config.localBaseUrl.replace(/\/$/, "")}/chat/completions`,
      {
        model: this.config.localModel,
        temperature: 0.6,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      },
      {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.localApiKey}`
      },
      this.config.timeoutMs
    );

    return clampText(data.choices?.[0]?.message?.content || responseContext.fallbackText, 900);
  }
}

export function createProvider() {
  const config = getProviderConfig();

  if (config.mode === "openai") {
    return new OpenAIResponsesProvider(config);
  }

  if (config.mode === "local") {
    return new CompatibleLocalProvider(config);
  }

  return new MockProvider(config);
}

export function getPublicProviderInfo() {
  const config = getProviderConfig();
  return {
    mode: config.mode,
    model: config.mode === "openai" ? config.openaiModel : config.mode === "local" ? config.localModel : "mock-v1",
    localBaseUrl: config.mode === "local" ? config.localBaseUrl : null
  };
}

export function describeProviderEnv() {
  const config = getProviderConfig();
  return {
    mode: config.mode,
    openaiModel: config.openaiModel,
    localModel: config.localModel,
    localBaseUrl: config.localBaseUrl,
    timeoutMs: config.timeoutMs,
    maxOutputTokens: config.maxOutputTokens
  };
}
