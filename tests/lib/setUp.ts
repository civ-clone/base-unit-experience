import { Attack, Defence, Movement } from '@civ-clone/core-unit/Yields';
import {
  BaseYield,
  Yield as YieldRule,
} from '@civ-clone/core-unit/Rules/Yield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { Game } from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import Player from '@civ-clone/core-player/Player';
import PromotionClass from '@civ-clone/core-unit-promotion/Rules/PromotionClass';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import World from '@civ-clone/core-world/World';
import YieldValue from '@civ-clone/core-yield/Yield';
import { experienceDependencies } from '../../experience';

/** A fighting unit type, with attack 4, defence 2 and movement 1, in the promotion class `melee`. */
export class Swordsman extends Unit {}

/** A fighting unit type, with attack 1, defence 4 and movement 1, in the promotion class `melee`. */
export class Pikeman extends Unit {}

/** A unit type with no promotion class. */
export class Settlers extends Unit {}

const base: [typeof Unit, typeof YieldValue, number][] = [
  [Swordsman, Attack, 4],
  [Swordsman, Defence, 2],
  [Swordsman, Movement, 1],
  [Pikeman, Attack, 1],
  [Pikeman, Defence, 4],
  [Pikeman, Movement, 1],
  [Settlers, Attack, 0],
  [Settlers, Defence, 1],
  [Settlers, Movement, 1],
];

export const setUp = () => {
  const game = new Game(),
    world = new World(new Generator(2, 1)),
    tile = new Tile(0, 0, new Terrain(), world),
    other = new Tile(1, 0, new Terrain(), world),
    player = new Player(game.rules),
    enemy = new Player(game.rules),
    unit = (
      Type: typeof Unit = Swordsman,
      owner: Player = player,
      at: Tile = tile
    ): Unit => {
      const created = new Type(null, owner, at, game.rules);

      game.units.register(created);

      return created;
    };

  game.rules.register(
    ...base.flatMap(([UnitType, YieldType, value]) => [
      new BaseYield(
        new Criterion(
          (Type: typeof Unit, unitYield: YieldValue): boolean =>
            Type === UnitType && unitYield instanceof YieldType
        ),
        new Effect((Type: typeof Unit, unitYield: YieldValue): void =>
          unitYield.set(value)
        )
      ),
      new YieldRule(
        new Criterion(
          (created: Unit, unitYield: YieldValue): boolean =>
            created instanceof UnitType && unitYield instanceof YieldType
        ),
        new Effect((created: Unit, unitYield: YieldValue): void =>
          unitYield.set(value)
        )
      ),
    ]),
    new PromotionClass(
      new Criterion(
        (Type: typeof Unit): boolean => Type === Swordsman || Type === Pikeman
      ),
      new Effect((): string => 'melee')
    )
  );

  return {
    dependencies: () => experienceDependencies(game),
    enemy,
    game,
    other,
    player,
    tile,
    unit,
  };
};

export default setUp;
