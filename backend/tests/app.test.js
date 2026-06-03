import request from 'supertest';
import bcrypt from 'bcryptjs';
import { jest } from '@jest/globals';

const users = [];
const projects = [];
const tasks = [];
let userId = 1;
let projectId = 1;
let taskId = 1;

function makeResult(rows) {
  return Promise.resolve({ rows });
}

jest.unstable_mockModule('../src/db.js', () => ({
  pool: {
    query: jest.fn(async (sql, params = []) => {
      if (sql.includes('INSERT INTO users')) {
        if (users.some((user) => user.email === params[1])) {
          const error = new Error('duplicate');
          error.code = '23505';
          throw error;
        }
        const user = {
          id: userId++,
          name: params[0],
          email: params[1],
          password_hash: params[2],
          role: params[3],
        };
        users.push(user);
        return makeResult([{ id: user.id, name: user.name, email: user.email, role: user.role }]);
      }

      if (sql.includes('SELECT * FROM users WHERE email')) {
        return makeResult(users.filter((user) => user.email === params[0]));
      }

      if (sql.includes('INSERT INTO projects')) {
        const project = {
          id: projectId++,
          title: params[0],
          description: params[1],
          owner_id: params[2],
        };
        projects.push(project);
        return makeResult([project]);
      }

      if (sql.includes('FROM projects p')) {
        return makeResult(projects.map((project) => ({ ...project, tasks })));
      }

      if (sql.includes('INSERT INTO tasks')) {
        const task = {
          id: taskId++,
          project_id: params[0],
          title: params[1],
          description: params[2],
          status: 'new',
        };
        tasks.push(task);
        return makeResult([task]);
      }

      if (sql.includes('UPDATE tasks SET status')) {
        const task = tasks.find((item) => item.id === Number(params[1]));
        if (!task) return makeResult([]);
        task.status = params[0];
        return makeResult([task]);
      }

      if (sql.includes('DELETE FROM tasks')) {
        const index = tasks.findIndex((item) => item.id === Number(params[0]));
        if (index === -1) return makeResult([]);
        return makeResult([tasks.splice(index, 1)[0]]);
      }

      return makeResult([]);
    }),
  },
}));

const { createApp } = await import('../src/app.js');
const app = createApp({ emit: jest.fn() });

beforeEach(() => {
  users.length = 0;
  projects.length = 0;
  tasks.length = 0;
  userId = 1;
  projectId = 1;
  taskId = 1;
});

test('health endpoint returns ok', async () => {
  const response = await request(app).get('/api/health');
  expect(response.status).toBe(200);
  expect(response.body.status).toBe('ok');
});

test('register, login, create project and create task', async () => {
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Vlad',
    email: 'vlad@example.com',
    password: '123456',
  });

  expect(registerResponse.status).toBe(201);
  expect(registerResponse.body.accessToken).toBeDefined();

  const loginResponse = await request(app).post('/api/auth/login').send({
    email: 'vlad@example.com',
    password: '123456',
  });

  expect(loginResponse.status).toBe(200);
  const token = loginResponse.body.accessToken;

  const projectResponse = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'KR5', description: 'Test project' });

  expect(projectResponse.status).toBe(201);
  expect(projectResponse.body.title).toBe('KR5');

  const taskResponse = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: projectResponse.body.id, title: 'Frontend' });

  expect(taskResponse.status).toBe(201);
  expect(taskResponse.body.status).toBe('new');
});

test('viewer cannot create projects', async () => {
  const passwordHash = await bcrypt.hash('123456', 10);
  users.push({
    id: userId++,
    name: 'Viewer',
    email: 'viewer@example.com',
    password_hash: passwordHash,
    role: 'viewer',
  });

  const loginResponse = await request(app).post('/api/auth/login').send({
    email: 'viewer@example.com',
    password: '123456',
  });

  const response = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    .send({ title: 'Forbidden project' });

  expect(response.status).toBe(403);
});

test('task status can be updated and task can be deleted', async () => {
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Owner',
    email: 'owner@example.com',
    password: '123456',
  });

  const token = registerResponse.body.accessToken;

  const projectResponse = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Project' });

  const taskResponse = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: projectResponse.body.id, title: 'Task' });

  const updateResponse = await request(app)
    .patch(`/api/tasks/${taskResponse.body.id}/status`)
    .set('Authorization', `Bearer ${token}`)
    .send({ status: 'done' });

  expect(updateResponse.status).toBe(200);
  expect(updateResponse.body.status).toBe('done');

  const deleteResponse = await request(app)
    .delete(`/api/tasks/${taskResponse.body.id}`)
    .set('Authorization', `Bearer ${token}`);

  expect(deleteResponse.status).toBe(200);
});
