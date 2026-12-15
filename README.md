# base-unit-experience

Experience for civ-clone units: what a unit has earned towards its next promotion, the levels it owes, the rule types
a game's experience is made of, and builders for Civilization IV's numbers.

Importing this package registers nothing. A game, or an add-on such as Promotions, registers what it wants.

## State

`UnitExperience` (a unit, its experience and the levels it has taken) is kept in the `base-unit-experience:units`
extension (`unitExperience`), so it's saved and loaded with the game. An entry is made only when a unit first gains
experience: reading a unit's experience makes none, so a game in which no unit gains any writes nothing.

## Helpers

Each takes `{ experienceRegistry, ruleRegistry }` (`experienceDependencies(game)`), both or neither: with neither it
reads the shared game's.

- `experienceOf(unit)`, `levelsTakenOf(unit)`;
- `levelOf(unit)`, the highest level its experience reaches, and `levelsOwed(unit)`, those reached and not yet taken;
- `levelThreshold(unit, level)`, `nextLevelAt(unit)` (for "Experience 7 / 10") and `experienceToNextLevel(unit)`;
- `gainExperience(unit, amount, cause, dependencies, { other, modified })`, `gainFreeExperience(unit, cause)`;
- `takeLevel(unit)`, as choosing a promotion does, and `forgetExperience(unit)`.

Only a unit whose type has a promotion class (core-unit-promotion's `PromotionClass`) gains experience, so a
non-combatant never has any. Experience is deterministic: no random number is drawn.

## Rule types

- `BattleExperience (unit, other, action, outcome) => number`, added up;
- `ExperienceCap (unit, other) => number | undefined`, the lowest counts (barbarians);
- `FreeExperience (unit, cause) => number`, added up;
- `ExperienceModifier (unit, cause) => percent`, added up;
- `LevelThreshold (unit, level) => xp`, the first answer;
- `ExperienceGained (unit, amount, cause)`.

## Rules

- `registerExperience(game)`: `UnitExperience` as a class a save can name, and `experienceRules`: experience a
  `GrantPromotion` rule gives in place of a promotion (`ExperienceAwarded`), and forgetting a destroyed unit's, or that
  of a unit that has all its promotions taken (`PromotionsRevoked`, as a unit that changes sides and starts afresh).
- `battleExperienceRules(game, { id, priority })`: a `Defeated` rule giving the winner of a battle its
  `BattleExperience`, `High` by default so it reads both units before the loser is destroyed.
- `freeExperienceRules(game)`: a `Created` rule giving a new unit its `FreeExperience`.

A battle that both sides survive has no rule in core-unit yet. When a resolver that allows one adds a `Fought` rule,
a rule here can give each survivor its `BattleExperience` for `survived`.

## Civilization IV's numbers

- `strengthExperienceRules(game, { strengths })`: a winning attacker gains `clamp(round(4 × D / A), 1, 10)`, a winning
  defender `clamp(round(2 × A / D), 1, 10)`, at the strengths the battle was fought at (`attackStrengths` by default,
  or base-combat-rounds' `roundsStrengths`);
- `experienceCapRules({ cap: 10, appliesTo })`;
- `squaredLevelThresholdRules()`: level n at n² + 1, so 2, 5, 10, 17, 26.

`experienceAdditionalData(game)` gives a unit's `experience` (`{ xp, next, levels, owed }`) for a client, for its
player alone.
