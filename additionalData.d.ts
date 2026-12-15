import { ExperienceGame } from './experience';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
/** A unit's experience, as a client is sent it. */
export interface ExperienceData {
  /** Its experience. */
  xp: number;
  /** The experience its next promotion needs, or `null` if there is none. */
  next: number | null;
  /** The levels it has taken. */
  levels: number;
  /** The levels it has reached and not yet taken. */
  owed: number;
}
/**
 * A unit's experience as `experience` (`ExperienceData`), for a unit that can gain any, and `null` for one that
 *  can't. For its player alone: a client sends it only for the player's own units. Not registered by this package.
 */
export declare const experienceAdditionalData: (
  game: ExperienceGame
) => AdditionalData[];
