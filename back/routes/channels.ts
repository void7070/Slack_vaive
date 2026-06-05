import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import multer from 'multer';
import { Op } from 'sequelize';
import { User, Workspace, Channel, ChannelChat, ChannelMember } from '../models';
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

// GET /api/workspaces/:workspace/channels — my channels in workspace
router.get('/', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channels = await Channel.findAll({
      where: { WorkspaceId: workspace.id },
      include: [
        {
          model: User,
          as: 'Members',
          where: { id: user.id },
          attributes: [],
          through: { attributes: [] },
        },
      ],
    });
    res.json(channels);
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/channels — create channel
router.post('/', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.create({ name: req.body.name, WorkspaceId: workspace.id, private: false });
    await ChannelMember.create({ ChannelId: channel.id, UserId: user.id });
    res.json(channel);
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/channels/:channel — channel info
router.get('/:channel', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }
    res.json(channel);
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/channels/:channel/members
router.get('/:channel/members', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }
    const members = await User.findAll({
      include: [
        {
          model: Channel,
          as: 'Channels',
          where: { id: channel.id },
          attributes: [],
          through: { attributes: [] },
        },
      ],
      attributes: ['id', 'email', 'nickname'],
    });
    res.json(members);
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/channels/:channel/members — invite member to channel
router.post('/:channel/members', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }
    const invitee = await User.findOne({ where: { email: req.body.email } });
    if (!invitee) {
      return res.status(404).json({ message: '존재하지 않는 사용자입니다.' });
    }
    await ChannelMember.create({ ChannelId: channel.id, UserId: invitee.id });
    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/channels/:channel/chats — paginated messages
router.get('/:channel/chats', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }

    const perPage = parseInt(req.query.perPage as string) || 20;
    const page = parseInt(req.query.page as string) || 1;

    const chats = await ChannelChat.findAll({
      where: { ChannelId: channel.id },
      limit: perPage,
      offset: (page - 1) * perPage,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'nickname'],
        },
        {
          model: Channel,
          attributes: ['id', 'name', 'WorkspaceId'],
        },
      ],
    });
    res.json(chats);
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/channels/:channel/chats — send message
router.post('/:channel/chats', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }

    const chat = await ChannelChat.create({
      content: req.body.content,
      UserId: user.id,
      ChannelId: channel.id,
    });

    const fullChat = await ChannelChat.findOne({
      where: { id: chat.id },
      include: [
        { model: User, attributes: ['id', 'email', 'nickname'] },
        { model: Channel, attributes: ['id', 'name', 'WorkspaceId'] },
      ],
    });

    const io = req.app.get('io');
    const wsNsp = io.of(`/ws-${workspace.url}`);
    wsNsp.emit('message', fullChat);

    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces/:workspace/channels/:channel/images — upload images
router.post('/:channel/images', isLoggedIn, upload.array('image', 10), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const channel = await Channel.findOne({
      where: { name: req.params.channel, WorkspaceId: workspace.id },
    });
    if (!channel) {
      return res.status(404).json({ message: '존재하지 않는 채널입니다.' });
    }

    const files = req.files as Express.Multer.File[];
    const io = req.app.get('io');
    const wsNsp = io.of(`/ws-${workspace.url}`);

    for (const file of files) {
      const chat = await ChannelChat.create({
        content: file.filename,
        UserId: user.id,
        ChannelId: channel.id,
      });
      const fullChat = await ChannelChat.findOne({
        where: { id: chat.id },
        include: [
          { model: User, attributes: ['id', 'email', 'nickname'] },
          { model: Channel, attributes: ['id', 'name', 'WorkspaceId'] },
        ],
      });
      wsNsp.emit('message', fullChat);
    }

    res.json('ok');
  } catch (err) {
    next(err);
  }
});

export default router;
