import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, API_URL, getToken, getUser } from '../api.js';

const columns = [
  { id: 'new', title: 'Новые' },
  { id: 'in_progress', title: 'В работе' },
  { id: 'done', title: 'Готово' },
];

export default function Dashboard() {
  const user = getUser();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState({ title: 'Учебный проект', description: 'Проект для защиты' });
  const [taskForm, setTaskForm] = useState({ title: 'Сделать задачу', description: 'Описание задачи' });
  const [error, setError] = useState('');

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === Number(selectedProjectId)) || projects[0],
    [projects, selectedProjectId]
  );

  async function loadProjects() {
    if (!getToken()) return;
    const data = await api('/api/projects');
    setProjects(data);
    if (!selectedProjectId && data[0]) setSelectedProjectId(data[0].id);
  }

  useEffect(() => {
    loadProjects().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const socket = io(API_URL);
    socket.on('project:created', loadProjects);
    socket.on('task:created', loadProjects);
    socket.on('task:updated', loadProjects);
    socket.on('task:deleted', loadProjects);
    return () => socket.disconnect();
  }, []);

  if (!user) {
    return (
      <section className="card center">
        <h1>Kanban-доска</h1>
        <p>Для работы с проектом нужно войти или зарегистрироваться.</p>
        <Link className="button-link" to="/register">Зарегистрироваться</Link>
      </section>
    );
  }

  async function createProject(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/projects', {
        method: 'POST',
        body: JSON.stringify(projectForm),
      });
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createTask(event) {
    event.preventDefault();
    if (!selectedProject) return;
    setError('');
    try {
      await api('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ ...taskForm, projectId: selectedProject.id }),
      });
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(taskId, status) {
    await api(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadProjects();
  }

  async function deleteTask(taskId) {
    await api(`/api/tasks/${taskId}`, { method: 'DELETE' });
    await loadProjects();
  }

  return (
    <div className="dashboard">
      <section className="hero">
        <div>
          <h1>Kanban-доска</h1>
          <p>Пользователь: {user.name} · Роль: <strong>{user.role}</strong></p>
        </div>
      </section>

      {error && <p className="error">{error}</p>}

      <div className="forms-grid">
        <form className="card form" onSubmit={createProject}>
          <h2>Создать проект</h2>
          <input value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
          <textarea value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
          <button>Создать проект</button>
        </form>

        <form className="card form" onSubmit={createTask}>
          <h2>Создать задачу</h2>
          <select value={selectedProject?.id || ''} onChange={(e) => setSelectedProjectId(e.target.value)}>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
          </select>
          <input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          <button disabled={!selectedProject}>Создать задачу</button>
        </form>
      </div>

      <section className="board">
        {columns.map((column) => (
          <div className="column" key={column.id}>
            <h2>{column.title}</h2>
            {(selectedProject?.tasks || [])
              .filter((task) => task.status === column.id)
              .map((task) => (
                <article className="task" key={task.id}>
                  <h3>{task.title}</h3>
                  <p>{task.description}</p>
                  <select value={task.status} onChange={(e) => updateStatus(task.id, e.target.value)}>
                    {columns.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                  <button className="danger" onClick={() => deleteTask(task.id)}>Удалить</button>
                </article>
              ))}
          </div>
        ))}
      </section>
    </div>
  );
}
