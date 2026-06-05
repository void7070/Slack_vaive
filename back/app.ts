import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import path from 'path';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import morgan from 'morgan';
import helmet from 'helmet';
import hpp from 'hpp';

import { sequelize } from './models';
import passportConfig from './passport';
import setupSocket from './socket';
import usersRouter from './routes/users';
import workspacesRouter from './routes/workspaces';
import channelsRouter from './routes/channels';
import dmsRouter from './routes/dms';

const app = express();
const httpServer = http.createServer(app);

// Setup passport
passportConfig();

// Setup Socket.io
const io = setupSocket(httpServer);
app.set('io', io);

// Security middleware (disable in development for easier debugging)
if (process.env.NODE_ENV === 'production') {
  app.use(helmet());
  app.use(hpp());
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// CORS
app.use(
  cors({
    origin: 'http://localhost:3090',
    credentials: true,
  })
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session
app.use(
  session({
    secret: process.env.COOKIE_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    },
  })
);

// Passport
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/api/users', usersRouter);
app.use('/api/workspaces', workspacesRouter);
app.use('/api/workspaces/:workspace/channels', channelsRouter);
app.use('/api/workspaces/:workspace/dms', dmsRouter);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(500).json({ message: err.message });
});

const PORT = process.env.PORT || 3095;

sequelize
  .sync({ force: false })
  .then(() => {
    httpServer.listen(PORT, () => {
      console.info(`Server is running on port ${PORT}`);
    });
  })
  .catch((err: Error) => {
    console.error('DB sync failed:', err);
  });

export default app;
