import { BattleStrengths, attackStrengths } from './experienceRules';
import Action from '@civ-clone/core-unit/Action';
import BattleExperience, { BattleOutcome } from './Rules/BattleExperience';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import ExperienceCap from './Rules/ExperienceCap';
import LevelThreshold from './Rules/LevelThreshold';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';

// Builders for the numbers of Civilization IV's experience (BtS), the shape the Promotions add-on uses. Nothing here is
//  registered by this package: a game or add-on registers the rules it wants.

/** `value` rounded and kept within `minimum` and `maximum`: an infinite ratio is `maximum`, one that isn't a number `minimum`. */
export const clampExperience = (
  value: number,
  minimum: number,
  maximum: number
): number => {
  if (Number.isNaN(value)) {
    return minimum;
  }

  return Math.min(maximum, Math.max(minimum, Math.round(value)));
};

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
export const strengthExperienceRules = (
  game: { rules: RuleRegistry },
  {
    id,
    strengths = attackStrengths(game.rules),
    attacker = 4,
    defender = 2,
    minimum = 1,
    maximum = 10,
  }: StrengthExperienceOptions = {}
): BattleExperience[] => [
  new BattleExperience(
    ...((id === undefined ? [] : [id]) as string[]),
    new Criterion(
      (unit: Unit, other: Unit, action: Action, outcome: BattleOutcome) =>
        outcome === 'won'
    ),
    new Effect((unit: Unit, other: Unit, action: Action): number => {
      if (action.unit() === unit) {
        const [attack, defence] = strengths(unit, other);

        return clampExperience((attacker * defence) / attack, minimum, maximum);
      }

      const [attack, defence] = strengths(other, unit);

      return clampExperience((defender * attack) / defence, minimum, maximum);
    })
  ),
];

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
export const experienceCapRules = ({
  id,
  cap = 10,
  appliesTo,
}: ExperienceCapOptions): ExperienceCap[] => [
  new ExperienceCap(
    ...((id === undefined ? [] : [id]) as string[]),
    new Criterion(appliesTo),
    new Effect((): number => cap)
  ),
];

/** The experience Civilization IV's level `n` needs in all: `n² + 1`, so 2, 5, 10, 17, 26… */
export const squaredLevelThreshold = (level: number): number =>
  level * level + 1;

/** A `LevelThreshold` rule giving `squaredLevelThreshold` for every level. */
export const squaredLevelThresholdRules = ({
  id,
}: { id?: string } = {}): LevelThreshold[] => [
  new LevelThreshold(
    ...((id === undefined ? [] : [id]) as string[]),
    new Effect((unit: Unit, level: number): number =>
      squaredLevelThreshold(level)
    )
  ),
];
