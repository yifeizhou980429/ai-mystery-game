# Case 001: Glass House Dinner

## Overview

- Working title: `Glass House Dinner`
- Genre: modern closed-circle social murder mystery
- Intended playtime: `30-45 minutes`
- Player role: investigative reporter invited to cover a charity dinner, then pulled into the murder investigation after the host dies
- Setting: a private glass-walled hilltop residence outside the city during a storm, with all attendees trapped until morning

## Victim

- Name: `Lin Wei`
- Public identity: tech founder, philanthropist, host of the dinner
- Real situation:
  - he was preparing to remove someone from control of a family trust
  - he had discovered a financial irregularity tied to one guest
  - he had privately threatened to expose another guest's past
- Cause of death: acute poisoning delivered shortly before the blackout

## True Solution

- Killer: `Bai Yue`
- Motive:
  - Lin Wei planned to expose that Bai Yue had secretly diverted money from a medical charity account to cover debt from a failed private investment
  - exposure would destroy Bai Yue's public image and send her to prison
  - Bai Yue also believed Lin intended to cut her out of the trust structure that indirectly protected her family
- Method:
  - Bai Yue switched the victim's after-dinner digestive tonic capsule with a poisoned capsule
  - she relied on the routine that Lin always took the tonic after heavy meals
  - the poison acted with a short delay, creating the impression that the later blackout or another confrontation caused the death
- Key evidence:
  - residue inside the capsule case
  - a torn foil backing hidden in a vanity kit
  - timeline contradiction showing Bai Yue had an unaccounted two-minute window near the study bar cabinet

## Design Goals

- A should look most suspicious in Act 1
- B should be the actual killer but initially read as sympathetic and composed
- C should hold the most important timeline inconsistency
- D should drive the emotional reversal and reveal the victim's hidden pressure campaign

## Suspects

- `A: Chen Zhen`
  - victim's former security chief
  - publicly argued with the victim that night
  - appears violent and resentful
- `B: Bai Yue`
  - charity director and trusted family friend
  - presents as calm, rational, and cooperative
  - actual killer
- `C: Gu An`
  - house manager and logistics coordinator
  - knows the movement of guests and staff
  - holds the timeline gap
- `D: Su Nian`
  - victim's former partner and current art curator
  - holds emotional leverage and hidden relationship details

## Three-Act Structure

## Act 1: Incident And Initial Questioning

Player goals:

- learn who the victim is
- meet all four suspects
- identify basic relationships and immediate tensions
- discover at least one contradiction worth following

Available actions:

- `ask_npc`
- `request_summary`
- `request_hint`
- limited `search_scene` for public areas

Required progress to leave Act 1:

- question all four suspects at least once
- unlock at least `2` core clues
- discover at least `1` timeline inconsistency or motive inconsistency

Host beats:

- introduces the dinner, storm, blackout, and body discovery
- frames the suspects and stakes
- nudges the player toward comparing statements rather than guessing early

## Act 2: Search And Confrontation

Player goals:

- search targeted locations
- inspect items
- present evidence to suspects
- force changes in statements

Available actions:

- `ask_npc`
- `search_scene`
- `inspect_item`
- `present_clue`
- `request_summary`
- `request_hint`
- `advance_phase`

Required progress to leave Act 2:

- unlock at least `5` core clues total
- use `present_clue` at least once successfully
- reveal the hidden contradiction around the tonic capsule or Bai Yue's missing time window

Host beats:

- opens new searchable locations
- escalates pressure between suspects
- highlights consequences of evidence

## Act 3: Reconstruction And Accusation

Player goals:

- identify the killer
- explain motive
- explain method
- identify the decisive clue

Available actions:

- `ask_npc`
- `request_summary`
- `request_hint`
- `accuse`

Resolution:

- backend scores the accusation on four axes:
  - killer
  - motive
  - method
  - key evidence
- host delivers tailored ending:
  - full success
  - partial reconstruction
  - wrong accusation

## Core Clue Map

### Public / Early Clues

- `clue_broken_glass`
  - location: dining hall
  - suggests a struggle but is partly misleading
- `clue_argument_audio`
  - location: phone recording from another guest
  - points suspicion toward Chen Zhen
- `clue_blackout_timestamp`
  - location: fuse panel log
  - establishes the blackout occurred after poisoning

### Midgame Clues

- `clue_tonic_case`
  - location: study bar cabinet
  - reveals the victim's capsule routine
- `clue_service_corridor_camera_gap`
  - location: utility terminal
  - shows a missing two-minute window
- `clue_guest_route_notes`
  - location: Gu An's planner
  - contradicts Bai Yue's claimed location
- `clue_charity_transfer`
  - location: victim's tablet
  - reveals financial motive

### Late / Confrontation Clues

- `clue_torn_foil`
  - location: Bai Yue's vanity kit
  - matches capsule packaging
- `clue_lab_residue_report`
  - unlocked after inspecting tonic case deeply
  - confirms poison trace
- `clue_unsent_message`
  - location: victim's draft email
  - shows imminent exposure threat against Bai Yue

## Timeline Of Truth

### Before Dinner

- Lin Wei prepared a draft message documenting charity fund diversion
- Bai Yue learned Lin intended to confront her privately after dinner
- Su Nian argued with Lin earlier about his manipulative behavior toward guests

### During Dinner

- Chen Zhen had a loud argument with Lin Wei in front of others
- this deliberately or accidentally makes Chen look like the obvious suspect
- Bai Yue left the table briefly under the pretext of taking a call
- she switched the tonic capsule in the study area

### Just Before Death

- Lin Wei took the tonic after dessert
- symptoms started subtly
- blackout happened later, creating confusion about the exact cause

### After Death

- Gu An noticed a route inconsistency but hid it to avoid blame for security failures
- Su Nian concealed an emotional confrontation that, while not murderous, made her look guilty

## Red Herrings

- Chen's public argument and threatening language
- Su Nian's private confrontation in the hallway
- blackout timing suggesting sabotage caused the death
- a missing letter opener that implies stabbing or physical attack

## Essential Information Distribution

- Chen Zhen:
  - gives motive-looking hostility
  - knows victim had enemies and was afraid recently
- Bai Yue:
  - gives false calm and partial cooperation
  - knows the victim's medical routine
- Gu An:
  - controls timeline fragments
  - knows movement records and access paths
- Su Nian:
  - knows emotional secrets, coercion, and relationship pressure

## Hint Strategy

Low-spoiler hints:

- point player toward comparing exact times
- point player toward objects tied to the victim's routine
- suggest presenting a discovered clue back to a suspect

Medium-spoiler hints:

- note that the apparent public conflict may be too obvious
- highlight that calm behavior does not mean low opportunity

High-spoiler hints:

- direct attention to the capsule case and Bai Yue's movement gap

## Accusation Scoring Rules

- Full success:
  - correct killer
  - motive broadly correct
  - method broadly correct
  - names a valid key clue
- Partial success:
  - correct killer but weak or incomplete explanation
- Failure:
  - wrong killer, even if some surrounding details are correct

## MVP Content Constraints

- do not generate new suspects
- do not allow the player to leave the house grounds
- do not create surprise supernatural twists
- all crucial deductions must be grounded in explicit clues, not pure model improvisation
