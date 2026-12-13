import bcrypt from 'bcrypt';
import { EmailAlreadyRegisteredError, InvalidCredentialsError } from '../errors';
import { User, UserRepository } from '../repositories/user.repository';
import { TokenService } from './token.service';
import { normalizeEmail } from '../utils/email';

export type PublicUser = Omit<User, 'passwordHash'>;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface Session {
  token: string;
  user: PublicUser;
}

export interface AuthServiceOptions {
  bcryptRounds: number;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly options: AuthServiceOptions,
    private readonly tokens?: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const email = normalizeEmail(input.email);

    if (await this.users.findByEmail(email)) {
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await bcrypt.hash(input.password, this.options.bcryptRounds);

    // The role is fixed on purpose: callers can never choose their own role.
    const created = await this.users.create({ name: input.name, email, passwordHash, role: 'USER' });
    return toPublicUser(created);
  }

  async login(input: LoginInput): Promise<Session> {
    const email = normalizeEmail(input.email);
    const user = await this.users.findByEmail(email);

    // Same error for "no such user" and "wrong password" so accounts cannot be enumerated.
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }
    return { token: this.issueToken(user), user: toPublicUser(user) };
  }

  /** Creates a signed JWT for a user. */
  issueToken(user: Pick<User, 'id' | 'role'>): string {
    if (!this.tokens) throw new Error('AuthService was created without a TokenService');
    return this.tokens.sign({ id: user.id, role: user.role });
  }

  async getProfile(userId: number): Promise<PublicUser | null> {
    const user = await this.users.findById(userId);
    return user ? toPublicUser(user) : null;
  }
}

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _omitted, ...publicUser } = user;
  return publicUser;
}
