import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * The experience `unit` needs in all to reach `level` (the first is 1): the first answer that isn't `undefined`. A
 *  level with no answer, or one that needs no more than the level before it, can't be reached.
 */
export declare class LevelThreshold extends Rule<
  [unit: Unit, level: number],
  number | undefined
> {}
export default LevelThreshold;
