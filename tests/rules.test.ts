import { ExperienceCap } from '../Rules';
import { Pikeman, Settlers, Swordsman, setUp } from './lib/setUp';
import {
  attackStrengths,
  battleExperienceRules,
  experienceRules,
  freeExperienceRules,
  isBattle,
  registerExperience,
} from '../experienceRules';
import {
  clampExperience,
  experienceCapRules,
  squaredLevelThreshold,
  squaredLevelThresholdRules,
  strengthExperienceRules,
} from '../numbers';
import {
  experienceOf,
  gainExperience,
  levelsOwed,
  levelsTakenOf,
  takeLevel,
} from '../experience';
import {
  grantPromotion,
  revokePromotions,
} from '@civ-clone/core-unit-promotion/promotions';
import Action from '@civ-clone/core-unit/Action';
import BattleExperience from '../Rules/BattleExperience';
import Criterion from '@civ-clone/core-rule/Criterion';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import FreeExperience from '../Rules/FreeExperience';
import GrantPromotion from '@civ-clone/core-unit-promotion/Rules/GrantPromotion';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Promotion from '@civ-clone/core-unit-promotion/Promotion';
import Unit from '@civ-clone/core-unit/Unit';
import UnitExperience from '../UnitExperience';
import { experienceAdditionalData } from '../additionalData';
import { expect } from 'chai';
import { unitExperience } from '../UnitExperience';
import Created from '@civ-clone/core-unit/Rules/Created';
import Destroyed from '@civ-clone/core-unit/Rules/Destroyed';
import ExperienceAwarded from '@civ-clone/core-unit-promotion/Rules/ExperienceAwarded';
import PromotionsRevoked from '@civ-clone/core-unit-promotion/Rules/PromotionsRevoked';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { instance as randomInstance } from '@civ-clone/core-random';

const registerAndReturn = (game: ReturnType<typeof setUp>['game']) =>
  experienceRules(game);

class Veteran extends Promotion {}
class CombatI extends Promotion {}

const promotionDependencies = (game: ReturnType<typeof setUp>['game']) => ({
  ruleRegistry: game.rules,
  unitImprovementRegistry: game.unitImprovements,
});

describe('experienceRules', (): void => {
  it('should give the experience a GrantPromotion rule answers in place of a promotion, unchanged by modifiers', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(
      ...experienceRules(game),
      ...squaredLevelThresholdRules(),
      new GrantPromotion(new Effect(() => ({ xp: 5 })))
    );

    expect(
      grantPromotion(
        swordsman,
        Veteran,
        'building',
        promotionDependencies(game)
      )
    ).to.eql({ xp: 5 });
    expect(experienceOf(swordsman, dependencies())).to.equal(5);
    expect(levelsOwed(swordsman, dependencies())).to.equal(2);
    expect(game.unitImprovements.getByUnit(swordsman)).to.eql([]);
  });

  it('should forget a destroyed unit`s experience', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(...experienceRules(game));
    gainExperience(swordsman, 4, 'battle', dependencies());

    swordsman.destroy();

    expect(experienceOf(swordsman, dependencies())).to.equal(0);
    expect(game.extension(unitExperience).entries()).to.eql([]);
  });

  it('should forget the experience and levels of a unit that loses all its promotions, and keep them when it loses some', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman);

    game.rules.register(
      ...experienceRules(game, { prefix: 'test' }),
      ...squaredLevelThresholdRules()
    );

    [swordsman, pikeman].forEach((unit: Unit): void => {
      gainExperience(unit, 5, 'battle', dependencies());
      takeLevel(unit, dependencies());
      grantPromotion(unit, Veteran, 'battle', promotionDependencies(game));
      grantPromotion(unit, CombatI, 'choice', promotionDependencies(game));
    });

    revokePromotions(pikeman, Veteran, promotionDependencies(game));
    revokePromotions(pikeman, 'none', promotionDependencies(game));

    expect(experienceOf(pikeman, dependencies())).to.equal(5);
    expect(levelsTakenOf(pikeman, dependencies())).to.equal(1);

    revokePromotions(swordsman, 'all', promotionDependencies(game));

    expect(experienceOf(swordsman, dependencies())).to.equal(0);
    expect(levelsTakenOf(swordsman, dependencies())).to.equal(0);
    expect(game.rules.getById('test:unit/destroyed/forget-experience')).to.not
      .be.undefined;
  });
});

describe('battleExperienceRules', (): void => {
  // `attacker`'s attack on `defender`, which `winner` won: the action is the attacker's whoever won.
  const fight = (attacker: Unit, defender: Unit, winner: Unit): Action =>
    new Action(
      attacker.tile(),
      defender.tile(),
      attacker,
      (winner as unknown as { _ruleRegistry: any })._ruleRegistry
    );

  it('should give a winning attacker 4 × D / A and a winning defender 2 × A / D, at the strengths fought at', (): void => {
    const { dependencies, enemy, game, other, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other),
      defender = unit(Pikeman, enemy, other),
      attacker = unit(Swordsman, enemy, other);

    game.rules.register(
      ...battleExperienceRules(game),
      ...strengthExperienceRules(game)
    );

    [swordsman, attacker].forEach((unit: Unit) => unit.moves().set(1));

    // Swordsman (attack 4) beats Pikeman (defence 4): round(4 × 4 / 4).
    game.rules.process(
      Defeated,
      pikeman,
      swordsman,
      fight(swordsman, pikeman, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(4);

    // Pikeman (defence 4) beats Swordsman (attack 4) attacking it: round(2 × 4 / 4).
    game.rules.process(
      Defeated,
      attacker,
      defender,
      fight(attacker, defender, defender)
    );

    expect(experienceOf(defender, dependencies())).to.equal(2);
    expect(experienceOf(attacker, dependencies())).to.equal(0);
  });

  it('should scale the attack by the moves the attacker had, and keep each win between 1 and 10', (): void => {
    const { dependencies, enemy, game, other, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other),
      settlers = unit(Settlers, enemy, other),
      second = unit(Pikeman, enemy, other);

    game.rules.register(
      ...battleExperienceRules(game),
      ...strengthExperienceRules(game)
    );

    // Half a move: attack 2 against defence 4, round(4 × 4 / 2) = 8.
    swordsman.moves().set(0.5);
    game.rules.process(
      Defeated,
      pikeman,
      swordsman,
      fight(swordsman, pikeman, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(8);

    // Settlers (defence 1): round(4 × 1 / 4) = 1.
    swordsman.moves().set(1);
    game.rules.process(
      Defeated,
      settlers,
      swordsman,
      fight(swordsman, settlers, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(9);

    // No moves: attack 0, an infinite ratio, which is 10.
    swordsman.moves().set(0);
    game.rules.process(
      Defeated,
      second,
      swordsman,
      fight(swordsman, second, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(19);
  });

  it('should give nothing for a defeat that wasn`t a battle, or to a winner that didn`t survive', (): void => {
    const { dependencies, enemy, game, other, tile, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other),
      bystander = unit(Swordsman);

    game.rules.register(
      ...battleExperienceRules(game),
      ...strengthExperienceRules(game)
    );
    swordsman.moves().set(1);

    game.rules.process(
      Defeated,
      pikeman,
      swordsman,
      new Action(tile, other, bystander, game.rules)
    );
    game.rules.process(Defeated, pikeman, swordsman);

    expect(isBattle(pikeman, swordsman)).to.false;

    swordsman.setDestroyed();
    game.rules.process(
      Defeated,
      pikeman,
      swordsman,
      fight(swordsman, pikeman, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(0);
    expect(game.extension(unitExperience).entries()).to.eql([]);
  });

  it('should add up the BattleExperience answers, cap them for the loser, and take strengths and priority as options', (): void => {
    const { dependencies, enemy, game, other, unit } = setUp(),
      swordsman = unit(),
      first = unit(Pikeman, enemy, other),
      second = unit(Pikeman, enemy, other),
      seen: number[] = [];

    game.rules.register(
      // Normal: before the experience, placed Low.
      new Defeated(
        new Effect(() => seen.push(experienceOf(swordsman, dependencies())))
      ),
      ...battleExperienceRules(game, {
        id: 'test:battle',
        priority: new Low(),
      }),
      ...strengthExperienceRules(game, {
        strengths: (): [number, number] => [3, 4],
      }),
      new BattleExperience(new Effect(() => 2)),
      new BattleExperience(new Effect(() => NaN)),
      ...experienceCapRules({
        appliesTo: (unit: Unit, other: Unit): boolean =>
          other.player() === enemy,
        cap: 9,
      })
    );

    // round(4 × 4 / 3) = 5, + 2.
    game.rules.process(
      Defeated,
      first,
      swordsman,
      fight(swordsman, first, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(7);
    expect(seen).to.eql([0]);

    game.rules.process(
      Defeated,
      second,
      swordsman,
      fight(swordsman, second, swordsman)
    );

    expect(experienceOf(swordsman, dependencies())).to.equal(9);
    expect(game.rules.getById('test:battle')).to.not.be.undefined;
  });
});

describe('determinism', (): void => {
  it('should draw no random number, from the shared generator or the game`s, in a battle, a cap or free experience', (): void => {
    const { dependencies, enemy, game, other, unit } = setUp();

    game.rules.register(
      ...registerAndReturn(game),
      ...battleExperienceRules(game),
      ...strengthExperienceRules(game),
      ...experienceCapRules({ appliesTo: () => true }),
      ...squaredLevelThresholdRules(),
      ...freeExperienceRules(game),
      new FreeExperience(new Effect(() => 2))
    );

    const shared = randomInstance.calls(),
      own = game.rng.calls(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other);

    swordsman.moves().set(1);
    game.rules.process(
      Defeated,
      pikeman,
      swordsman,
      new Action(swordsman.tile(), pikeman.tile(), swordsman, game.rules)
    );
    takeLevel(swordsman, dependencies());

    expect(experienceOf(swordsman, dependencies())).to.equal(6);
    expect(randomInstance.calls()).to.equal(shared);
    expect(game.rng.calls()).to.equal(own);
  });
});

describe('attackStrengths', (): void => {
  it('should be the units` own strengths, the attack scaled by the moves', (): void => {
    const { enemy, game, other, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other);

    swordsman.moves().set(2);

    expect(attackStrengths(game.rules)(swordsman, pikeman)).to.eql([4, 4]);

    swordsman.moves().set(0.25);

    expect(attackStrengths(game.rules)(swordsman, pikeman)).to.eql([1, 4]);
  });
});

describe('freeExperienceRules', (): void => {
  it('should give a unit its free experience as it is created', (): void => {
    const { dependencies, game, unit } = setUp();

    game.rules.register(
      ...freeExperienceRules(game),
      new FreeExperience(
        new Criterion(
          (unit: Unit, cause: string): boolean => cause === 'created'
        ),
        new Effect(() => 3)
      )
    );

    const swordsman = unit(),
      settlers = unit(Settlers);

    expect(experienceOf(swordsman, dependencies())).to.equal(3);
    expect(experienceOf(settlers, dependencies())).to.equal(0);
  });
});

describe('the numbers', (): void => {
  it('should clamp and round', (): void => {
    expect(clampExperience(0.4, 1, 10)).to.equal(1);
    expect(clampExperience(2.5, 1, 10)).to.equal(3);
    expect(clampExperience(12, 1, 10)).to.equal(10);
    expect(clampExperience(Infinity, 1, 10)).to.equal(10);
    expect(clampExperience(NaN, 1, 10)).to.equal(1);
  });

  it('should need n² + 1 for level n', (): void => {
    expect([1, 2, 3, 4, 5, 6].map(squaredLevelThreshold)).to.eql([
      2, 5, 10, 17, 26, 37,
    ]);
  });

  it('should cap at 10 by default', (): void => {
    const { dependencies, enemy, game, other, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy, other);

    game.rules.register(...experienceCapRules({ appliesTo: () => true }));

    gainExperience(swordsman, 25, 'battle', dependencies(), { other: pikeman });

    expect(experienceOf(swordsman, dependencies())).to.equal(10);
    expect(game.rules.get(ExperienceCap)).to.have.length(1);
  });
});

describe('experienceAdditionalData', (): void => {
  it('should give a unit`s experience, levels and next threshold, and nothing for a unit with no class', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      settlers = unit(Settlers),
      [data] = experienceAdditionalData(game);

    game.rules.register(...squaredLevelThresholdRules());

    expect(data.key()).to.equal('experience');
    expect(data.type()).to.equal(Unit);
    expect(data.data(swordsman)).to.eql({ xp: 0, next: 2, levels: 0, owed: 0 });

    gainExperience(swordsman, 6, 'battle', dependencies());
    takeLevel(swordsman, dependencies());

    expect(data.data(swordsman)).to.eql({ xp: 6, next: 5, levels: 1, owed: 1 });
    expect(data.data(settlers)).to.null;
  });
});

describe('registerExperience', (): void => {
  it('should register the class and the rules, and nothing on import', (): void => {
    const { game } = setUp();

    // Importing this package (as this file has) registers nothing in the shared game.
    [
      Created,
      Defeated,
      Destroyed,
      ExperienceAwarded,
      PromotionsRevoked,
    ].forEach((RuleType) => expect(defaultGame.rules.get(RuleType)).to.eql([]));
    expect(defaultGame.classes.get('UnitExperience')).to.null;

    registerExperience(game, { prefix: 'test' });

    expect(game.classes.get('UnitExperience')).to.equal(UnitExperience);
    expect(game.rules.getById('test:unit/experience-awarded/gain')).to.not.be
      .undefined;
  });
});
