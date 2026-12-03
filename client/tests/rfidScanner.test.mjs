import assert from 'node:assert/strict';
import test from 'node:test';
import { RfidScannerBuffer, RfidScannerInput } from '../src/lib/rfidScannerCore.mjs';

test('recognizes a fast reader scan and normalizes its UID', () => {
  const buffer = new RfidScannerBuffer();
  for (const [index, character] of [...' a1b2 '].entries()) {
    buffer.push(character, index * 20);
  }

  assert.deepEqual(buffer.finish(125), { uid: 'A1B2', text: '' });
});

test('does not classify human-paced typing as a scan', () => {
  const buffer = new RfidScannerBuffer();
  let typed = '';
  for (const [index, character] of [...'A1B2C3'].entries()) {
    typed += buffer.push(character, index * 60).flushed;
  }

  const result = buffer.finish(361);
  typed += result.text;
  assert.equal(result.uid, null);
  assert.equal(typed, 'A1B2C3');
});

test('flushes an incomplete buffer after the reset timeout', () => {
  const buffer = new RfidScannerBuffer();
  buffer.push('A', 10);
  buffer.push('B', 20);

  assert.equal(buffer.flush(), 'AB');
  assert.equal(buffer.length, 0);
});

test('requires at least four characters', () => {
  const buffer = new RfidScannerBuffer();
  buffer.push('A', 0);
  buffer.push('B', 10);
  buffer.push('C', 20);

  assert.deepEqual(buffer.finish(30), { uid: null, text: 'ABC' });
});

test('consumes fast keydown events instead of typing the UID into a focused input', () => {
  const scanner = new RfidScannerInput();
  const input = { value: '' };
  for (const [index, character] of [...'a1b2c3'].entries()) {
    const action = scanner.keydown(character, index * 20, input);
    assert.equal(action.preventDefault, true);
    assert.equal(action.stopPropagation, true);
    assert.equal(action.text, '');
  }

  const enter = scanner.keydown('Enter', 130, input);
  assert.equal(enter.uid, 'A1B2C3');
  assert.equal(enter.preventDefault, true);
  assert.equal(enter.text, '');
});

test('replays slow keydown events as typing and does not emit a scan', () => {
  const scanner = new RfidScannerInput();
  const input = { value: '' };
  let typed = '';
  for (const [index, character] of [...'A1B2C3'].entries()) {
    const action = scanner.keydown(character, index * 60, input);
    typed += action.text;
  }

  const enter = scanner.keydown('Enter', 310, input);
  typed += enter.text;
  assert.equal(enter.uid, null);
  assert.equal(enter.preventDefault, false);
  assert.equal(typed, 'A1B2C3');
});

test('a 50ms inter-character gap breaks a scan sequence', () => {
  const scanner = new RfidScannerInput();
  let typed = '';
  for (const [index, character] of [...'A1B2'].entries()) {
    const action = scanner.keydown(character, index * 50, null);
    typed += action.text;
  }

  const enter = scanner.keydown('Enter', 160, null);
  typed += enter.text;
  assert.equal(enter.uid, null);
  assert.equal(typed, 'A1B2');
});
