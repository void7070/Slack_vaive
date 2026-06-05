import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './index';

interface DMAttributes {
  id: number;
  content: string;
  SenderId: number;
  ReceiverId: number;
  WorkspaceId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface DMCreationAttributes extends Optional<DMAttributes, 'id'> {}

class DM extends Model<DMAttributes, DMCreationAttributes> implements DMAttributes {
  public id!: number;
  public content!: string;
  public SenderId!: number;
  public ReceiverId!: number;
  public WorkspaceId!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

DM.init(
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
    SenderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    ReceiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    WorkspaceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'DM',
    tableName: 'dms',
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci',
  }
);

export default DM;
