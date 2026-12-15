import Action from '@civ-clone/core-unit/Action';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/** How a unit came out of a battle: it `won`, or (in a game whose battles both sides can survive) `survived`. */
export type BattleOutcome = 'won' | 'survived';
/**
 * The experience `unit` gains from a battle with `other`, fought by `action` (an attack by one of them), that it
 *  `won` or `survived`: every answer is added. With no answer it gains none.
 */
export declare class BattleExperience extends Rule<
  [unit: Unit, other: Unit, action: Action, outcome: BattleOutcome],
  number
> {}
export default BattleExperience;
