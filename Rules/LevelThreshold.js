"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LevelThreshold = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * The experience `unit` needs in all to reach `level` (the first is 1): the first answer that isn't `undefined`. A
 *  level with no answer, or one that needs no more than the level before it, can't be reached.
 */
class LevelThreshold extends Rule_1.default {
}
exports.LevelThreshold = LevelThreshold;
exports.default = LevelThreshold;
//# sourceMappingURL=LevelThreshold.js.map