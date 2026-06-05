import { DataTypes, Model, Optional, BelongsToManyAddAssociationMixin, HasManyCreateAssociationMixin } from 'sequelize';
import { sequelize } from './index';

interface WorkspaceAttributes {
  id: number;
  name: string;
  url: string;
  OwnerId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface WorkspaceCreationAttributes extends Optional<WorkspaceAttributes, 'id'> {}

class Workspace extends Model<WorkspaceAttributes, WorkspaceCreationAttributes> implements WorkspaceAttributes {
  public id!: number;
  public name!: string;
  public url!: string;
  public OwnerId!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  public addMember!: BelongsToManyAddAssociationMixin<any, number>;
  public createChannel!: HasManyCreateAssociationMixin<any>;
}

Workspace.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
    },
    url: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
    },
    OwnerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Workspace',
    tableName: 'workspaces',
    charset: 'utf8',
    collate: 'utf8_general_ci',
  }
);

export default Workspace;
