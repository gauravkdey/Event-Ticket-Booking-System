import { AuthService } from '../../src/services/auth.service';
import { TokenService } from '../../src/services/token.service';
import { InvalidCredentialsError } from '../../src/errors';
import { InMemoryUserRepository } from '../helpers/in-memory-user.repository';

describe('AuthService.login', () => {
  let service: AuthService;
  let tokens: TokenService;
  const creds = { email: 'asha@example.com', password: 'S3cret-pass' };

  beforeEach(async () => {
    tokens = new TokenService('unit-test-secret', '1h');
    service = new AuthService(new InMemoryUserRepository(), { bcryptRounds: 4 }, tokens);
    await service.register({ name: 'Asha', ...creds });
  });

  it('returns a user and a JWT for valid credentials', async () => {
    const session = await service.login(creds);
    expect(session.user).toMatchObject({ email: creds.email, role: 'USER' });
    expect(session.user).not.toHaveProperty('passwordHash');
    expect(typeof session.token).toBe('string');
  });

  it('issues a token carrying the user id and role', async () => {
    const { token, user } = await service.login(creds);
    expect(tokens.verify(token)).toEqual({ id: user.id, role: 'USER' });
  });

  it('matches the email case-insensitively', async () => {
    await expect(service.login({ ...creds, email: 'ASHA@Example.com ' })).resolves.toBeDefined();
  });

  it('rejects a wrong password with a 401', async () => {
    const attempt = service.login({ ...creds, password: 'nope-nope-nope' });
    await expect(attempt).rejects.toBeInstanceOf(InvalidCredentialsError);
    await expect(attempt).rejects.toMatchObject({ statusCode: 401 });
  });

  it('gives the same error for an unknown email so accounts cannot be enumerated', async () => {
    const attempt = service.login({ email: 'ghost@example.com', password: 'whatever123' });
    await expect(attempt).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
});
