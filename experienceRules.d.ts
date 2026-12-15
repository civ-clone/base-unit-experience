import { ExperienceGame } from './experience';
import Action from '@civ-clone/core-unit/Action';
import Created from '@civ-clone/core-unit/Rules/Created';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Destroyed from '@civ-clone/core-unit/Rules/Destroyed';
import ExperienceAwarded from '@civ-clone/core-unit-promotion/Rules/ExperienceAwarded';
import Priority from '@civ-clone/core-rule/Priority';
import PromotionsRevoked from '@civ-clone/core-unit-promotion/Rules/PromotionsRevoked';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
/** The strengths a battle between `attacker` and `defender` was fought at, as `[attack, defence]`. */
export type BattleStrengths = (
  attacker: Unit,
  defender: Unit
) => [attack: number, defence: number];
/**
 * The strengths of a battle as base-unit-action-attack fights it: `strength`'s attack and defence, the attack times
 *  the share of a full attack the attacker has the moves for (`min(1, moves)`). Asked while `Defeated` is processed,
 *  before the attacker spends its moves. A game that fights in rounds passes base-combat-rounds' `roundsStrengths`,
 *  which include damage.
 */
export declare const attackStrengths: (
  ruleRegistry: RuleRegistry
) => BattleStrengths;
/** The defeat came from a battle: `action` is one side's attack on the other. */
export declare const isBattle: (
  loser: Unit,
  winner: Unit,
  action?: Action
) => boolean;
/** Options for `experienceRules`. */
export interface ExperienceRuleOptions {
  /** The rules' ids are `<prefix>:<what>`. Unnamed without. */
  prefix?: string;
}
/**
 * The rules that keep a game's experience in step with its units:
 *
 * - `ExperienceAwarded` (a `GrantPromotion` rule's `{ xp }` in place of a promotion): the unit gains exactly that, not
 *   changed by `ExperienceModifier`, as the rule that answered has worked it out;
 * - `Destroyed`: a destroyed unit's experience is forgotten;
 * - `PromotionsRevoked`: a unit that had all its promotions taken (one that changed sides and starts afresh) has its
 *   experience and levels taken forgotten too. Taking some kinds of promotion leaves them.
 */
export declare const experienceRules: (
  game: ExperienceGame,
  { prefix }?: ExperienceRuleOptions
) => (Destroyed | ExperienceAwarded | PromotionsRevoked)[];
/** Where a game's battles give experience. */
export interface BattleExperienceOptions {
  /** The `Defeated` rule's id. */
  id?: string;
  /**
   * Its priority: `High` by default, so that it reads both units before a game's own `Defeated` rules destroy the
   *  loser. A game whose destroying rule is `High` too places it with `Before` that rule's id.
   */
  priority?: Priority;
}
/**
 * A `Defeated` rule that gives the winner of a battle (`isBattle`) that survives it the experience the
 *  `BattleExperience` rules answer for `won`, added up, through `gainExperience`, capped by `ExperienceCap` for the
 *  loser.
 *
 * Experience comes from a defeat because a battle that both sides survive (Civilization IV's withdrawal, every
 *  Civilization V fight) has no rule of its own in core-unit yet. When a resolver that allows one adds a `Fought` rule,
 *  a rule here will give each survivor the `BattleExperience` answers for `survived`. Until then a game's battles end
 *  with a defeat, and only the winner gains.
 */
export declare const battleExperienceRules: (
  game: ExperienceGame,
  { id, priority }?: BattleExperienceOptions
) => Defeated[];
/** A `Created` rule that gives each new unit its `FreeExperience` for `created`. */
export declare const freeExperienceRules: (
  game: ExperienceGame,
  {
    id,
  }?: {
    id?: string | undefined;
  }
) => Created[];
/** What `registerExperience` needs of a game: its rules, its extensions and the classes its saves can name. */
export interface RegisteringGame extends ExperienceGame {
  classes: {
    register(...classes: any[]): void;
  };
}
/**
 * Makes `game` keep experience: `UnitExperience` becomes a class its saves can name, and `experienceRules` are
 *  registered. What gives experience (`battleExperienceRules`, `freeExperienceRules` and the numbers) is for the game
 *  to register. Importing this package registers nothing.
 */
export declare const registerExperience: (
  game: RegisteringGame,
  options?: ExperienceRuleOptions
) => void;
