"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgetExperience = exports.takeLevel = exports.gainFreeExperience = exports.gainExperience = exports.experienceToNextLevel = exports.nextLevelAt = exports.levelsOwed = exports.levelOf = exports.levelThreshold = exports.levelsTakenOf = exports.experienceOf = exports.canGainExperience = exports.MAXIMUM_LEVEL = exports.experienceDependencies = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UnitExperience_1 = require("./UnitExperience");
const ExperienceCap_1 = require("./Rules/ExperienceCap");
const ExperienceGained_1 = require("./Rules/ExperienceGained");
const ExperienceModifier_1 = require("./Rules/ExperienceModifier");
const FreeExperience_1 = require("./Rules/FreeExperience");
const LevelThreshold_1 = require("./Rules/LevelThreshold");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const promotions_1 = require("@civ-clone/core-unit-promotion/promotions");
const allowed_1 = require("@civ-clone/core-unit-promotion/allowed");
/** The dependencies of `game`, for the helpers. */
const experienceDependencies = (game) => ({
    experienceRegistry: game.extension(UnitExperience_1.unitExperience),
    ruleRegistry: game.rules,
});
exports.experienceDependencies = experienceDependencies;
/**
 * Both registries, or the shared game's. One alone is refused: a game's rules with the shared game's experience (or
 *  the other way round) would keep one game's experience in another.
 */
const resolve = ({ experienceRegistry, ruleRegistry, }) => {
    if ((experienceRegistry === undefined) !== (ruleRegistry === undefined)) {
        throw new TypeError('base-unit-experience: pass both `experienceRegistry` and `ruleRegistry` (`experienceDependencies(game)`), or neither.');
    }
    return {
        experienceRegistry: experienceRegistry !== null && experienceRegistry !== void 0 ? experienceRegistry : defaultGame_1.defaultGame.extension(UnitExperience_1.unitExperience),
        ruleRegistry: ruleRegistry !== null && ruleRegistry !== void 0 ? ruleRegistry : RuleRegistry_1.instance,
    };
};
/** The most levels a unit is counted as reaching, so that a threshold rule that never runs out can't hang a game. */
exports.MAXIMUM_LEVEL = 1000;
const sum = (values) => values.reduce((total, value) => typeof value === 'number' && Number.isFinite(value)
    ? total + value
    : total, 0);
/**
 * Whether `unit` can gain experience: it isn't destroyed, and its type has a promotion class (`PromotionClass`), so
 *  there is something its experience could buy. A non-combatant, which a game gives no class, never has any.
 */
const canGainExperience = (unit, dependencies = {}) => !unit.destroyed() &&
    (0, allowed_1.promotionClassOf)(unit.constructor, {
        ruleRegistry: resolve(dependencies).ruleRegistry,
    }) !== null;
exports.canGainExperience = canGainExperience;
/** `unit`'s experience: 0 for one that has gained none. */
const experienceOf = (unit, dependencies = {}) => { var _a, _b; return (_b = (_a = resolve(dependencies).experienceRegistry.getByUnit(unit)) === null || _a === void 0 ? void 0 : _a.xp()) !== null && _b !== void 0 ? _b : 0; };
exports.experienceOf = experienceOf;
/** How many levels `unit` has taken. */
const levelsTakenOf = (unit, dependencies = {}) => { var _a, _b; return (_b = (_a = resolve(dependencies).experienceRegistry.getByUnit(unit)) === null || _a === void 0 ? void 0 : _a.levelsTaken()) !== null && _b !== void 0 ? _b : 0; };
exports.levelsTakenOf = levelsTakenOf;
/**
 * The experience `unit` needs in all to reach `level` (`LevelThreshold`): `null` when that level can't be reached,
 *  which is also so for any level after one that can't.
 */
const levelThreshold = (unit, level, dependencies = {}) => {
    const { ruleRegistry } = resolve(dependencies);
    let previous = -Infinity;
    for (let current = 1; current <= level; current++) {
        const threshold = (0, promotions_1.firstAnswer)(ruleRegistry, LevelThreshold_1.default, unit, current);
        if (typeof threshold !== 'number' ||
            !Number.isFinite(threshold) ||
            threshold <= previous) {
            return null;
        }
        previous = threshold;
    }
    return level >= 1 ? previous : null;
};
exports.levelThreshold = levelThreshold;
/** The highest level `unit`'s experience reaches: 0 for none. */
const levelOf = (unit, dependencies = {}) => {
    const resolved = resolve(dependencies), xp = (0, exports.experienceOf)(unit, resolved);
    let previous = -Infinity, level = 0;
    while (level < exports.MAXIMUM_LEVEL) {
        const threshold = (0, promotions_1.firstAnswer)(resolved.ruleRegistry, LevelThreshold_1.default, unit, level + 1);
        if (typeof threshold !== 'number' ||
            !Number.isFinite(threshold) ||
            threshold <= previous ||
            xp < threshold) {
            break;
        }
        previous = threshold;
        level++;
    }
    return level;
};
exports.levelOf = levelOf;
/** How many levels `unit` has reached and not yet taken: each is a promotion it may choose. */
const levelsOwed = (unit, dependencies = {}) => {
    const resolved = resolve(dependencies);
    return Math.max(0, (0, exports.levelOf)(unit, resolved) - (0, exports.levelsTakenOf)(unit, resolved));
};
exports.levelsOwed = levelsOwed;
/**
 * The experience `unit` needs for its next promotion: the threshold of the level after those it has taken, or `null`
 *  if there is none. "Experience 7 / 10" is `experienceOf` over this.
 */
const nextLevelAt = (unit, dependencies = {}) => (0, exports.levelThreshold)(unit, (0, exports.levelsTakenOf)(unit, dependencies) + 1, dependencies);
exports.nextLevelAt = nextLevelAt;
/**
 * How much more experience `unit` needs to reach the level after the highest it has reached: `null` if there is none.
 *  What a rule gives a unit for "experience to the next level".
 */
const experienceToNextLevel = (unit, dependencies = {}) => {
    const threshold = (0, exports.levelThreshold)(unit, (0, exports.levelOf)(unit, dependencies) + 1, dependencies);
    return threshold === null
        ? null
        : Math.max(0, threshold - (0, exports.experienceOf)(unit, dependencies));
};
exports.experienceToNextLevel = experienceToNextLevel;
/**
 * Gives `unit` `amount` experience for `cause`, and returns how much it gained:
 *
 * 1. none for a unit that can't gain any (`canGainExperience`);
 * 2. changed by the `ExperienceModifier` answers (unless `modified` is false), rounded down;
 * 3. for a fight with `other`, no more than takes it to the lowest `ExperienceCap` answer.
 *
 * Only an amount above 0 is kept: it makes the unit's entry if it has none, and processes `ExperienceGained`.
 */
const gainExperience = (unit, amount, cause, dependencies = {}, { other = null, modified = true } = {}) => {
    const resolved = resolve(dependencies), { experienceRegistry, ruleRegistry } = resolved;
    if (!Number.isFinite(amount) || amount <= 0) {
        return 0;
    }
    if (!(0, exports.canGainExperience)(unit, resolved)) {
        return 0;
    }
    let gained = amount;
    if (modified) {
        const percent = sum(ruleRegistry.process(ExperienceModifier_1.default, unit, cause));
        gained = (gained * (100 + percent)) / 100;
    }
    gained = Math.floor(gained);
    if (other !== null) {
        const caps = ruleRegistry
            .process(ExperienceCap_1.default, unit, other)
            .filter((cap) => typeof cap === 'number' && !Number.isNaN(cap));
        if (caps.length > 0) {
            gained = Math.min(gained, Math.min(...caps) - (0, exports.experienceOf)(unit, resolved));
        }
    }
    if (!(gained > 0)) {
        return 0;
    }
    experienceRegistry.forUnit(unit).add(gained);
    ruleRegistry.process(ExperienceGained_1.default, unit, gained, cause);
    return gained;
};
exports.gainExperience = gainExperience;
/**
 * Gives `unit` the free experience the `FreeExperience` rules answer for `cause` (`created`, for a unit just built),
 *  through `gainExperience`. Returns how much it gained.
 */
const gainFreeExperience = (unit, cause, dependencies = {}) => {
    const resolved = resolve(dependencies);
    return (0, exports.gainExperience)(unit, sum(resolved.ruleRegistry.process(FreeExperience_1.default, unit, cause)), cause, resolved);
};
exports.gainFreeExperience = gainFreeExperience;
/**
 * Counts one of `unit`'s owed levels as taken, as choosing a promotion does. Returns whether there was one to take:
 *  a unit with none owed is left as it is.
 */
const takeLevel = (unit, dependencies = {}) => {
    const resolved = resolve(dependencies);
    if ((0, exports.levelsOwed)(unit, resolved) <= 0) {
        return false;
    }
    resolved.experienceRegistry.forUnit(unit).takeLevel();
    return true;
};
exports.takeLevel = takeLevel;
/** Forgets `unit`'s experience and levels taken. */
const forgetExperience = (unit, dependencies = {}) => resolve(dependencies).experienceRegistry.forget(unit);
exports.forgetExperience = forgetExperience;
//# sourceMappingURL=experience.js.map