import {
  ExperienceCap,
  ExperienceGained,
  ExperienceModifier,
  FreeExperience,
  LevelThreshold,
} from '../Rules';
import { Pikeman, Settlers, Swordsman, setUp } from './lib/setUp';
import {
  canGainExperience,
  experienceOf,
  experienceToNextLevel,
  forgetExperience,
  gainExperience,
  gainFreeExperience,
  levelOf,
  levelThreshold,
  levelsOwed,
  levelsTakenOf,
  nextLevelAt,
  takeLevel,
} from '../experience';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import ExperienceCause from '../ExperienceCause';
import Unit from '@civ-clone/core-unit/Unit';
import { expect } from 'chai';
import { squaredLevelThresholdRules } from '../numbers';
import { unitExperience } from '../UnitExperience';

describe('experienceOf and the levels', (): void => {
  it('should read 0 and make no entry for a unit that has gained nothing', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(...squaredLevelThresholdRules());

    expect(experienceOf(swordsman, dependencies())).to.equal(0);
    expect(levelsOwed(swordsman, dependencies())).to.equal(0);
    expect(levelOf(swordsman, dependencies())).to.equal(0);
    expect(levelsTakenOf(swordsman, dependencies())).to.equal(0);
    expect(nextLevelAt(swordsman, dependencies())).to.equal(2);
    expect(experienceToNextLevel(swordsman, dependencies())).to.equal(2);
    expect(game.extension(unitExperience).entries()).to.eql([]);
  });

  it('should count the levels reached at n² + 1, and those owed until taken', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(...squaredLevelThresholdRules());

    gainExperience(swordsman, 5, 'battle', dependencies());

    expect(experienceOf(swordsman, dependencies())).to.equal(5);
    expect(levelOf(swordsman, dependencies())).to.equal(2);
    expect(levelsOwed(swordsman, dependencies())).to.equal(2);
    expect(nextLevelAt(swordsman, dependencies())).to.equal(2);
    expect(experienceToNextLevel(swordsman, dependencies())).to.equal(5);

    expect(takeLevel(swordsman, dependencies())).to.true;
    expect(levelsOwed(swordsman, dependencies())).to.equal(1);
    expect(nextLevelAt(swordsman, dependencies())).to.equal(5);

    expect(takeLevel(swordsman, dependencies())).to.true;
    expect(levelsOwed(swordsman, dependencies())).to.equal(0);
    expect(levelsTakenOf(swordsman, dependencies())).to.equal(2);
    expect(nextLevelAt(swordsman, dependencies())).to.equal(10);

    expect(takeLevel(swordsman, dependencies())).to.false;
    expect(levelsTakenOf(swordsman, dependencies())).to.equal(2);
  });

  it('should owe no level without a threshold, and stop at one that needs no more than the one before', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    gainExperience(swordsman, 50, 'battle', dependencies());

    expect(levelOf(swordsman, dependencies())).to.equal(0);
    expect(levelsOwed(swordsman, dependencies())).to.equal(0);
    expect(nextLevelAt(swordsman, dependencies())).to.null;
    expect(experienceToNextLevel(swordsman, dependencies())).to.null;
    expect(takeLevel(swordsman, dependencies())).to.false;

    // 2, 5, then 5 again: only two levels can be reached.
    game.rules.register(
      new LevelThreshold(
        new Effect((unit: Unit, level: number): number =>
          level < 3 ? level * level + 1 : 5
        )
      )
    );

    expect(levelOf(swordsman, dependencies())).to.equal(2);
    expect(levelThreshold(swordsman, 2, dependencies())).to.equal(5);
    expect(levelThreshold(swordsman, 3, dependencies())).to.null;
    expect(levelThreshold(swordsman, 0, dependencies())).to.null;
  });

  it('should stop counting at a threshold that never runs out', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(
      new LevelThreshold(new Effect((unit: Unit, level: number) => level))
    );

    gainExperience(swordsman, 1e9, 'battle', dependencies());

    expect(levelOf(swordsman, dependencies())).to.equal(1000);
  });
});

describe('gainExperience', (): void => {
  it('should give nothing to a unit with no promotion class, or a destroyed one, and make no entry', (): void => {
    const { dependencies, game, unit } = setUp(),
      settlers = unit(Settlers),
      swordsman = unit();

    // A destroyed unit, as a game's own `Destroyed` rules leave it.
    swordsman.setDestroyed();

    expect(canGainExperience(settlers, dependencies())).to.false;
    expect(canGainExperience(swordsman, dependencies())).to.false;
    expect(gainExperience(settlers, 5, 'battle', dependencies())).to.equal(0);
    expect(gainExperience(swordsman, 5, 'battle', dependencies())).to.equal(0);
    expect(game.extension(unitExperience).entries()).to.eql([]);
  });

  it('should ignore an amount of 0 or less, or one that is not a number', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    [0, -3, NaN, Infinity].forEach((amount: number): void => {
      expect(
        gainExperience(swordsman, amount, 'battle', dependencies())
      ).to.equal(0);
    });

    expect(game.extension(unitExperience).entries()).to.eql([]);
  });

  it('should change the amount by the modifiers added up, rounded down, unless told not to', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      causes: ExperienceCause[] = [];

    game.rules.register(
      new ExperienceModifier(
        new Effect((unit: Unit, cause: ExperienceCause): number => {
          causes.push(cause);

          return 100;
        })
      ),
      new ExperienceModifier(
        new Criterion(
          (unit: Unit, cause: ExperienceCause): boolean => cause === 'battle'
        ),
        new Effect((): number => -25)
      )
    );

    // 3 × 175% = 5.25
    expect(gainExperience(swordsman, 3, 'battle', dependencies())).to.equal(5);
    // 3 × 200%
    expect(gainExperience(swordsman, 3, 'event', dependencies())).to.equal(6);
    expect(
      gainExperience(swordsman, 3, 'battle', dependencies(), {
        modified: false,
      })
    ).to.equal(3);
    expect(experienceOf(swordsman, dependencies())).to.equal(14);
    expect(causes).to.eql(['battle', 'event']);
  });

  it('should keep a fight under the lowest cap for the other unit, and give nothing at it', (): void => {
    const { dependencies, enemy, game, unit } = setUp(),
      swordsman = unit(),
      pikeman = unit(Pikeman, enemy),
      ally = unit(Pikeman);

    game.rules.register(
      new ExperienceCap(
        new Criterion(
          (unit: Unit, other: Unit): boolean => other.player() === enemy
        ),
        new Effect((): number => 10)
      ),
      new ExperienceCap(
        new Criterion(
          (unit: Unit, other: Unit): boolean => other.player() === enemy
        ),
        new Effect((): number => 8)
      ),
      new ExperienceCap(new Effect((): undefined => undefined))
    );

    expect(
      gainExperience(swordsman, 6, 'battle', dependencies(), { other: pikeman })
    ).to.equal(6);
    expect(
      gainExperience(swordsman, 6, 'battle', dependencies(), { other: pikeman })
    ).to.equal(2);
    expect(
      gainExperience(swordsman, 6, 'battle', dependencies(), { other: pikeman })
    ).to.equal(0);
    // Not capped against a unit no cap applies to, nor without one.
    expect(
      gainExperience(swordsman, 6, 'battle', dependencies(), { other: ally })
    ).to.equal(6);
    expect(gainExperience(swordsman, 1, 'event', dependencies())).to.equal(1);
    expect(experienceOf(swordsman, dependencies())).to.equal(15);
  });

  it('should process ExperienceGained with what was gained, only when something was', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      settlers = unit(Settlers),
      gained: [Unit, number, ExperienceCause][] = [];

    game.rules.register(
      new ExperienceModifier(new Effect((): number => 50)),
      new ExperienceGained(
        new Effect((unit: Unit, amount: number, cause: ExperienceCause) => {
          gained.push([unit, amount, cause]);
        })
      )
    );

    gainExperience(swordsman, 4, 'mission', dependencies());
    gainExperience(swordsman, 0, 'mission', dependencies());
    gainExperience(settlers, 4, 'mission', dependencies());

    expect(gained).to.have.length(1);
    expect(gained[0][0]).to.equal(swordsman);
    expect(gained[0].slice(1)).to.eql([6, 'mission']);
  });

  it('should draw no random number', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      random = Math.random;
    let draws = 0;

    game.rules.register(...squaredLevelThresholdRules());

    Math.random = (): number => {
      draws++;

      return random();
    };

    try {
      gainExperience(swordsman, 7, 'battle', dependencies());
      levelsOwed(swordsman, dependencies());
    } finally {
      Math.random = random;
    }

    expect(draws).to.equal(0);
  });
});

describe('gainFreeExperience', (): void => {
  it('should give the FreeExperience answers added up, for the cause', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit();

    game.rules.register(
      new FreeExperience(new Effect((): number => 3)),
      new FreeExperience(
        new Criterion(
          (unit: Unit, cause: ExperienceCause): boolean => cause === 'created'
        ),
        new Effect((): number => 2)
      )
    );

    expect(gainFreeExperience(swordsman, 'created', dependencies())).to.equal(
      5
    );
    expect(gainFreeExperience(swordsman, 'event', dependencies())).to.equal(3);
    expect(experienceOf(swordsman, dependencies())).to.equal(8);
  });
});

describe('forgetExperience', (): void => {
  it('should forget a unit`s experience and levels taken, and nobody else`s', (): void => {
    const { dependencies, game, unit } = setUp(),
      swordsman = unit(),
      other = unit();

    game.rules.register(...squaredLevelThresholdRules());

    gainExperience(swordsman, 5, 'battle', dependencies());
    gainExperience(other, 2, 'battle', dependencies());
    takeLevel(swordsman, dependencies());

    forgetExperience(swordsman, dependencies());
    forgetExperience(swordsman, dependencies());

    expect(experienceOf(swordsman, dependencies())).to.equal(0);
    expect(levelsTakenOf(swordsman, dependencies())).to.equal(0);
    expect(experienceOf(other, dependencies())).to.equal(2);
    expect(game.extension(unitExperience).entries()).to.have.length(1);
  });
});

describe('the shared game', (): void => {
  it('should be used without dependencies', (): void => {
    const { unit } = setUp(),
      swordsman = unit(Swordsman);

    // The unit's rules aren't the shared game's, which has no promotion class for it.
    expect(gainExperience(swordsman, 5, 'battle')).to.equal(0);
    expect(experienceOf(swordsman)).to.equal(0);
  });
});
