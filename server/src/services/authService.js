import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import WorkspaceMembership, { WORKSPACE_ROLES } from '../models/WorkspaceMembership.js';
import ApiError from '../utils/ApiError.js';
import { signAccessToken } from '../utils/jwt.js';
import { assertRequiredFields, slugify } from '../utils/validators.js';

const AVATAR_COLORS = ['#2563EB', '#0EA5E9', '#4F46E5', '#0284C7', '#1D4ED8', '#0891B2'];

const pickAvatarColor = (seedText) => {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = seedText.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const generateUniqueSlug = async (baseName) => {
  const base = slugify(baseName) || 'workspace';
  let candidate = base;
  let counter = 1;
  while (await Workspace.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

export const registerUser = async ({ name, email, password, jobTitle }) => {
  assertRequiredFields({ name, email, password }, ['name', 'email', 'password']);

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    jobTitle: jobTitle?.trim() || 'Product Builder',
    avatarColor: pickAvatarColor(normalizedEmail),
  });

  // Create a default personal workspace so new users land in a ready workspace.
  const firstName = user.name.split(' ')[0];
  const workspaceName = `${firstName}'s Workspace`;
  const slug = await generateUniqueSlug(workspaceName);
  const workspace = await Workspace.create({
    name: workspaceName,
    slug,
    description: 'Default workspace created automatically on signup.',
    owner: user._id,
  });

  await WorkspaceMembership.create({
    workspace: workspace._id,
    user: user._id,
    role: WORKSPACE_ROLES.OWNER,
  });

  const token = signAccessToken({ userId: user._id.toString() });

  return {
    user: user.toJSON(),
    token,
    defaultWorkspace: workspace,
  };
};

export const loginUser = async ({ email, password }) => {
  assertRequiredFields({ email, password }, ['email', 'password']);

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signAccessToken({ userId: user._id.toString() });

  return {
    user: user.toJSON(),
    token,
  };
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
};

export const updateUserProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (updates.name !== undefined) {
    if (!updates.name.trim() || updates.name.trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters.');
    }
    user.name = updates.name.trim();
  }

  if (updates.jobTitle !== undefined) {
    user.jobTitle = updates.jobTitle.trim();
  }

  if (updates.bio !== undefined) {
    user.bio = updates.bio.trim();
  }

  if (updates.avatarColor !== undefined) {
    user.avatarColor = updates.avatarColor;
  }

  await user.save();
  return user;
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  assertRequiredFields({ currentPassword, newPassword }, ['currentPassword', 'newPassword']);

  if (newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters long.');
  }

  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  return { message: 'Password updated successfully.' };
};
