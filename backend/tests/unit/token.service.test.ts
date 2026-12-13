import jwt from 'jsonwebtoken';
import { TokenService } from '../../src/services/token.service';
import { UnauthorizedError } from '../../src/errors';

describe('TokenService', () => {
  const tokens = new TokenService('secret-one', '1h');

  it('round-trips the user id and role', () => {
    const token = tokens.sign({ id: 7, role: 'ADMIN' });
    expect(tokens.verify(token)).toEqual({ id: 7, role: 'ADMIN' });
  });

  it('rejects garbage', () => {
    expect(() => tokens.verify('not-a-token')).toThrow(UnauthorizedError);
  });

  it('rejects a token signed with another secret', () => {
    const forged = new TokenService('other-secret', '1h').sign({ id: 1, role: 'ADMIN' });
    expect(() => tokens.verify(forged)).toThrow(UnauthorizedError);
  });

  it('rejects an expired token', () => {
    const expired = jwt.sign({ role: 'USER' }, 'secret-one', { subject: '1', expiresIn: -10 });
    expect(() => tokens.verify(expired)).toThrow(UnauthorizedError);
  });
});
