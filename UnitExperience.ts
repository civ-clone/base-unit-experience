import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** What a unit has earned towards its promotions: its experience, and how many levels it has taken. */
export class UnitExperience extends DataObject {
  private _levelsTaken: number;
  private _unit: Unit;
  private _xp: number;

  constructor(unit: Unit, xp: number = 0, levelsTaken: number = 0) {
    super();

    this._levelsTaken = levelsTaken;
    this._unit = unit;
    this._xp = xp;

    this.addKey('levelsTaken', 'unit', 'xp');
  }

  /** Adds `amount` experience. */
  add(amount: number): void {
    this._xp += amount;
  }

  /** How many levels the unit has taken: one for each promotion chosen with a level it had earned. */
  levelsTaken(): number {
    return this._levelsTaken;
  }

  /** Counts a level as taken. */
  takeLevel(): void {
    this._levelsTaken++;
  }

  unit(): Unit {
    return this._unit;
  }

  xp(): number {
    return this._xp;
  }
}

/** Every unit's experience in a game, one entry for each unit that has gained any. */
export class UnitExperienceRegistry extends EntityRegistry<UnitExperience> {
  constructor() {
    super(UnitExperience);
  }

  /** `unit`'s entry, or `null` for a unit that has gained no experience. Asking makes none. */
  getByUnit(unit: Unit): UnitExperience | null {
    const [entry] = this.getBy('unit', unit);

    return entry ?? null;
  }

  /** `unit`'s entry, made (and registered) the first time it is asked for. */
  forUnit(unit: Unit): UnitExperience {
    const existing = this.getByUnit(unit);

    if (existing !== null) {
      return existing;
    }

    const entry = new UnitExperience(unit);

    this.register(entry);

    return entry;
  }

  /** Forgets `unit`'s experience, if it has any. */
  forget(unit: Unit): void {
    const entry = this.getByUnit(unit);

    if (entry !== null) {
      this.unregister(entry);
    }
  }
}

/**
 * Each game's units' experience, saved with the game. An entry is made only when a unit first gains experience, so a
 *  game in which none is gained writes none of it, and its file loads where this package isn't.
 */
export const unitExperience = defineExtension('base-unit-experience:units', {
  create: () => new UnitExperienceRegistry(),
  disposition: 'state',
});

export default UnitExperience;
