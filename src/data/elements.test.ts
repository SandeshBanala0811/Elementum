import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_NUMBER } from './elements';
import { validateElements } from './validation';
import { getPhaseAtTemperature, parseElectronConfiguration, wavelengthNmToColor } from '../utils/physics';
import { searchElements } from '../utils/search';

test('all 118 elements pass data integrity validation', () => {
  const result = validateElements(ELEMENTS);
  assert.deepEqual(result.errors, [], `Validation errors: ${result.errors.join('; ')}`);
  assert.equal(result.totalElements, 118);
  assert.equal(result.valid, true);
});

test('electron configuration exceptions parse accurately', () => {
  const cr = parseElectronConfiguration(ELEMENT_BY_NUMBER[24].electronConfiguration);
  assert.equal(cr.find((o) => o.n === 3 && o.subshell === 'd')?.electrons, 5);
  assert.equal(cr.find((o) => o.n === 4 && o.subshell === 's')?.electrons, 1);

  const cu = parseElectronConfiguration(ELEMENT_BY_NUMBER[29].electronConfiguration);
  assert.equal(cu.find((o) => o.n === 3 && o.subshell === 'd')?.electrons, 10);
  assert.equal(cu.find((o) => o.n === 4 && o.subshell === 's')?.electrons, 1);

  const pd = parseElectronConfiguration(ELEMENT_BY_NUMBER[46].electronConfiguration);
  assert.equal(pd.find((o) => o.n === 4 && o.subshell === 'd')?.electrons, 10);
  assert.equal(pd.find((o) => o.n === 5 && o.subshell === 's'), undefined);
});

test('phase at temperature handles normal transitions, sublimation, and unmeasured data', () => {
  const gold = ELEMENT_BY_NUMBER[79];
  assert.equal(getPhaseAtTemperature(gold, 300).phase, 'Solid');
  assert.equal(getPhaseAtTemperature(gold, 1500).phase, 'Liquid');
  assert.equal(getPhaseAtTemperature(gold, 4000).phase, 'Gas');

  const carbon = ELEMENT_BY_NUMBER[6];
  assert.equal(getPhaseAtTemperature(carbon, 300).phase, 'Solid');
  assert.equal(getPhaseAtTemperature(carbon, 4200).phase, 'Gas');

  const og = ELEMENT_BY_NUMBER[118];
  assert.equal(getPhaseAtTemperature(og, 300).phase, 'Unknown');
});

test('natural language command search finds liquids at room temperature and gold', () => {
  const liquids = searchElements(ELEMENTS, 'liquid at room temperature');
  const symbols = liquids.map((e) => e.symbol);
  assert.deepEqual(symbols, ['Br', 'Hg']);

  const gold = searchElements(ELEMENTS, 'Au');
  assert.equal(gold[0]?.atomicNumber, 79);
});

test('wavelengthNmToColor returns valid hex colors for visible lines', () => {
  const hAlpha = wavelengthNmToColor(656.3);
  assert.match(hAlpha, /^#[0-9a-f]{6}$/);
});
