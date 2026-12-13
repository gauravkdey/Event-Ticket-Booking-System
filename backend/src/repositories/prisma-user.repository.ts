import { PrismaClient, User as UserRow } from '@prisma/client';
import { EmailAlreadyRegisteredError } from '../errors';
import { NewUser, Role, User, UserRepository } from './user.repository';
import { isUniqueViolation } from './prisma-errors';

const toUser = (row: UserRow): User => ({ ...row, role: row.role as Role });

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toUser(row) : null;
  }

  async findById(id: number): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toUser(row) : null;
  }

  async create(data: NewUser): Promise<User> {
    try {
      return toUser(await this.prisma.user.create({ data }));
    } catch (error) {
      // Two simultaneous sign-ups can both pass the "email free?" check; the unique index is the real guard.
      if (isUniqueViolation(error)) throw new EmailAlreadyRegisteredError();
      throw error;
    }
  }
}
