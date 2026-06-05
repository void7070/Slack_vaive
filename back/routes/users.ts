import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import passport from 'passport';
import { User, Workspace } from '../models';
import { isLoggedIn, isNotLoggedIn } from './middlewares';

const router = Router();

// GET /api/users — current logged-in user info
router.get('/', isLoggedIn, (req: Request, res: Response) => {
  res.json(req.user);
});

// POST /api/users — signup
router.post('/', isNotLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, nickname, password } = req.body;
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: '이미 사용 중인 이메일입니다.' });
    }
    const hash = await bcrypt.hash(password, 12);
    await User.create({ email, nickname, password: hash });
    return res.json('ok');
  } catch (err) {
    next(err);
  }
});

// POST /api/users/login
router.post('/login', isNotLoggedIn, (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate('local', (err: Error | null, user: Express.User | false, info: { message: string } | undefined) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({ message: info?.message ?? '이메일 또는 비밀번호가 틀렸습니다.' });
    }
    req.logIn(user, async (loginErr) => {
      if (loginErr) return next(loginErr);
      try {
        const fullUser = await User.findOne({
          where: { id: (user as { id: number }).id },
          include: [
            {
              model: Workspace,
              as: 'Workspaces',
              attributes: ['id', 'name', 'url', 'OwnerId'],
            },
          ],
          attributes: ['id', 'email', 'nickname'],
        });
        return res.json(fullUser);
      } catch (e) {
        return next(e);
      }
    });
  })(req, res, next);
});

// POST /api/users/logout
router.post('/logout', isLoggedIn, (req: Request, res: Response, next: NextFunction) => {
  req.logOut((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    return res.json('ok');
  });
});

export default router;
