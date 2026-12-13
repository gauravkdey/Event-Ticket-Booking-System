import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors';
import { Role, UserRepository } from '../repositories/user.repository';
import { TokenService } from '../services/token.service';

/**
 * Reads "Authorization: Bearer <jwt>", verifies it and loads the user.
 * The role comes from the database (not the token) so demotions take effect immediately.
 */
export function requireAuth(tokens: TokenService, users: UserRepository): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw new UnauthorizedError();

    const claims = tokens.verify(token);
    const user = await users.findById(claims.id);
    if (!user) throw new UnauthorizedError('This account no longer exists');

    req.user = { id: user.id, role: user.role };
    next();
  };
}

/** Use after requireAuth. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) throw new ForbiddenError('Only admins can do this');
    next();
  };
}
