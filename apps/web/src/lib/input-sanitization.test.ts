import { describe, expect, it } from 'vitest';
import { validationPatterns } from './input-sanitization';

describe('password maxLength', () => {
    const { maxLength } = validationPatterns.password.validate;

    it('accepts 72 bytes', () => {
        expect(maxLength('a'.repeat(72))).toBe(true);
        expect(maxLength('é'.repeat(36))).toBe(true);
    });

    it('rejects 73 bytes, however few characters they are', () => {
        expect(maxLength('a'.repeat(73))).toMatch(/Too long/);
        expect(maxLength(`a${'é'.repeat(36)}`)).toMatch(/Too long/);
    });
});
