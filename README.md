# Fullstack Kanban KR5

## Описание

Fullstack Kanban KR5 — итоговый учебный веб-проект для контрольной работы №5 по дисциплине «Фронтенд и бэкенд разработка».

Проект реализует менеджер задач в формате Kanban-доски. Пользователь может зарегистрироваться, войти в систему, создавать проекты и задачи, менять статусы задач: «Новые», «В работе», «Готово». В проекте есть авторизация JWT и ролевая модель доступа RBAC.

## Стек технологий

- Frontend: React, Vite, React Router, Socket.IO Client
- Backend: Node.js, Express, PostgreSQL, JWT, bcryptjs, Socket.IO
- База данных: PostgreSQL
- Авторизация: JWT + RBAC
- Контейнеризация: Docker, Docker Compose
- Тесты: Jest, Supertest

## Функциональность

- Регистрация пользователя
- Авторизация пользователя
- JWT-токен для защищённых запросов
- Роли пользователей: `owner`, `editor`, `viewer`, `admin`
- Создание проектов
- Создание задач
- Изменение статуса задачи
- Удаление задач
- Real-time обновления через WebSocket / Socket.IO
- PostgreSQL для хранения данных
- Docker Compose для запуска всего проекта одной командой

## Запуск проекта

### Требования

- Docker Desktop
- Docker Compose

### Шаги запуска

```bash
git clone <url-репозитория>
cd fullstack-kanban-kr5
docker compose up --build
```

После запуска открыть:

```text
Frontend: http://localhost:3000
Backend API: http://localhost:4000/api/health
```

## Переменные окружения

Файл `backend/.env.example`:

```env
PORT=4000
DATABASE_URL=postgres://kanban_user:kanban_password@postgres:5432/kanban_db
JWT_SECRET=super_secret_change_me
NODE_ENV=development
```

Файл `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:4000
```

## Основные API endpoints

### Проверка сервера

```http
GET /api/health
```

### Регистрация

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Vlad",
  "email": "vlad@example.com",
  "password": "123456"
}
```

### Вход

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "vlad@example.com",
  "password": "123456"
}
```

### Получить проекты

```http
GET /api/projects
Authorization: Bearer <accessToken>
```

### Создать проект

```http
POST /api/projects
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "Учебный проект",
  "description": "Проект для контрольной работы №5"
}
```

### Создать задачу

```http
POST /api/tasks
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "projectId": 1,
  "title": "Сделать frontend",
  "description": "Создать интерфейс Kanban-доски"
}
```

### Изменить статус задачи

```http
PATCH /api/tasks/1/status
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "status": "in_progress"
}
```

## Запуск тестов

Локально внутри папки `backend`:

```bash
npm install
npm run test:coverage
```

Или через Docker:

```bash
docker compose run --rm backend npm run test:coverage
```

## Что показать преподавателю

1. Открыть проект на GitHub.
2. Показать структуру проекта: `frontend`, `backend`, `docker-compose.yml`, `README.md`.
3. Запустить проект командой:

```bash
docker compose up --build
```

4. Открыть frontend: `http://localhost:3000`.
5. Зарегистрировать пользователя.
6. Войти в систему.
7. Создать проект.
8. Создать несколько задач.
9. Переместить задачи между колонками.
10. Показать, что данные сохраняются в PostgreSQL.
11. Показать тесты:

```bash
docker compose run --rm backend npm run test:coverage
```

## Автор

Учебный проект для практического занятия №28 и контрольной работы №5.
