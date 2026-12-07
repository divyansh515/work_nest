import mongoose from 'mongoose';

export const WORKSPACE_ROLES = {
  OWNER: 'owner',
  MEMBER: 'member',
};

const workspaceMembershipSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(WORKSPACE_ROLES),
      default: WORKSPACE_ROLES.MEMBER,
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

workspaceMembershipSchema.index({ workspace: 1, user: 1 }, { unique: true });

const WorkspaceMembership = mongoose.model('WorkspaceMembership', workspaceMembershipSchema);

export default WorkspaceMembership;
