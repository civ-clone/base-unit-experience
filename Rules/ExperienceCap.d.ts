import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * The most experience `unit` can have from fighting `other`, such as a cap on what is learnt from barbarians: the
 *  lowest answer counts, and `undefined` is no answer. A unit already at the cap gains nothing more from such a fight.
 */
export declare class ExperienceCap extends Rule<
  [unit: Unit, other: Unit],
  number | undefined
> {}
export default ExperienceCap;
