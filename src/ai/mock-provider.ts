import type { AIProvider, ActionClassificationInput, DialogueGenerationInput, ProviderConfig } from "./provider.js";
import type { ClueId, NpcId, PlayerAction } from "../game/types.js";

function includesAny(text: string, patterns: string[]): boolean {
  const normalized = text.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern));
}

function pickNpcId(text: string): NpcId {
  const normalized = text.toLowerCase();

  if (includesAny(normalized, ["chen", "陈", "a"])) {
    return "suspect_a_chen_zhen";
  }

  if (includesAny(normalized, ["bai", "白", "b"])) {
    return "suspect_b_bai_yue";
  }

  if (includesAny(normalized, ["gu", "顾", "c"])) {
    return "suspect_c_gu_an";
  }

  return "suspect_d_su_nian";
}

function pickClueId(text: string): ClueId {
  const normalized = text.toLowerCase();

  if (includesAny(normalized, ["audio", "录音", "argument"])) {
    return "clue_argument_audio";
  }

  if (includesAny(normalized, ["blackout", "fuse", "停电"])) {
    return "clue_blackout_timestamp";
  }

  if (includesAny(normalized, ["tonic", "capsule", "药"])) {
    return "clue_tonic_case";
  }

  if (includesAny(normalized, ["transfer", "charity", "账目"])) {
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

export class MockProvider implements AIProvider {
  readonly config: ProviderConfig = {
    provider: "mock",
    model: "mock-v1",
    temperature: 0,
    maxOutputTokens: 300,
    timeoutMs: 1000,
    jsonSchemaMode: true
  };

  async classifyPlayerAction(input: ActionClassificationInput): Promise<PlayerAction> {
    const text = input.playerInput.trim().toLowerCase();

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
        motive: input.playerInput,
        method: input.playerInput,
        keyClueId: pickClueId(text)
      };
    }

    if (includesAny(text, ["出示", "present", "给他看", "evidence"])) {
      return {
        type: "present_clue",
        npcId: pickNpcId(text),
        clueId: pickClueId(text),
        prompt: input.playerInput
      };
    }

    if (includesAny(text, ["查看", "inspect", "检查"])) {
      return {
        type: "inspect_item",
        itemId: pickClueId(text)
      };
    }

    if (includesAny(text, ["搜", "search", "调查", "look around"])) {
      if (includesAny(text, ["study", "书房"])) {
        return { type: "search_scene", sceneId: "study" };
      }

      if (includesAny(text, ["corridor", "走廊", "service"])) {
        return { type: "search_scene", sceneId: "service_corridor" };
      }

      if (includesAny(text, ["control", "配电", "机房"])) {
        return { type: "search_scene", sceneId: "control_room" };
      }

      if (includesAny(text, ["suite", "客房"])) {
        return { type: "search_scene", sceneId: "guest_suite_b" };
      }

      return { type: "search_scene", sceneId: "dining_hall" };
    }

    return {
      type: "ask_npc",
      npcId: pickNpcId(text),
      question: input.playerInput
    };
  }

  async generateReply(input: DialogueGenerationInput): Promise<string> {
    if (input.speaker === "host") {
      return this.generateHostReply(input);
    }

    if (input.speaker === "resolution") {
      return this.generateResolutionReply(input);
    }

    return this.generateNpcReply(input.speaker, input);
  }

  private generateHostReply(input: DialogueGenerationInput): string {
    const notes = input.systemNotes.join(" ");

    if (input.action.type === "request_summary") {
      return "目前已知信息集中在三条线上：公开冲突、停电时间，以及受害者饭后固定服用胶囊的习惯。下一步最好把时间线和物证对上。";
    }

    if (input.action.type === "request_hint") {
      const tier = input.sessionState.hintTierByPhase[input.sessionState.phase] ?? 1;
      if (tier <= 1) {
        return "你还没有把所有人的说法放到同一条时间线上。优先比较谁说自己当时在哪里。";
      }

      if (tier === 2) {
        return "别只盯着公开争吵。真正有价值的是案发前后那几分钟里，谁接触过受害者的固定习惯。";
      }

      return "把注意力放到胶囊盒、路线缺口，以及白玥为什么要改口。";
    }

    return `主持人记录了这一步。${notes}`.trim();
  }

  private generateResolutionReply(input: DialogueGenerationInput): string {
    const result = input.sessionState.accusationResult;

    if (!result) {
      return "结算数据缺失。";
    }

    if (result.ending === "perfect") {
      return "你的重建基本正确。白玥利用林炜饭后服用胶囊的习惯完成投毒，动机则来自即将曝光的慈善账目问题。";
    }

    if (result.ending === "partial") {
      return "你锁定了正确的凶手，但复原还不完整。关键在于胶囊被替换，以及白玥面临的财务曝光压力。";
    }

    return "这次指认失败。你的推理抓住了一些矛盾，但没有落到真正的作案人和作案路径上。";
  }

  private generateNpcReply(npcId: NpcId, input: DialogueGenerationInput): string {
    const npcState = input.sessionState.npcStates[npcId];

    switch (npcId) {
      case "suspect_a_chen_zhen":
        return npcState.disclosureStage === "baseline"
          ? "陈振冷冷地说：我和林炜吵过，这谁都知道。但吵架不等于杀人。"
          : "陈振皱眉：你们总盯着那段争吵，却没人去查停电前到底谁靠近过书房。";
      case "suspect_b_bai_yue":
        return npcState.disclosureStage === "baseline"
          ? "白玥语气平稳：如果你想查，我会配合。但别把冷静误解成心虚。"
          : npcState.disclosureStage === "guarded"
            ? "白玥停顿了一下：我只是短暂离开过原位，那不能说明什么。"
            : "白玥的镇定出现裂缝：林炜不是无辜的人。你根本不知道他那晚准备毁掉谁。";
      case "suspect_c_gu_an":
        return npcState.disclosureStage === "baseline"
          ? "顾安推了推眼镜：记录并不完整，停电让很多流程都乱了。"
          : "顾安压低声音：服务走廊那两分钟确实有问题，我本来不想把这件事说出来。";
      case "suspect_d_su_nian":
        return npcState.disclosureStage === "baseline"
          ? "苏念看着你：林炜擅长让每个人都觉得自己欠他一笔账。"
          : "苏念轻声说：真正危险的从来不是他的脾气，是他握着别人秘密时那种笃定。";
    }
  }
}
