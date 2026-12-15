import { BattleStrengths } from './experienceRules';
import BattleExperience from './Rules/BattleExperience';
import ExperienceCap from './Rules/ExperienceCap';
import LevelThreshold from './Rules/LevelThreshold';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
/** `value` rounded and kept within `minimum` and `maximum`: an infinite ratio is `maximum`, one that isn't a number `minimum`. */
export declare const clampExperience: (
  value: number,
  minimum: number,
  maximum: number
) => number;
/** The experience a winner gains from a battle by the strengths it was fought at, as Civilization IV gives it. */
export interface StrengthExperienceOptions {
  /** The rule's id. */
  id?: string;
  /** The strengths the battle was fought at: `attackStrengths` of the game's rules by default. */
  strengths?: BattleStrengths;
  /** A winning attacker gains this times the defence over the attack: 4. */
  attacker?: number;
  /** A winning defender gains this times the attack over the defence: 2. */
  defender?: number;
  /** The least a win gives: 1. */
  minimum?: number;
  /** The most a win gives: 10. */
  maximum?: number;
}
/**
 * A `BattleExperience` rule for the winner of a battle, by the strengths it was fought at (`[A, D]`): a winning
 *  attacker gains `clamp(round(4 × D / A), 1, 10)`, a winning defender `clamp(round(2 × A / D), 1, 10)`. The harder
 *  the fight, the more it teaches. Deterministic: no number is drawn.
 */
export declare const strengthExperienceRules: (
  game: {
    rules: RuleRegistry;
  },
  {
    id,
    strengths,
    attacker,
    defender,
    minimum,
    maximum,
  }?: StrengthExperienceOptions
) => BattleExperience[];
/** A cap on the experience learnt from some opponents. */
export interface ExperienceCapOptions {
  /** The rule's id. */
  id?: string;
  /** The most experience a unit can have from such a fight: 10, Civilization IV's for barbarians. */
  cap?: number;
  /** Which fights it applies to: `(unit, other)`, such as `other` being a barbarian's. */
  appliesTo: (unit: Unit, other: Unit) => boolean;
}
/** An `ExperienceCap` rule: no more than `cap` experience from fighting the opponents `appliesTo` picks. */
export declare const experienceCapRules: ({
  id,
  cap,
  appliesTo,
}: ExperienceCapOptions) => ExperienceCap[];
/** The experience Civilization IV's level `n` needs in all: `n² + 1`, so 2, 5, 10, 17, 26… */
export declare const squaredLevelThreshold: (level: number) => number;
/** A `LevelThreshold` rule giving `squaredLevelThreshold` for every level. */
export declare const squaredLevelThresholdRules: ({
  id,
}?: {
  id?: string | undefined;
}) => LevelThreshold[];
