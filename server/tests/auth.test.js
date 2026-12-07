import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Workspace from '../src/models/Workspace.js';
import WorkspaceMembership from '../src/models/WorkspaceMembership.js';

let mongoServer;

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
    WorkspaceMembership.deleteMany({}),
    Workspace.deleteMany({}),
    User.deleteMany({}),
  ]);
});

describe('Authentication & Profile API', () => {
  it('registers a user, hashes password, creates default workspace, and never exposes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@worknest.dev',
      password: 'Password@123',
      jobTitle: 'Software Engineer',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('test@worknest.dev');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.defaultWorkspace).toBeTruthy();

    const storedUser = await User.findOne({ email: 'test@worknest.dev' }).select('+password');
    expect(storedUser.password).not.toBe('Password@123');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@worknest.dev',
      password: 'Password@123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@worknest.dev',
      password: 'Password@123',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@worknest.dev',
      password: 'Password@123',
    });

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'login@worknest.dev',
      password: 'Password@123',
    });
    expect(goodRes.statusCode).toBe(200);
    expect(goodRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@worknest.dev',
      password: 'WrongPassword',
    });
    expect(badRes.statusCode).toBe(401);
    expect(badRes.body.success).toBe(false);
  });

  it('blocks protected routes without Bearer token and allows profile updates with token', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.statusCode).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Profile User',
      email: 'profile@worknest.dev',
      password: 'Password@123',
    });
    const token = regRes.body.data.token;

    const updateRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', jobTitle: 'Tech Lead' });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.user.name).toBe('Updated Name');
    expect(updateRes.body.data.user.jobTitle).toBe('Tech Lead');
  });
});
