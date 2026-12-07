import Project, { PROJECT_STATUSES } from '../models/Project.js';
import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { getWorkspaceActivities } from './activityService.js';
import { listProjects } from './projectService.js';

export const getWorkspaceAnalytics = async (workspaceId) => {
  const now = new Date();

  const [projects, tasks, recentActivities] = await Promise.all([
    listProjects(workspaceId),
    Task.find({ workspace: workspaceId }).populate('project', 'name').populate('assignee', 'name avatarColor'),
    getWorkspaceActivities(workspaceId, 15),
  ]);

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === PROJECT_STATUSES.ACTIVE).length;
  const completedProjects = projects.filter((p) => p.status === PROJECT_STATUSES.COMPLETED).length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === TASK_STATUSES.DONE).length;
  const inProgressTasks = tasks.filter((t) => t.status === TASK_STATUSES.IN_PROGRESS).length;
  const todoTasks = tasks.filter((t) => t.status === TASK_STATUSES.TODO).length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter(
    (t) => t.status !== TASK_STATUSES.DONE && new Date(t.deadline) < now
  ).length;

  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const tasksByStatus = [
    { name: 'To Do', key: TASK_STATUSES.TODO, count: todoTasks },
    { name: 'In Progress', key: TASK_STATUSES.IN_PROGRESS, count: inProgressTasks },
    { name: 'Done', key: TASK_STATUSES.DONE, count: completedTasks },
  ];

  const tasksByPriority = [
    {
      name: 'Low',
      key: TASK_PRIORITIES.LOW,
      count: tasks.filter((t) => t.priority === TASK_PRIORITIES.LOW).length,
    },
    {
      name: 'Medium',
      key: TASK_PRIORITIES.MEDIUM,
      count: tasks.filter((t) => t.priority === TASK_PRIORITIES.MEDIUM).length,
    },
    {
      name: 'High',
      key: TASK_PRIORITIES.HIGH,
      count: tasks.filter((t) => t.priority === TASK_PRIORITIES.HIGH).length,
    },
  ];

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== TASK_STATUSES.DONE)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 6);

  const projectProgress = projects.map((project) => ({
    _id: project._id,
    name: project.name,
    status: project.status,
    deadline: project.deadline,
    totalTasks: project.totalTasks,
    completedTasks: project.completedTasks,
    progress: project.progress,
  }));

  return {
    summary: {
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completionPercentage,
    },
    tasksByStatus,
    tasksByPriority,
    projectProgress,
    upcomingDeadlines,
    recentActivities,
  };
};
