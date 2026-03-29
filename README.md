# AI Mystery Game MVP

单人 AI 悬疑推理游戏原型。玩家作为调查者进入案件，通过盘问嫌疑人、搜查场景、查看物品、出示证据和最终指认，完成一局 30-45 分钟的推理体验。

当前版本的核心原则是：

- 模型负责语言表达
- 后端负责事实和状态
- 案件真相、线索解锁、阶段推进、胜负判定都由状态机控制

## 当前能力

- 固定第一案 `Glass House Dinner`
- 4 个嫌疑人 + 1 个主持人
- 三幕流程：
  - Act 1: 初审
  - Act 2: 搜证与对质
  - Act 3: 指认与复盘
- 支持的玩家动作：
  - `ask_npc`
  - `search_scene`
  - `inspect_item`
  - `present_clue`
  - `request_summary`
  - `request_hint`
  - `advance_phase`
  - `accuse`
- 可切换 provider：
  - `mock`
  - `openai`
  - `local`

## 项目结构

```text
docs/         产品文档、案件设计、状态机说明
play/         可试玩 demo
src/          后端领域模型与后续正式架构骨架
```

关键文件：

- [docs/case_001_design.md](docs/case_001_design.md)
- [docs/game_state_machine.md](docs/game_state_machine.md)
- [play/server.mjs](play/server.mjs)
- [play/game.mjs](play/game.mjs)
- [play/providers.mjs](play/providers.mjs)

## 本地试玩

```bash
cp .env.example .env
npm run play
```

浏览器打开：

```bash
http://127.0.0.1:3000
```

## Provider 配置

### 1. Mock 模式

默认可直接运行。

```bash
AI_PROVIDER=mock
```

特点：

- 不依赖任何外部模型
- 适合本地演示状态机和基础流程
- 回复内容是规则 + 模板生成

### 2. OpenAI 模式

使用 OpenAI Responses API。

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-5-mini
```

当前接法：

- 动作归一化：结构化 JSON 输出
- 主持人/NPC 回复：结构化文本输出

### 3. Local 模式

使用 OpenAI-compatible 本地接口，适合 Ollama、vLLM 或其他兼容服务。

```bash
AI_PROVIDER=local
LOCAL_MODEL_BASE_URL=http://127.0.0.1:11434/v1
LOCAL_MODEL_API_KEY=local
LOCAL_MODEL_NAME=qwen2.5:7b-instruct
```

默认假设本地服务支持：

- `POST /chat/completions`

## 环境变量

可参考 [\.env.example](.env.example)：

```bash
AI_PROVIDER=mock
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5-mini
LOCAL_MODEL_BASE_URL=http://127.0.0.1:11434/v1
LOCAL_MODEL_API_KEY=local
LOCAL_MODEL_NAME=qwen2.5:7b-instruct
AI_TIMEOUT_MS=30000
AI_MAX_OUTPUT_TOKENS=280
HOST=127.0.0.1
PORT=3000
```

## 当前状态

已经完成：

- 第一案内容建模
- 基础状态机
- 试玩 server
- 浏览器 demo
- provider 抽象层
- OpenAI / local provider 入口预留

尚未完成：

- 正式数据库持久化
- 正式 API 层重构
- 自动化测试
- 更细粒度的 NPC 问答策略
- 真实线上部署

## 后续计划

1. 把 `play/` 里的 demo 运行时合并进正式后端结构
2. 增加 session 持久化和日志
3. 优化 NPC 问答分流和去重
4. 补全测试与观测
5. 做正式部署和公开试玩
