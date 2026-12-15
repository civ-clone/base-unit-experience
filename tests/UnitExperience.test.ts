import { Pikeman, Swordsman, setUp } from './lib/setUp';
import UnitExperience, { unitExperience } from '../UnitExperience';
import { experienceOf, gainExperience, takeLevel } from '../experience';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { registerExperience } from '../experienceRules';
import Terrain from '@civ-clone/core-terrain/Terrain';
import { save } from '@civ-clone/core-save-game/save';
import { squaredLevelThresholdRules } from '../numbers';

const PLUGINS = { '@civ-clone/base-unit-experience': 'test' };

const savingGame = () => {
  const setup = setUp(),
    { game } = setup;

  game.engine.registerPlugins(PLUGINS);
  registerClasses(game);
  game.classes.register(Swordsman, Pikeman, Terrain);
  registerExperience(game);
  game.rules.register(...squaredLevelThresholdRules());

  return setup;
};

describe('UnitExperienceRegistry', (): void => {
  it('should make a unit`s entry the first time it is asked for, and find it after', (): void => {
    const { game, unit } = setUp(),
      registry = game.extension(unitExperience),
      swordsman = unit();

    expect(registry.getByUnit(swordsman)).to.null;

    const entry = registry.forUnit(swordsman);

    expect(entry).to.be.instanceOf(UnitExperience);
    expect(registry.forUnit(swordsman)).to.equal(entry);
    expect(registry.getByUnit(swordsman)).to.equal(entry);
    expect(registry.entries()).to.eql([entry]);

    registry.forget(swordsman);

    expect(registry.getByUnit(swordsman)).to.null;
  });
});

describe('unitExperience, saved', (): void => {
  it('should be saved, and loaded into a game made from the one saved', (): void => {
    const { dependencies, game, unit } = savingGame(),
      swordsman = unit();

    gainExperience(swordsman, 6, 'battle', dependencies());
    takeLevel(swordsman, dependencies());

    const file = save(game, { name: 'test', createdAt: 0 }),
      loaded = gameForLoad(game);

    expect(file.registries['base-unit-experience:units']).to.have.length(1);

    hydrate(file, loaded);

    const [restored] = loaded.extension(unitExperience).entries();

    expect(restored).to.be.instanceOf(UnitExperience);
    expect(restored.xp()).to.equal(6);
    expect(restored.levelsTaken()).to.equal(1);
    expect(restored.unit()).to.be.instanceOf(Swordsman);
    expect(restored.unit().id()).to.equal(swordsman.id());
    expect(
      experienceOf(restored.unit(), {
        experienceRegistry: loaded.extension(unitExperience),
        ruleRegistry: loaded.rules,
      })
    ).to.equal(6);
  });

  it('should write nothing for a game whose units only had their experience read', (): void => {
    const { dependencies, game, unit } = savingGame(),
      swordsman = unit();

    experienceOf(swordsman, dependencies());
    gainExperience(swordsman, 0, 'battle', dependencies());

    expect(
      save(game, { name: 'test', createdAt: 0 }).registries
    ).to.not.have.property('base-unit-experience:units');
  });
});
