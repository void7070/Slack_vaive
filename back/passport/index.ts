import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import { User } from '../models';

export default (): void => {
  passport.serializeUser((user: Express.User, done) => {
    const typedUser = user as { id: number };
    done(null, typedUser.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await User.findOne({
        where: { id },
        include: [
          {
            association: 'Workspaces',
            attributes: ['id', 'name', 'url', 'OwnerId'],
          },
        ],
      });
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  passport.use(
    new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password',
      },
      async (email, password, done) => {
        try {
          const user = await User.findOne({ where: { email } });
          if (!user) {
            return done(null, false, { message: '이메일 또는 비밀번호가 틀렸습니다.' });
          }
          const result = await bcrypt.compare(password, user.password);
          if (!result) {
            return done(null, false, { message: '이메일 또는 비밀번호가 틀렸습니다.' });
          }
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
};
