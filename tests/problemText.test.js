import { expect, it } from 'vitest';
import { problemText } from '../frontend/src/problemText.js';

it('writes a message of the API as a sentence', () => {
  expect(problemText({ status: 401, message: 'current password is incorrect' })).toBe('Current password is incorrect.');
  expect(problemText({ status: 409, message: 'Sign in instead.' })).toBe('Sign in instead.');
});
