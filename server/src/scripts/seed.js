import { connectDatabase, disconnectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import WorkspaceMembership, { WORKSPACE_ROLES } from '../models/WorkspaceMembership.js';
import Project, { PROJECT_STATUSES } from '../models/Project.js';
import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import Notification, { NOTIFICATION_TYPES } from '../models/Notification.js';
import ActivityLog, { ACTIVITY_ACTIONS } from '../models/ActivityLog.js';

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const seedDatabase = async () => {
  await connectDatabase();

  await Promise.all([
    ActivityLog.deleteMany({}),
    Notification.deleteMany({}),
    Task.deleteMany({}),
    Project.deleteMany({}),
    WorkspaceMembership.deleteMany({}),
    Workspace.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [aarav, priya, rohan] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav@worknest.dev',
      password: 'Password@123',
      jobTitle: 'Lead Full-Stack Engineer',
      bio: 'Building scalable MERN architectures and leading sprint delivery.',
      avatarColor: '#2563EB',
    },
    {
      name: 'Priya Nair',
      email: 'priya@worknest.dev',
      password: 'Password@123',
      jobTitle: 'Product Designer',
      bio: 'Focused on accessible SaaS dashboards and design systems.',
      avatarColor: '#4F46E5',
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@worknest.dev',
      password: 'Password@123',
      jobTitle: 'Backend Developer',
      bio: 'Designing resilient APIs, indexing strategies, and automated tests.',
      avatarColor: '#0EA5E9',
    },
  ]);

  const [engWorkspace, designWorkspace] = await Workspace.create([
    {
      name: 'WorkNest Core Engineering',
      slug: 'worknest-core-engineering',
      description: 'Primary engineering workspace for product releases, APIs, and QA.',
      owner: aarav._id,
    },
    {
      name: 'Campus Capstone Studio',
      slug: 'campus-capstone-studio',
      description: 'Academic BTech capstone deliverables, documentation, and viva prep.',
      owner: priya._id,
    },
  ]);

  await WorkspaceMembership.create([
    { workspace: engWorkspace._id, user: aarav._id, role: WORKSPACE_ROLES.OWNER },
    { workspace: engWorkspace._id, user: priya._id, role: WORKSPACE_ROLES.MEMBER },
    { workspace: engWorkspace._id, user: rohan._id, role: WORKSPACE_ROLES.MEMBER },
    { workspace: designWorkspace._id, user: priya._id, role: WORKSPACE_ROLES.OWNER },
    { workspace: designWorkspace._id, user: aarav._id, role: WORKSPACE_ROLES.MEMBER },
  ]);

  const [portalProject, apiProject, legacyProject, docsProject] = await Project.create([
    {
      workspace: engWorkspace._id,
      name: 'SaaS Dashboard v2',
      description: 'Revamp analytics charts, Kanban drag-and-drop, and notification center.',
      status: PROJECT_STATUSES.ACTIVE,
      deadline: daysFromNow(14),
      createdBy: aarav._id,
      members: [aarav._id, priya._id, rohan._id],
    },
    {
      workspace: engWorkspace._id,
      name: 'Authentication & RBAC Hardening',
      description: 'Implement JWT protection, workspace isolation middleware, and unit tests.',
      status: PROJECT_STATUSES.ACTIVE,
      deadline: daysFromNow(7),
      createdBy: aarav._id,
      members: [aarav._id, rohan._id],
    },
    {
      workspace: engWorkspace._id,
      name: 'Database Schema & Indexing',
      description: 'Finalize Mongoose schemas, compound indexes, and seed scripts.',
      status: PROJECT_STATUSES.COMPLETED,
      deadline: daysFromNow(-3),
      createdBy: rohan._id,
      members: [aarav._id, rohan._id],
    },
    {
      workspace: designWorkspace._id,
      name: 'Final Year Project Documentation',
      description: 'Prepare UML diagrams, DFD, Postman collection, and project report.',
      status: PROJECT_STATUSES.ACTIVE,
      deadline: daysFromNow(10),
      createdBy: priya._id,
      members: [priya._id, aarav._id],
    },
  ]);

  const tasks = await Task.create([
    {
      workspace: engWorkspace._id,
      project: portalProject._id,
      title: 'Design responsive Kanban column cards',
      description: 'Ensure cards display priority badge, assignee avatar, and due date cleanly.',
      status: TASK_STATUSES.DONE,
      priority: TASK_PRIORITIES.HIGH,
      deadline: daysFromNow(-1),
      assignee: priya._id,
      createdBy: aarav._id,
      completedAt: daysFromNow(-1),
    },
    {
      workspace: engWorkspace._id,
      project: portalProject._id,
      title: 'Integrate Recharts productivity charts',
      description: 'Connect status pie chart and priority bar chart to live /analytics endpoint.',
      status: TASK_STATUSES.IN_PROGRESS,
      priority: TASK_PRIORITIES.HIGH,
      deadline: daysFromNow(1),
      assignee: aarav._id,
      createdBy: aarav._id,
    },
    {
      workspace: engWorkspace._id,
      project: portalProject._id,
      title: 'Add empty states and loading skeletons',
      description: 'Provide clear feedback when a project or filter returns zero tasks.',
      status: TASK_STATUSES.TODO,
      priority: TASK_PRIORITIES.LOW,
      deadline: daysFromNow(6),
      assignee: priya._id,
      createdBy: priya._id,
    },
    {
      workspace: engWorkspace._id,
      project: apiProject._id,
      title: 'Fix overdue task notification sync',
      description: 'Ensure overdue tasks assigned to a user trigger dashboard alerts automatically.',
      status: TASK_STATUSES.IN_PROGRESS,
      priority: TASK_PRIORITIES.HIGH,
      deadline: daysFromNow(-2),
      assignee: aarav._id,
      createdBy: rohan._id,
    },
    {
      workspace: engWorkspace._id,
      project: apiProject._id,
      title: 'Write Vitest integration suite for RBAC',
      description: 'Verify non-owners cannot delete projects or edit workspace settings.',
      status: TASK_STATUSES.TODO,
      priority: TASK_PRIORITIES.MEDIUM,
      deadline: daysFromNow(4),
      assignee: rohan._id,
      createdBy: aarav._id,
    },
    {
      workspace: engWorkspace._id,
      project: legacyProject._id,
      title: 'Create compound indexes on Task and Membership',
      description: 'Index workspace+status+priority and unique workspace+user membership.',
      status: TASK_STATUSES.DONE,
      priority: TASK_PRIORITIES.MEDIUM,
      deadline: daysFromNow(-4),
      assignee: rohan._id,
      createdBy: aarav._id,
      completedAt: daysFromNow(-4),
    },
    {
      workspace: designWorkspace._id,
      project: docsProject._id,
      title: 'Export Postman collection for all API routes',
      description: 'Include auth, workspace, project, task, and analytics examples.',
      status: TASK_STATUSES.TODO,
      priority: TASK_PRIORITIES.MEDIUM,
      deadline: daysFromNow(3),
      assignee: aarav._id,
      createdBy: priya._id,
    },
  ]);

  await ActivityLog.create([
    {
      workspace: engWorkspace._id,
      actor: aarav._id,
      action: ACTIVITY_ACTIONS.PROJECT_CREATED,
      entityType: 'project',
      entityId: portalProject._id,
      summary: 'Aarav Sharma created project "SaaS Dashboard v2"',
    },
    {
      workspace: engWorkspace._id,
      actor: priya._id,
      action: ACTIVITY_ACTIONS.TASK_COMPLETED,
      entityType: 'task',
      entityId: tasks[0]._id,
      summary: 'Priya Nair completed task "Design responsive Kanban column cards"',
    },
    {
      workspace: engWorkspace._id,
      actor: rohan._id,
      action: ACTIVITY_ACTIONS.TASK_ASSIGNED,
      entityType: 'task',
      entityId: tasks[3]._id,
      summary: 'Rohan Verma assigned "Fix overdue task notification sync" to Aarav Sharma',
    },
  ]);

  await Notification.create([
    {
      workspace: engWorkspace._id,
      recipient: aarav._id,
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      title: 'New Task Assigned',
      message: 'Rohan Verma assigned you "Fix overdue task notification sync".',
      relatedTask: tasks[3]._id,
      relatedProject: apiProject._id,
    },
  ]);

  console.log('WorkNest database seeded successfully!');
  console.log('Demo Credentials (password for all: Password@123):');
  console.log('  - Owner:  aarav@worknest.dev');
  console.log('  - Member: priya@worknest.dev');
  console.log('  - Member: rohan@worknest.dev');

  await disconnectDatabase();
};

seedDatabase().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
