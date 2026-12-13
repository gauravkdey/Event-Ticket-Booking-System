export type Role = 'USER' | 'ADMIN';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export type NewUser = Omit<User, 'id' | 'createdAt'>;

/** Services depend on this abstraction, not on Prisma (Dependency Inversion). */
export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  create(data: NewUser): Promise<User>;
}
