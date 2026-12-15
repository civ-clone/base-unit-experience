"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unitExperience = exports.UnitExperienceRegistry = exports.UnitExperience = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/** What a unit has earned towards its promotions: its experience, and how many levels it has taken. */
class UnitExperience extends DataObject_1.DataObject {
    constructor(unit, xp = 0, levelsTaken = 0) {
        super();
        this._levelsTaken = levelsTaken;
        this._unit = unit;
        this._xp = xp;
        this.addKey('levelsTaken', 'unit', 'xp');
    }
    /** Adds `amount` experience. */
    add(amount) {
        this._xp += amount;
    }
    /** How many levels the unit has taken: one for each promotion chosen with a level it had earned. */
    levelsTaken() {
        return this._levelsTaken;
    }
    /** Counts a level as taken. */
    takeLevel() {
        this._levelsTaken++;
    }
    unit() {
        return this._unit;
    }
    xp() {
        return this._xp;
    }
}
exports.UnitExperience = UnitExperience;
/** Every unit's experience in a game, one entry for each unit that has gained any. */
class UnitExperienceRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(UnitExperience);
    }
    /** `unit`'s entry, or `null` for a unit that has gained no experience. Asking makes none. */
    getByUnit(unit) {
        const [entry] = this.getBy('unit', unit);
        return entry !== null && entry !== void 0 ? entry : null;
    }
    /** `unit`'s entry, made (and registered) the first time it is asked for. */
    forUnit(unit) {
        const existing = this.getByUnit(unit);
        if (existing !== null) {
            return existing;
        }
        const entry = new UnitExperience(unit);
        this.register(entry);
        return entry;
    }
    /** Forgets `unit`'s experience, if it has any. */
    forget(unit) {
        const entry = this.getByUnit(unit);
        if (entry !== null) {
            this.unregister(entry);
        }
    }
}
exports.UnitExperienceRegistry = UnitExperienceRegistry;
/**
 * Each game's units' experience, saved with the game. An entry is made only when a unit first gains experience, so a
 *  game in which none is gained writes none of it, and its file loads where this package isn't.
 */
exports.unitExperience = (0, Extension_1.defineExtension)('base-unit-experience:units', {
    create: () => new UnitExperienceRegistry(),
    disposition: 'state',
});
exports.default = UnitExperience;
//# sourceMappingURL=UnitExperience.js.map