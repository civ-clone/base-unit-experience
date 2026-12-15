import ExperienceCause from '../ExperienceCause';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * What the experience `unit` gains for `cause` is changed by, in percent (100 doubles it, -50 halves it): every answer
 *  is added, and the experience is changed by the total, rounded down.
 */
export declare class ExperienceModifier extends Rule<
  [unit: Unit, cause: ExperienceCause],
  number
> {}
export default ExperienceModifier;
