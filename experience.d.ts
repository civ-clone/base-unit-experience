import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { UnitExperienceRegistry, unitExperience } from './UnitExperience';
import ExperienceCause from './ExperienceCause';
import Unit from '@civ-clone/core-unit/Unit';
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
export declare const experienceDependencies: (
  game: ExperienceGame
) => Required<ExperienceDependencies>;
/** The most levels a unit is counted as reaching, so that a threshold rule that never runs out can't hang a game. */
export declare const MAXIMUM_LEVEL = 1000;
/**
 * Whether `unit` can gain experience: it isn't destroyed, and its type has a promotion class (`PromotionClass`), so
 *  there is something its experience could buy. A non-combatant, which a game gives no class, never has any.
 */
export declare const canGainExperience: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => boolean;
/** `unit`'s experience: 0 for one that has gained none. */
export declare const experienceOf: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number;
/** How many levels `unit` has taken. */
export declare const levelsTakenOf: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number;
/**
 * The experience `unit` needs in all to reach `level` (`LevelThreshold`): `null` when that level can't be reached,
 *  which is also so for any level after one that can't.
 */
export declare const levelThreshold: (
  unit: Unit,
  level: number,
  dependencies?: ExperienceDependencies
) => number | null;
/** The highest level `unit`'s experience reaches: 0 for none. */
export declare const levelOf: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number;
/** How many levels `unit` has reached and not yet taken: each is a promotion it may choose. */
export declare const levelsOwed: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number;
/**
 * The experience `unit` needs for its next promotion: the threshold of the level after those it has taken, or `null`
 *  if there is none. "Experience 7 / 10" is `experienceOf` over this.
 */
export declare const nextLevelAt: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number | null;
/**
 * How much more experience `unit` needs to reach the level after the highest it has reached: `null` if there is none.
 *  What a rule gives a unit for "experience to the next level".
 */
export declare const experienceToNextLevel: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => number | null;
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
export declare const gainExperience: (
  unit: Unit,
  amount: number,
  cause: ExperienceCause,
  dependencies?: ExperienceDependencies,
  { other, modified }?: GainOptions
) => number;
/**
 * Gives `unit` the free experience the `FreeExperience` rules answer for `cause` (`created`, for a unit just built),
 *  through `gainExperience`. Returns how much it gained.
 */
export declare const gainFreeExperience: (
  unit: Unit,
  cause: ExperienceCause,
  dependencies?: ExperienceDependencies
) => number;
/**
 * Counts one of `unit`'s owed levels as taken, as choosing a promotion does. Returns whether there was one to take:
 *  a unit with none owed is left as it is.
 */
export declare const takeLevel: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => boolean;
/** Forgets `unit`'s experience and levels taken. */
export declare const forgetExperience: (
  unit: Unit,
  dependencies?: ExperienceDependencies
) => void;
