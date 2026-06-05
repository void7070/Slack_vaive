import { DataTypes, Model, Optional, BelongsToManyAddAssociationMixin } from 'sequelize';
import { sequelize } from './index';

interface ChannelAttributes {
  id: number;
  name: string;
  private: boolean;
  WorkspaceId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ChannelCreationAttributes extends Optional<ChannelAttributes, 'id' | 'private'> {}

class Channel extends Model<ChannelAttributes, ChannelCreationAttributes> implements ChannelAttributes {
  public id!: number;
  public name!: string;
  public private!: boolean;
  public WorkspaceId!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  public addMember!: BelongsToManyAddAssociationMixin<any, number>;
}

Channel.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    private: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    WorkspaceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Channel',
    tableName: 'channels',
    charset: 'utf8',
    collate: 'utf8_general_ci',
  }
);

export default Channel;
