import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Workspace from '../src/models/Workspace.js';
import WorkspaceMembership from '../src/models/WorkspaceMembership.js';
import Project from '../src/models/Project.js';
import Task from '../src/models/Task.js';
import Notification from '../src/models/Notification.js';
import ActivityLog from '../src/models/ActivityLog.js';

let mongoServer;

const registerAndLogin = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password@123',
  });
  return {
    user: res.body.data.user,
    token: res.body.data.token,
    workspace: res.body.data.defaultWorkspace,
  };
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    ActivityLog.deleteMany({}),
    Notification.deleteMany({}),
    Task.deleteMany({}),
    Project.deleteMany({}),
    WorkspaceMembership.deleteMany({}),
    Workspace.deleteMany({}),
    User.deleteMany({}),
  ]);
});

describe('Workspace Isolation, RBAC, CRUD, and Error Handling', () => {
  it('enforces workspace isolation and role-based access control', async () => {
    const owner = await registerAndLogin('Owner User', 'owner@worknest.dev');
    const outsider = await registerAndLogin('Outsider User', 'outsider@worknest.dev');

    // Outsider cannot read owner's workspace
    const forbiddenRes = await request(app)
      .get(`/api/workspaces/${owner.workspace._id}/projects`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    // Invite outsider as a regular member
    const inviteRes = await request(app)
      .post(`/api/workspaces/${owner.workspace._id}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'outsider@worknest.dev', role: 'member' });
    expect(inviteRes.statusCode).toBe(201);

    // Member can create a project, but cannot edit workspace settings or delete projects
    const createProjRes = await request(app)
      .post(`/api/workspaces/${owner.workspace._id}/projects`)
      .set('Authorization', `Bearer ${outsider.token}`)
      .send({
        name: 'Member Project',
        description: 'Created by member',
        deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
      });
    expect(createProjRes.statusCode).toBe(201);
    const projectId = createProjRes.body.data.project._id;

    const editWsRes = await request(app)
      .put(`/api/workspaces/${owner.workspace._id}`)
      .set('Authorization', `Bearer ${outsider.token}`)
      .send({ name: 'Hijacked Name' });
    expect(editWsRes.statusCode).toBe(403);

    const deleteProjRes = await request(app)
      .delete(`/api/workspaces/${owner.workspace._id}/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(deleteProjRes.statusCode).toBe(403);
  });

  it('supports full Project & Task CRUD, Kanban transitions, analytics, notifications, and activity logs', async () => {
    const owner = await registerAndLogin('Aarav Owner', 'aarav.test@worknest.dev');
    const member = await registerAndLogin('Priya Member', 'priya.test@worknest.dev');
    const wsId = owner.workspace._id;

    await request(app)
      .post(`/api/workspaces/${wsId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'priya.test@worknest.dev', role: 'member' });

    // Create project
    const projRes = await request(app)
      .post(`/api/workspaces/${wsId}/projects`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Release 1.0',
        description: 'Production release milestone',
        deadline: new Date(Date.now() + 10 * 86400000).toISOString(),
        members: [owner.user._id, member.user._id],
      });
    expect(projRes.statusCode).toBe(201);
    const projectId = projRes.body.data.project._id;

    // Create task assigned to member
    const taskRes = await request(app)
      .post(`/api/workspaces/${wsId}/tasks`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Build Kanban Board',
        description: 'Implement 3 columns',
        projectId,
        assigneeId: member.user._id,
        priority: 'high',
        status: 'todo',
        deadline: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(taskRes.statusCode).toBe(201);
    const taskId = taskRes.body.data.task._id;

    // Member receives assignment + approaching deadline notification
    const notifRes = await request(app)
      .get(`/api/workspaces/${wsId}/notifications`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(notifRes.statusCode).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThanOrEqual(1);

    // Move task to Done via Kanban status endpoint
    const moveRes = await request(app)
      .patch(`/api/workspaces/${wsId}/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ status: 'done' });
    expect(moveRes.statusCode).toBe(200);
    expect(moveRes.body.data.task.status).toBe('done');
    expect(moveRes.body.data.task.completedAt).toBeTruthy();

    // Verify analytics reflect 100% completion
    const analyticsRes = await request(app)
      .get(`/api/workspaces/${wsId}/analytics`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(analyticsRes.statusCode).toBe(200);
    expect(analyticsRes.body.data.summary.totalProjects).toBe(1);
    expect(analyticsRes.body.data.summary.totalTasks).toBe(1);
    expect(analyticsRes.body.data.summary.completedTasks).toBe(1);
    expect(analyticsRes.body.data.summary.completionPercentage).toBe(100);
    expect(analyticsRes.body.data.recentActivities.length).toBeGreaterThanOrEqual(3);

    // Delete task
    const delTaskRes = await request(app)
      .delete(`/api/workspaces/${wsId}/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delTaskRes.statusCode).toBe(200);
  });

  it('handles invalid ObjectIds, missing required fields, and unknown routes cleanly', async () => {
    const user = await registerAndLogin('Err User', 'err@worknest.dev');
    const wsId = user.workspace._id;

    const badIdRes = await request(app)
      .get('/api/workspaces/not-a-valid-object-id/projects')
      .set('Authorization', `Bearer ${user.token}`);
    expect(badIdRes.statusCode).toBe(400);
    expect(badIdRes.body.success).toBe(false);

    const missingFieldsRes = await request(app)
      .post(`/api/workspaces/${wsId}/projects`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ description: 'Missing name and deadline' });
    expect(missingFieldsRes.statusCode).toBe(400);

    const notFoundRes = await request(app).get('/api/nonexistent-endpoint');
    expect(notFoundRes.statusCode).toBe(404);
  });
});
