# MVP Delivery Plan

## Goal

Ship one playable single-player investigation case with:

- one complete beginning-to-end session flow
- four suspects
- one host narrator
- backend-controlled truth and progression
- provider-swappable AI integration

## Phase 1: Content Foundation

Deliverables:

- `docs/case_001_design.md`
- `docs/case_001_suspects.json`
- first pass clue list
- first pass fact list

Tasks:

- finalize killer, motive, method, and key evidence
- finalize all suspect secrets and lies
- map every core clue to a scene and unlock rule
- define the minimum clues needed for phase advancement

Exit criteria:

- the whole case can be solved on paper without the model
- every important deduction is supported by at least one explicit clue

## Phase 2: Backend Domain Model

Deliverables:

- session state types
- clue and fact schemas
- action schemas
- action validation service
- state transition service

Tasks:

- implement canonical action types
- implement phase rules
- implement accusation scoring
- implement clue unlock logic
- implement replay-safe interaction logging

Exit criteria:

- a full match can be simulated in tests without any model calls

## Phase 3: AI Abstraction Layer

Deliverables:

- `AIProvider` interface
- `MockProvider`
- `OpenAIProvider` placeholder
- prompt/context builders for host and NPC

Tasks:

- separate action classification from dialogue generation
- define JSON schemas for structured outputs
- define timeout and retry behavior
- define provider config surface

Exit criteria:

- the app can run entirely on `MockProvider`
- provider switching requires config change only

## Phase 4: API And Game Loop

Deliverables:

- endpoint to create a game session
- endpoint to submit a turn
- endpoint to fetch session state
- endpoint to submit accusation

Tasks:

- wire input -> action -> validation -> state transition -> response
- persist logs and visible state
- return UI-friendly payloads

Exit criteria:

- one player can complete a full game through API calls alone

## Phase 5: Frontend MVP

Deliverables:

- start screen
- main investigation screen
- accusation screen
- resolution screen

Tasks:

- render dialogue timeline
- render clue inventory
- render suspect list
- render current phase and available actions
- include development debug panel

Exit criteria:

- one user can play from start to finish without developer intervention

## Phase 6: Quality And Stability

Deliverables:

- state machine tests
- action classification tests
- accusation scoring tests
- observability wiring

Tasks:

- add Sentry
- add PostHog events
- validate no premature spoiler leakage in common paths
- tune output length and fallback copy

Exit criteria:

- no critical blocker in a five-run internal playtest
- all core state transitions covered by tests

## Suggested Week-by-Week Sequence

### Week 1

- finish content docs
- finalize schemas
- create backend project skeleton

### Week 2

- implement state machine
- implement mock-driven game loop
- stand up database tables

### Week 3

- build minimal frontend
- connect API flow
- enable full local playthrough

### Week 4

- connect real AI provider
- add logs, metrics, and error capture
- run playtests and tune prompts plus unlock rules

## Definition Of Done For MVP

- a player can start a new game
- the player can question all four suspects
- the player can search scenes and inspect clues
- the player can present evidence to suspects
- the player can submit an accusation
- the backend produces a deterministic score
- the host generates a final reveal
- the same case remains logically consistent across repeated runs
