import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

// eslint-disable-next-line @typescript-eslint/no-var-requires
const config = require('../config/config.js')[process.env.NODE_ENV || 'development'];

export const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  dialect: config.dialect,
  logging: false,
});

import User from './user';
import Workspace from './workspace';
import Channel from './channel';
import ChannelChat from './channelChat';
import DM from './dm';
import Mention from './mention';

// WorkspaceMember join table
const WorkspaceMember = sequelize.define(
  'WorkspaceMember',
  {},
  {
    tableName: 'workspacemembers',
    charset: 'utf8',
    collate: 'utf8_general_ci',
  }
);

// ChannelMember join table
const ChannelMember = sequelize.define(
  'ChannelMember',
  {},
  {
    tableName: 'channelmembers',
    charset: 'utf8',
    collate: 'utf8_general_ci',
  }
);

// Associations
User.belongsToMany(Workspace, { through: WorkspaceMember, as: 'Workspaces' });
Workspace.belongsToMany(User, { through: WorkspaceMember, as: 'Members' });

User.belongsToMany(Channel, { through: ChannelMember, as: 'Channels' });
Channel.belongsToMany(User, { through: ChannelMember, as: 'Members' });

Workspace.hasMany(Channel);
Channel.belongsTo(Workspace);

Workspace.hasMany(DM);
DM.belongsTo(Workspace);

Channel.hasMany(ChannelChat);
ChannelChat.belongsTo(Channel);

ChannelChat.belongsTo(User);
User.hasMany(ChannelChat);

DM.belongsTo(User, { as: 'Sender', foreignKey: 'SenderId' });
DM.belongsTo(User, { as: 'Receiver', foreignKey: 'ReceiverId' });
User.hasMany(DM, { as: 'SentDMs', foreignKey: 'SenderId' });
User.hasMany(DM, { as: 'ReceivedDMs', foreignKey: 'ReceiverId' });

Mention.belongsTo(User);
User.hasMany(Mention);

Workspace.belongsTo(User, { as: 'Owner', foreignKey: 'OwnerId' });
User.hasMany(Workspace, { foreignKey: 'OwnerId' });

export { User, Workspace, Channel, ChannelChat, DM, Mention, WorkspaceMember, ChannelMember };
export default sequelize;
