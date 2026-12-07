import asyncHandler from '../utils/asyncHandler.js';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../services/taskService.js';

export const getTasks = asyncHandler(async (req, res) => {
  const tasks = await listTasks(req.params.workspaceId, req.query);
  res.status(200).json({
    success: true,
    data: { tasks },
  });
});

export const createNewTask = asyncHandler(async (req, res) => {
  const task = await createTask(req.params.workspaceId, req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Task created successfully.',
    data: { task },
  });
});

export const getSingleTask = asyncHandler(async (req, res) => {
  const task = await getTaskById(req.params.workspaceId, req.params.taskId);
  res.status(200).json({
    success: true,
    data: { task },
  });
});

export const editTask = asyncHandler(async (req, res) => {
  const task = await updateTask(req.params.workspaceId, req.params.taskId, req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Task updated successfully.',
    data: { task },
  });
});

export const changeTaskStatus = asyncHandler(async (req, res) => {
  const task = await updateTaskStatus(
    req.params.workspaceId,
    req.params.taskId,
    req.user,
    req.body.status
  );
  res.status(200).json({
    success: true,
    message: 'Task status updated.',
    data: { task },
  });
});

export const removeTask = asyncHandler(async (req, res) => {
  const result = await deleteTask(req.params.workspaceId, req.params.taskId);
  res.status(200).json({
    success: true,
    message: result.message,
  });
});
