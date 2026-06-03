import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { authRequired, allowRoles, createToken } from './auth.js';

const allowedStatuses = ['new', 'in_progress', 'done'];

export function createApp(io = null) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'kanban-kr5-backend' });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, role = 'owner' } = req.body;
    const allowedRoles = ['owner', 'editor', 'viewer', 'admin'];

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Нужно указать name, email и password' });
    }

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'Некорректная роль пользователя' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role`,
        [name, email, passwordHash, role]
      );
      const user = result.rows[0];
      res.status(201).json({ user, accessToken: createToken(user) });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ message: 'Пользователь с таким email уже существует' });
      }
      res.status(500).json({ message: 'Ошибка регистрации' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Нужно указать email и password' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ user: safeUser, accessToken: createToken(safeUser) });
  });

  app.get('/api/projects', authRequired, async (req, res) => {
    const result = await pool.query(
      `SELECT p.*, COALESCE(json_agg(t.* ORDER BY t.id) FILTER (WHERE t.id IS NOT NULL), '[]') AS tasks
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.owner_id = $1 OR $2 IN ('admin', 'editor', 'viewer')
       GROUP BY p.id
       ORDER BY p.id DESC`,
      [req.user.id, req.user.role]
    );
    res.json(result.rows);
  });

  app.post('/api/projects', authRequired, allowRoles('owner', 'editor', 'admin'), async (req, res) => {
    const { title, description = '' } = req.body;
    if (!title) {
      return res.status(400).json({ message: 'Название проекта обязательно' });
    }

    const result = await pool.query(
      `INSERT INTO projects (title, description, owner_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title, description, req.user.id]
    );

    io?.emit('project:created', result.rows[0]);
    res.status(201).json(result.rows[0]);
  });

  app.post('/api/tasks', authRequired, allowRoles('owner', 'editor', 'admin'), async (req, res) => {
    const { projectId, title, description = '' } = req.body;
    if (!projectId || !title) {
      return res.status(400).json({ message: 'Нужно указать projectId и title' });
    }

    const result = await pool.query(
      `INSERT INTO tasks (project_id, title, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [projectId, title, description]
    );

    io?.emit('task:created', result.rows[0]);
    res.status(201).json(result.rows[0]);
  });

  app.patch('/api/tasks/:id/status', authRequired, allowRoles('owner', 'editor', 'admin'), async (req, res) => {
    const { status } = req.body;
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Статус должен быть new, in_progress или done' });
    }

    const result = await pool.query(
      `UPDATE tasks SET status = $1, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ message: 'Задача не найдена' });
    }

    io?.emit('task:updated', result.rows[0]);
    res.json(result.rows[0]);
  });

  app.delete('/api/tasks/:id', authRequired, allowRoles('owner', 'editor', 'admin'), async (req, res) => {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING *', [req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ message: 'Задача не найдена' });
    }

    io?.emit('task:deleted', result.rows[0]);
    res.json({ message: 'Задача удалена', task: result.rows[0] });
  });

  return app;
}
