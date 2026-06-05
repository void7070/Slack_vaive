import { Router, Request, Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { User, Workspace, Channel, ChannelMember, WorkspaceMember } from '../models';
import { isLoggedIn } from './middlewares';

const router = Router();

// GET /api/workspaces — my workspaces
router.get('/', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspaces = await Workspace.findAll({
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
    res.json(workspaces);
  } catch (err) {
    next(err);
  }
});

// POST /api/workspaces — create workspace
router.post('/', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const { workspace, url } = req.body;

    const existing = await Workspace.findOne({ where: { [Op.or]: [{ name: workspace }, { url }] } });
    if (existing) {
      return res.status(400).json({ message: '워크스페이스 이름 또는 URL이 이미 사용 중입니다.' });
    }

    const newWorkspace = await Workspace.create({ name: workspace, url, OwnerId: user.id });

    // Add creator as member
    await WorkspaceMember.create({ WorkspaceId: newWorkspace.id, UserId: user.id });

    // Create general channel
    const channel = await Channel.create({ name: 'general', WorkspaceId: newWorkspace.id, private: false });

    // Add creator as channel member
    await ChannelMember.create({ ChannelId: channel.id, UserId: user.id });

    return res.json(newWorkspace);
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/members
router.get('/:workspace/members', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const members = await User.findAll({
      include: [
        {
          model: Workspace,
          as: 'Workspaces',
          where: { id: workspace.id },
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

// POST /api/workspaces/:workspace/members — invite member by email
router.post('/:workspace/members', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    const invitee = await User.findOne({ where: { email: req.body.email } });
    if (!invitee) {
      return res.status(404).json({ message: '존재하지 않는 사용자입니다.' });
    }
    await WorkspaceMember.create({ WorkspaceId: workspace.id, UserId: invitee.id });
    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// DELETE /api/workspaces/:workspace/members/:id — remove member (owner only)
router.delete('/:workspace/members/:id', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: number };
    const workspace = await Workspace.findOne({ where: { url: req.params.workspace } });
    if (!workspace) {
      return res.status(404).json({ message: '존재하지 않는 워크스페이스입니다.' });
    }
    if (workspace.OwnerId !== user.id) {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }
    await WorkspaceMember.destroy({ where: { WorkspaceId: workspace.id, UserId: req.params.id } });
    res.json('ok');
  } catch (err) {
    next(err);
  }
});

// GET /api/workspaces/:workspace/users/:id — get specific user info within workspace
router.get('/:workspace/users/:id', isLoggedIn, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findOne({
      where: { id: req.params.id },
      attributes: ['id', 'email', 'nickname'],
    });
    if (!user) {
      return res.status(404).json({ message: '없는 사용자입니다.' });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
});

export default router;
