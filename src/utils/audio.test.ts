import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyClickTarget, classifyKeyEvent, getTypingNoteFreq } from './audio';

test('classifyKeyEvent categorizes letters, macrons, hyphen, editing and ignores modifiers', () => {
  assert.equal(classifyKeyEvent('a'), 'letter');
  assert.equal(classifyKeyEvent('M'), 'letter');
  assert.equal(classifyKeyEvent('ā'), 'accent');
  assert.equal(classifyKeyEvent('ō'), 'accent');
  assert.equal(classifyKeyEvent('-'), 'accent');
  assert.equal(classifyKeyEvent('Backspace'), 'backspace');
  assert.equal(classifyKeyEvent('Delete'), 'delete');
  assert.equal(classifyKeyEvent('Backspace', { ctrlKey: true }), 'delete-word');
  assert.equal(classifyKeyEvent('Backspace', { altKey: true }), 'delete-word');
  assert.equal(classifyKeyEvent('Delete', { metaKey: true }), 'delete-word');
  assert.equal(classifyKeyEvent(' '), 'space');
  assert.equal(classifyKeyEvent('Enter'), 'enter');
  assert.equal(classifyKeyEvent('Shift'), null);
  assert.equal(classifyKeyEvent('Tab'), null);
  assert.equal(classifyKeyEvent('ArrowLeft'), null);
  assert.equal(classifyKeyEvent('a', { ctrlKey: true }), null);
  assert.equal(classifyKeyEvent('v', { metaKey: true }), null);
  assert.equal(classifyKeyEvent('a', { isComposing: true }), null);
});

test('getTypingNoteFreq returns bounded pleasant pentatonic frequencies', () => {
  const f1 = getTypingNoteFreq('m', 0);
  const f2 = getTypingNoteFreq('i', 1);
  const f3 = getTypingNoteFreq('l', 2);
  for (const f of [f1, f2, f3]) {
    assert.ok(f >= 500 && f <= 1200, `Expected pleasant range frequency, got ${f}`);
  }
  assert.equal(getTypingNoteFreq('A', 3), getTypingNoteFreq('a', 3));
});

test('classifyClickTarget distinguishes buttons, surfaces, disabled controls and mute toggle', () => {
  assert.equal(classifyClickTarget({ isInteractive: true }), 'button');
  assert.equal(classifyClickTarget({ isInteractive: false }), 'surface');
  assert.equal(classifyClickTarget({ isInteractive: true, isDisabled: true }), null);
  assert.equal(classifyClickTarget({ isInteractive: true, isToggleMute: true }), null);
});
