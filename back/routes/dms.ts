import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import multer from 'multer';
import { Op } from 'sequelize';
import { User, Workspace, DM } from '../models';
import { isLoggedIn } from './middlewares';

const router = Router({ mergeParams: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, path.join(__dirname, '../uploads'));
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, path.basename(file.originalname, ext) + '_' + Date.now() + ext);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// GET /api/workspaces/:workspace/dms/:id/chats — DM history
router.get('/:id/chats', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }

    const perPage = parseInt(req.query.perPage as string) || 20;
    const page = parseInt(req.query.page as string) || 1;

    const dms = await DM.findAll({
      where: {
        WorkspaceId: workspace.id,
        [Op.or]: [
          { SenderId: user.id, ReceiverId: parseInt(req.params.id) },
          { SenderId: parseInt(req.params.id), ReceiverId: user.id },
        ],
      },
      limit: perPage,
      offset: (page - 1) * perPage,
      order: [['createdAt', 'DESC']],
      include: [
        { model: User, as: 'Sender', attributes: ['id', 'email', 'nickname'] },
        { model: User, as: 'Receiver', attributes: ['id', 'email', 'nickname'] },
      ],
    });
    res.json(dms);
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/dms/:id/chats — send DM
router.post('/:id/chats', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }

    const dm = await DM.create({
      content: req.body.content,
      SenderId: user.id,
      ReceiverId: parseInt(req.params.id),
      WorkspaceId: workspace.id,
    });

    const fullDm = await DM.findOne({
      where: { id: dm.id },
      include: [
        { model: User, as: 'Sender', attributes: ['id', 'email', 'nickname'] },
        { model: User, as: 'Receiver', attributes: ['id', 'email', 'nickname'] },
      ],
    });

    const io = req.app.get('io');
    const wsNsp = io.of(`/ws-${workspace.url}`);
    wsNsp.emit('dm', fullDm);

    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/dms/:id/images — send image DM
router.post('/:id/images', isLoggedIn, upload.array('image', 10), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }

    const files = req.files as Express.Multer.File[];
    const io = req.app.get('io');
    const wsNsp = io.of(`/ws-${workspace.url}`);

    for (const file of files) {
      const dm = await DM.create({
        content: file.filename,
        SenderId: user.id,
        ReceiverId: parseInt(req.params.id),
        WorkspaceId: workspace.id,
      });
      const fullDm = await DM.findOne({
        where: { id: dm.id },
        include: [
          { model: User, as: 'Sender', attributes: ['id', 'email', 'nickname'] },
          { model: User, as: 'Receiver', attributes: ['id', 'email', 'nickname'] },
        ],
      });
      wsNsp.emit('dm', fullDm);
    }

    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/dms/:id/unreads — unread count
router.get('/:id/unreads', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }

    const after = req.query.after as string;
    const where: Record<string, unknown> = {
      WorkspaceId: workspace.id,
      SenderId: parseInt(req.params.id),
      ReceiverId: user.id,
    };

    if (after) {
      where.createdAt = { [Op.gt]: new Date(after) };
    }

    const count = await DM.count({ where });
    res.json(count);
  } catch (err) {
    next(err);
  }
});

export default router;
