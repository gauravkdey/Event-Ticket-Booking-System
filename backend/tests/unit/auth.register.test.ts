import bcrypt from 'bcrypt';
import { AuthService } from '../../src/services/auth.service';
import { EmailAlreadyRegisteredError } from '../../src/errors';
import { InMemoryUserRepository } from '../helpers/in-memory-user.repository';

describe('AuthService.register', () => {
  let repo: InMemoryUserRepository;
  let service: AuthService;

  const input = { name: 'Asha Verma', email: 'asha@example.com', password: 'S3cret-pass' };

  beforeEach(() => {
    repo = new InMemoryUserRepository();
    // Low cost factor keeps the test suite fast.
    service = new AuthService(repo, { bcryptRounds: 4 });
  });

  it('creates a user with the USER role by default', async () => {
    const user = await service.register(input);
    expect(user).toMatchObject({ name: input.name, email: input.email, role: 'USER' });
  });

  it('never returns the password hash', async () => {
    const user = await service.register(input);
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('stores a bcrypt hash, not the plain password', async () => {
    await service.register(input);
    const stored = await repo.findByEmail(input.email);
    expect(stored!.passwordHash).not.toBe(input.password);
    expect(await bcrypt.compare(input.password, stored!.passwordHash)).toBe(true);
  });

  it('trims and lowercases the email before saving', async () => {
    const user = await service.register({ ...input, email: '  Asha@Example.COM ' });
    expect(user.email).toBe('asha@example.com');
  });

  it('rejects a duplicate email, ignoring case, with a 409 error', async () => {
    await service.register(input);
    const attempt = service.register({ ...input, email: 'ASHA@example.com' });
    await expect(attempt).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
    await expect(attempt).rejects.toMatchObject({ statusCode: 409 });
  });

  it('ignores a role supplied by the caller so nobody can self-promote to ADMIN', async () => {
    const user = await service.register({ ...input, role: 'ADMIN' } as any);
    expect(user.role).toBe('USER');
  });
});
