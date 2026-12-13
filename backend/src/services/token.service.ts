import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors';
import { Role } from '../repositories/user.repository';

export interface TokenClaims {
  id: number;
  role: Role;
}

/** Signs and verifies the JWTs used for authentication. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(claims: TokenClaims): string {
    return jwt.sign({ role: claims.role }, this.secret, {
      subject: String(claims.id),
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenClaims {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { id: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw new UnauthorizedError('Your session has expired. Please log in again.');
    }
  }
}
