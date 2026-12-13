import { normalizeEmail } from '../../src/utils/email';

describe('normalizeEmail', () => {
  it('trims whitespace and lowercases', () => {
    expect(normalizeEmail('  Asha@Example.COM ')).toBe('asha@example.com');
  });
});
