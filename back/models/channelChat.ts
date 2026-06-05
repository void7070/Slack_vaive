import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './index';

interface ChannelChatAttributes {
  id: number;
  content: string;
  UserId: number;
  ChannelId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ChannelChatCreationAttributes extends Optional<ChannelChatAttributes, 'id'> {}

class ChannelChat extends Model<ChannelChatAttributes, ChannelChatCreationAttributes> implements ChannelChatAttributes {
  public id!: number;
  public content!: string;
  public UserId!: number;
  public ChannelId!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

ChannelChat.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    UserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    ChannelId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'ChannelChat',
    tableName: 'channelchats',
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci',
  }
);

export default ChannelChat;
