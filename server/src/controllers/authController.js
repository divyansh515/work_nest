import asyncHandler from '../utils/asyncHandler.js';
import {
  changeUserPassword,
  getUserProfile,
  loginUser,
  registerUser,
  updateUserProfile,
} from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: result,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user._id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const result = await changeUserPassword(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: result.message,
  });
});
