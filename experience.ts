import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import { UnitExperienceRegistry, unitExperience } from './UnitExperience';
import ExperienceCap from './Rules/ExperienceCap';
import ExperienceCause from './ExperienceCause';
import ExperienceGained from './Rules/ExperienceGained';
import ExperienceModifier from './Rules/ExperienceModifier';
import FreeExperience from './Rules/FreeExperience';
import LevelThreshold from './Rules/LevelThreshold';
import Unit from '@civ-clone/core-unit/Unit';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { firstAnswer } from '@civ-clone/core-unit-promotion/promotions';
import { promotionClassOf } from '@civ-clone/core-unit-promotion/allowed';

/** What the helpers read: a game's rules and its units' experience. The shared game's, without. */
export interface ExperienceDependencies {
  experienceRegistry?: UnitExperienceRegistry;
  ruleRegistry?: RuleRegistry;
}

/** What a game is to the helpers: its rules, and its extensions. */
export interface ExperienceGame {
  rules: RuleRegistry;
  extension(extension: typeof unitExperience): UnitExperienceRegistry;
}

/** The dependencies of `game`, for the helpers. */
export const experienceDependencies = (
  game: ExperienceGame
): Required<ExperienceDependencies> => ({
  experienceRegistry: game.extension(unitExperience),
  ruleRegistry: game.rules,
});

/**
 * Both registries, or the shared game's. One alone is refused: a game's rules with the shared game's experience (or
 *  the other way round) would keep one game's experience in another.
 */
const resolve = ({
  experienceRegistry,
  ruleRegistry,
}: ExperienceDependencies): Required<ExperienceDependencies> => {
  if ((experienceRegistry === undefined) !== (ruleRegistry === undefined)) {
    throw new TypeError(
      'base-unit-experience: pass both `experienceRegistry` and `ruleRegistry` (`experienceDependencies(game)`), or neither.'
    );
  }

  return {
    experienceRegistry:
      experienceRegistry ?? defaultGame.extension(unitExperience),
    ruleRegistry: ruleRegistry ?? ruleRegistryInstance,
  };
};

/** The most levels a unit is counted as reaching, so that a threshold rule that never runs out can't hang a game. */
export const MAXIMUM_LEVEL = 1000;

const sum = (values: (number | void | undefined)[]): number =>
  values.reduce(
    (total: number, value: number | void | undefined): number =>
      typeof value === 'number' && Number.isFinite(value)
        ? total + value
        : total,
    0
  );

/**
 * Whether `unit` can gain experience: it isn't destroyed, and its type has a promotion class (`PromotionClass`), so
 *  there is something its experience could buy. A non-combatant, which a game gives no class, never has any.
 */
export const canGainExperience = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): boolean =>
  !unit.destroyed() &&
  promotionClassOf(<typeof Unit>unit.constructor, {
    ruleRegistry: resolve(dependencies).ruleRegistry,
  }) !== null;

/** `unit`'s experience: 0 for one that has gained none. */
export const experienceOf = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number =>
  resolve(dependencies).experienceRegistry.getByUnit(unit)?.xp() ?? 0;

/** How many levels `unit` has taken. */
export const levelsTakenOf = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number =>
  resolve(dependencies).experienceRegistry.getByUnit(unit)?.levelsTaken() ?? 0;

/**
 * The experience `unit` needs in all to reach `level` (`LevelThreshold`): `null` when that level can't be reached,
 *  which is also so for any level after one that can't.
 */
export const levelThreshold = (
  unit: Unit,
  level: number,
  dependencies: ExperienceDependencies = {}
): number | null => {
  const { ruleRegistry } = resolve(dependencies);
  let previous = -Infinity;

  for (let current = 1; current <= level; current++) {
    const threshold = firstAnswer(ruleRegistry, LevelThreshold, unit, current);

    if (
      typeof threshold !== 'number' ||
      !Number.isFinite(threshold) ||
      threshold <= previous
    ) {
      return null;
    }

    previous = threshold;
  }

  return level >= 1 ? previous : null;
};

/** The highest level `unit`'s experience reaches: 0 for none. */
export const levelOf = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number => {
  const resolved = resolve(dependencies),
    xp = experienceOf(unit, resolved);
  let previous = -Infinity,
    level = 0;

  while (level < MAXIMUM_LEVEL) {
    const threshold = firstAnswer(
      resolved.ruleRegistry,
      LevelThreshold,
      unit,
      level + 1
    );

    if (
      typeof threshold !== 'number' ||
      !Number.isFinite(threshold) ||
      threshold <= previous ||
      xp < threshold
    ) {
      break;
    }

    previous = threshold;
    level++;
  }

  return level;
};

/** How many levels `unit` has reached and not yet taken: each is a promotion it may choose. */
export const levelsOwed = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number => {
  const resolved = resolve(dependencies);

  return Math.max(0, levelOf(unit, resolved) - levelsTakenOf(unit, resolved));
};

/**
 * The experience `unit` needs for its next promotion: the threshold of the level after those it has taken, or `null`
 *  if there is none. "Experience 7 / 10" is `experienceOf` over this.
 */
export const nextLevelAt = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number | null =>
  levelThreshold(unit, levelsTakenOf(unit, dependencies) + 1, dependencies);

/**
 * How much more experience `unit` needs to reach the level after the highest it has reached: `null` if there is none.
 *  What a rule gives a unit for "experience to the next level".
 */
export const experienceToNextLevel = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): number | null => {
  const threshold = levelThreshold(
    unit,
    levelOf(unit, dependencies) + 1,
    dependencies
  );

  return threshold === null
    ? null
    : Math.max(0, threshold - experienceOf(unit, dependencies));
};

/** Options for `gainExperience`. */
export interface GainOptions {
  /** The unit it was fought against, for a battle: `ExperienceCap` is asked about it. */
  other?: Unit | null;
  /**
   * Whether `ExperienceModifier` changes the amount: yes by default. An amount another rule has already worked out
   *  exactly (experience to the next level) isn't.
   */
  modified?: boolean;
}

/**
 * Gives `unit` `amount` experience for `cause`, and returns how much it gained:
 *
 * 1. none for a unit that can't gain any (`canGainExperience`);
 * 2. changed by the `ExperienceModifier` answers (unless `modified` is false), rounded down;
 * 3. for a fight with `other`, no more than takes it to the lowest `ExperienceCap` answer.
 *
 * Only an amount above 0 is kept: it makes the unit's entry if it has none, and processes `ExperienceGained`.
 */
export const gainExperience = (
  unit: Unit,
  amount: number,
  cause: ExperienceCause,
  dependencies: ExperienceDependencies = {},
  { other = null, modified = true }: GainOptions = {}
): number => {
  const resolved = resolve(dependencies),
    { experienceRegistry, ruleRegistry } = resolved;

  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }

  if (!canGainExperience(unit, resolved)) {
    return 0;
  }

  let gained = amount;

  if (modified) {
    const percent = sum(ruleRegistry.process(ExperienceModifier, unit, cause));

    gained = (gained * (100 + percent)) / 100;
  }

  gained = Math.floor(gained);

  if (other !== null) {
    const caps = ruleRegistry
      .process(ExperienceCap, unit, other)
      .filter(
        (cap: number | undefined): cap is number =>
          typeof cap === 'number' && !Number.isNaN(cap)
      );

    if (caps.length > 0) {
      gained = Math.min(
        gained,
        Math.min(...caps) - experienceOf(unit, resolved)
      );
    }
  }

  if (!(gained > 0)) {
    return 0;
  }

  experienceRegistry.forUnit(unit).add(gained);

  ruleRegistry.process(ExperienceGained, unit, gained, cause);

  return gained;
};

/**
 * Gives `unit` the free experience the `FreeExperience` rules answer for `cause` (`created`, for a unit just built),
 *  through `gainExperience`. Returns how much it gained.
 */
export const gainFreeExperience = (
  unit: Unit,
  cause: ExperienceCause,
  dependencies: ExperienceDependencies = {}
): number => {
  const resolved = resolve(dependencies);

  return gainExperience(
    unit,
    sum(resolved.ruleRegistry.process(FreeExperience, unit, cause)),
    cause,
    resolved
  );
};

/**
 * Counts one of `unit`'s owed levels as taken, as choosing a promotion does. Returns whether there was one to take:
 *  a unit with none owed is left as it is.
 */
export const takeLevel = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): boolean => {
  const resolved = resolve(dependencies);

  if (levelsOwed(unit, resolved) <= 0) {
    return false;
  }

  resolved.experienceRegistry.forUnit(unit).takeLevel();

  return true;
};

/** Forgets `unit`'s experience and levels taken. */
export const forgetExperience = (
  unit: Unit,
  dependencies: ExperienceDependencies = {}
): void => resolve(dependencies).experienceRegistry.forget(unit);
