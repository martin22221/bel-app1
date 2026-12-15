import { describe, it, expect } from 'vitest';
import { shuffle } from '../src/utils/shuffle.js';
import { toId, HttpError } from '../src/utils/httpError.js';

describe('shuffle', () => {
  it('връща същите елементи', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffle(input).sort((a, b) => a - b)).toEqual(input);
  });

  it('не променя оригиналния масив', () => {
    const input = [1, 2, 3, 4, 5];
    shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('работи с празен масив', () => {
    expect(shuffle([])).toEqual([]);
  });
});

describe('toId', () => {
  it('превръща текст в число', () => {
    expect(toId('5')).toBe(5);
    expect(toId(12)).toBe(12);
  });

  it('хвърля 400 при невалидна стойност', () => {
    for (const bad of ['abc', '0', '-3', '1.5', undefined]) {
      expect(() => toId(bad)).toThrow(HttpError);
    }
  });

  it('слага името на параметъра в съобщението', () => {
    expect(() => toId('x', 'topic')).toThrow('Невалиден topic');
  });
});
