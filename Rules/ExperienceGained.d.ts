import ExperienceCause from '../ExperienceCause';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/** `unit` gained `amount` experience for `cause`: for a notice, such as a level now owed. */
export declare class ExperienceGained extends Rule<
  [unit: Unit, amount: number, cause: ExperienceCause],
  void
> {}
export default ExperienceGained;
