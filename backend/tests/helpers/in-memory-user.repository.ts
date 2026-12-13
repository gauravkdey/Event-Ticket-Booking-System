import { User, UserRepository, NewUser } from '../../src/repositories/user.repository';

/** Fake repository so service tests run without a database. */
export class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: number): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: NewUser): Promise<User> {
    const user: User = { id: this.users.length + 1, createdAt: new Date(), ...data };
    this.users.push(user);
    return user;
  }
}
