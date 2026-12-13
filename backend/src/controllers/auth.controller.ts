import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { loginSchema, registerSchema } from '../schemas/auth.schemas';
import { NotFoundError } from '../errors';

/** HTTP in, HTTP out. All rules live in AuthService. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (req: Request, res: Response) => {
    const input = registerSchema.parse(req.body);
    const user = await this.auth.register(input);
    res.status(201).json({ user, token: this.auth.issueToken(user) });
  };

  login = async (req: Request, res: Response) => {
    const input = loginSchema.parse(req.body);
    res.json(await this.auth.login(input));
  };

  me = async (req: Request, res: Response) => {
    const user = await this.auth.getProfile(req.user!.id);
    if (!user) throw new NotFoundError('User');
    res.json({ user });
  };
}
