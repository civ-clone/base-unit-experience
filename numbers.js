"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.squaredLevelThresholdRules = exports.squaredLevelThreshold = exports.experienceCapRules = exports.strengthExperienceRules = exports.clampExperience = void 0;
const experienceRules_1 = require("./experienceRules");
const BattleExperience_1 = require("./Rules/BattleExperience");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const ExperienceCap_1 = require("./Rules/ExperienceCap");
const LevelThreshold_1 = require("./Rules/LevelThreshold");
// Builders for the numbers of Civilization IV's experience (BtS), the shape the Promotions add-on uses. Nothing here is
//  registered by this package: a game or add-on registers the rules it wants.
/** `value` rounded and kept within `minimum` and `maximum`: an infinite ratio is `maximum`, one that isn't a number `minimum`. */
const clampExperience = (value, minimum, maximum) => {
    if (Number.isNaN(value)) {
        return minimum;
    }
    return Math.min(maximum, Math.max(minimum, Math.round(value)));
};
exports.clampExperience = clampExperience;
/**
 * A `BattleExperience` rule for the winner of a battle, by the strengths it was fought at (`[A, D]`): a winning
 *  attacker gains `clamp(round(4 × D / A), 1, 10)`, a winning defender `clamp(round(2 × A / D), 1, 10)`. The harder
 *  the fight, the more it teaches. Deterministic: no number is drawn.
 */
const strengthExperienceRules = (ruleRegistry, { id, strengths = (0, experienceRules_1.attackStrengths)(ruleRegistry), attacker = 4, defender = 2, minimum = 1, maximum = 10, } = {}) => [
    new BattleExperience_1.default(...(id === undefined ? [] : [id]), new Criterion_1.default((unit, other, action, outcome) => outcome === 'won'), new Effect_1.default((unit, other, action) => {
        if (action.unit() === unit) {
            const [attack, defence] = strengths(unit, other);
            return (0, exports.clampExperience)((attacker * defence) / attack, minimum, maximum);
        }
        const [attack, defence] = strengths(other, unit);
        return (0, exports.clampExperience)((defender * attack) / defence, minimum, maximum);
    })),
];
exports.strengthExperienceRules = strengthExperienceRules;
/** An `ExperienceCap` rule: no more than `cap` experience from fighting the opponents `appliesTo` picks. */
const experienceCapRules = ({ id, cap = 10, appliesTo, }) => [
    new ExperienceCap_1.default(...(id === undefined ? [] : [id]), new Criterion_1.default(appliesTo), new Effect_1.default(() => cap)),
];
exports.experienceCapRules = experienceCapRules;
/** The experience Civilization IV's level `n` needs in all: `n² + 1`, so 2, 5, 10, 17, 26… */
const squaredLevelThreshold = (level) => level * level + 1;
exports.squaredLevelThreshold = squaredLevelThreshold;
/** A `LevelThreshold` rule giving `squaredLevelThreshold` for every level. */
const squaredLevelThresholdRules = ({ id, } = {}) => [
    new LevelThreshold_1.default(...(id === undefined ? [] : [id]), new Effect_1.default((unit, level) => (0, exports.squaredLevelThreshold)(level))),
];
exports.squaredLevelThresholdRules = squaredLevelThresholdRules;
//# sourceMappingURL=numbers.js.map