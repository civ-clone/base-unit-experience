"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerExperience = exports.freeExperienceRules = exports.battleExperienceRules = exports.experienceRules = exports.isBattle = exports.attackStrengths = void 0;
const experience_1 = require("./experience");
const BattleExperience_1 = require("./Rules/BattleExperience");
const Created_1 = require("@civ-clone/core-unit/Rules/Created");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Defeated_1 = require("@civ-clone/core-unit/Rules/Defeated");
const Destroyed_1 = require("@civ-clone/core-unit/Rules/Destroyed");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const ExperienceAwarded_1 = require("@civ-clone/core-unit-promotion/Rules/ExperienceAwarded");
const High_1 = require("@civ-clone/core-rule/Priorities/High");
const PromotionsRevoked_1 = require("@civ-clone/core-unit-promotion/Rules/PromotionsRevoked");
const UnitExperience_1 = require("./UnitExperience");
const strength_1 = require("@civ-clone/core-unit/strength");
/**
 * The strengths of a battle as base-unit-action-attack fights it: `strength`'s attack and defence, the attack times
 *  the share of a full attack the attacker has the moves for (`min(1, moves)`). Asked while `Defeated` is processed,
 *  before the attacker spends its moves. A game that fights in rounds passes base-combat-rounds' `roundsStrengths`,
 *  which include damage.
 */
const attackStrengths = (ruleRegistry) => (attacker, defender) => {
    const [attack, defence] = (0, strength_1.strength)(attacker, defender, ruleRegistry);
    return [
        attack.value() * Math.min(1, attacker.moves().value()),
        defence.value(),
    ];
};
exports.attackStrengths = attackStrengths;
/** The defeat came from a battle: `action` is one side's attack on the other. */
const isBattle = (loser, winner, action) => action !== undefined && (action.unit() === winner || action.unit() === loser);
exports.isBattle = isBattle;
const ids = (prefix, name) => prefix === undefined ? [] : [`${prefix}:${name}`];
const optionalId = (id) => id === undefined ? [] : [id];
/**
 * The rules that keep a game's experience in step with its units:
 *
 * - `ExperienceAwarded` (a `GrantPromotion` rule's `{ xp }` in place of a promotion): the unit gains exactly that, not
 *   changed by `ExperienceModifier`, as the rule that answered has worked it out;
 * - `Destroyed`: a destroyed unit's experience is forgotten;
 * - `PromotionsRevoked`: a unit that had all its promotions taken (one that changed sides and starts afresh) has its
 *   experience and levels taken forgotten too. Taking some kinds of promotion leaves them.
 */
const experienceRules = (game, { prefix } = {}) => {
    const dependencies = () => (0, experience_1.experienceDependencies)(game);
    return [
        new ExperienceAwarded_1.default(...ids(prefix, 'unit/experience-awarded/gain'), new Effect_1.default((unit, xp, cause) => {
            (0, experience_1.gainExperience)(unit, xp, cause, dependencies(), { modified: false });
        })),
        new Destroyed_1.default(...ids(prefix, 'unit/destroyed/forget-experience'), new Effect_1.default((unit) => (0, experience_1.forgetExperience)(unit, dependencies()))),
        new PromotionsRevoked_1.default(...ids(prefix, 'unit/promotions-revoked/forget-experience'), new Criterion_1.default((unit, revoked, everything) => everything), new Effect_1.default((unit) => (0, experience_1.forgetExperience)(unit, dependencies()))),
    ];
};
exports.experienceRules = experienceRules;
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
const battleExperienceRules = (game, { id, priority = new High_1.default() } = {}) => [
    new Defeated_1.default(...optionalId(id), priority, new Criterion_1.default(exports.isBattle), new Criterion_1.default((loser, winner) => !winner.destroyed()), new Effect_1.default((loser, winner, action) => {
        const dependencies = (0, experience_1.experienceDependencies)(game), amount = dependencies.ruleRegistry
            .process(BattleExperience_1.default, winner, loser, action, 'won')
            .reduce((total, value) => typeof value === 'number' && Number.isFinite(value)
            ? total + value
            : total, 0);
        (0, experience_1.gainExperience)(winner, amount, 'battle', dependencies, {
            other: loser,
        });
    })),
];
exports.battleExperienceRules = battleExperienceRules;
/** A `Created` rule that gives each new unit its `FreeExperience` for `created`. */
const freeExperienceRules = (game, { id } = {}) => [
    new Created_1.default(...optionalId(id), new Effect_1.default((unit) => {
        (0, experience_1.gainFreeExperience)(unit, 'created', (0, experience_1.experienceDependencies)(game));
    })),
];
exports.freeExperienceRules = freeExperienceRules;
/**
 * Makes `game` keep experience: `UnitExperience` becomes a class its saves can name, and `experienceRules` are
 *  registered. What gives experience (`battleExperienceRules`, `freeExperienceRules` and the numbers) is for the game
 *  to register. Importing this package registers nothing.
 */
const registerExperience = (game, options = {}) => {
    game.classes.register(UnitExperience_1.default);
    game.rules.register(...(0, exports.experienceRules)(game, options));
};
exports.registerExperience = registerExperience;
//# sourceMappingURL=experienceRules.js.map