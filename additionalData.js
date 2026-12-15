"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.experienceAdditionalData = void 0;
const experience_1 = require("./experience");
const AdditionalData_1 = require("@civ-clone/core-data-object/AdditionalData");
const Unit_1 = require("@civ-clone/core-unit/Unit");
/**
 * A unit's experience as `experience` (`ExperienceData`), for a unit that can gain any, and `null` for one that
 *  can't. For its player alone: a client sends it only for the player's own units. Not registered by this package.
 */
const experienceAdditionalData = (game) => [
    new AdditionalData_1.default(Unit_1.default, 'experience', (unit) => {
        const dependencies = (0, experience_1.experienceDependencies)(game);
        if (!(0, experience_1.canGainExperience)(unit, dependencies)) {
            return null;
        }
        return {
            xp: (0, experience_1.experienceOf)(unit, dependencies),
            next: (0, experience_1.nextLevelAt)(unit, dependencies),
            levels: (0, experience_1.levelsTakenOf)(unit, dependencies),
            owed: (0, experience_1.levelsOwed)(unit, dependencies),
        };
    }),
];
exports.experienceAdditionalData = experienceAdditionalData;
//# sourceMappingURL=additionalData.js.map