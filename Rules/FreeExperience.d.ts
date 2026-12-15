import ExperienceCause from '../ExperienceCause';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * The experience `unit` is given for `cause` without fighting, such as what a building, Wonder or government gives a
 *  unit built under it (`created`): every answer is added.
 */
export declare class FreeExperience extends Rule<
  [unit: Unit, cause: ExperienceCause],
  number
> {}
export default FreeExperience;
