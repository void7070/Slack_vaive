import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './index';

interface MentionAttributes {
  id: number;
  type: 'channel' | 'dm';
  ChatId: number;
  UserId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface MentionCreationAttributes extends Optional<MentionAttributes, 'id'> {}

class Mention extends Model<MentionAttributes, MentionCreationAttributes> implements MentionAttributes {
  public id!: number;
  public type!: 'channel' | 'dm';
  public ChatId!: number;
  public UserId!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Mention.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    type: {
      type: DataTypes.ENUM('channel', 'dm'),
      allowNull: false,
    },
    ChatId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    UserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Mention',
    tableName: 'mentions',
    charset: 'utf8',
    collate: 'utf8_general_ci',
  }
);

export default Mention;
