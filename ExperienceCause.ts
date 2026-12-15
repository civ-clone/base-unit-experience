import PromotionCause from '@civ-clone/core-unit-promotion/PromotionCause';

/**
 * Why a unit gains experience: a `PromotionCause` (a `battle` it won, or the `building`, `government`, `mission` or
 *  `event` whose promotion a `GrantPromotion` rule turned into experience), or `created`, for the free experience a
 *  unit is built with (`FreeExperience`).
 */
export type ExperienceCause = PromotionCause | 'created';

export default ExperienceCause;
