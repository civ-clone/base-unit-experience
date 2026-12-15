import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Unit from '@civ-clone/core-unit/Unit';
/** What a unit has earned towards its promotions: its experience, and how many levels it has taken. */
export declare class UnitExperience extends DataObject {
  private _levelsTaken;
  private _unit;
  private _xp;
  constructor(unit: Unit, xp?: number, levelsTaken?: number);
  /** Adds `amount` experience. */
  add(amount: number): void;
  /** How many levels the unit has taken: one for each promotion chosen with a level it had earned. */
  levelsTaken(): number;
  /** Counts a level as taken. */
  takeLevel(): void;
  unit(): Unit;
  xp(): number;
}
/** Every unit's experience in a game, one entry for each unit that has gained any. */
export declare class UnitExperienceRegistry extends EntityRegistry<UnitExperience> {
  constructor();
  /** `unit`'s entry, or `null` for a unit that has gained no experience. Asking makes none. */
  getByUnit(unit: Unit): UnitExperience | null;
  /** `unit`'s entry, made (and registered) the first time it is asked for. */
  forUnit(unit: Unit): UnitExperience;
  /** Forgets `unit`'s experience, if it has any. */
  forget(unit: Unit): void;
}
/**
 * Each game's units' experience, saved with the game. An entry is made only when a unit first gains experience, so a
 *  game in which none is gained writes none of it, and its file loads where this package isn't.
 */
export declare const unitExperience: import('@civ-clone/core-game/Extension').Extension<UnitExperienceRegistry>;
export default UnitExperience;
