export default function About() {
  return (
    <section className="card">
      <h1>О проекте</h1>
      <p>
        Это учебный fullstack-проект для контрольной работы №5. Он показывает работу frontend,
        backend, базы данных, JWT-авторизации, RBAC, WebSocket и Docker Compose.
      </p>
      <ul>
        <li>Frontend: React + Vite</li>
        <li>Backend: Express API</li>
        <li>Database: PostgreSQL</li>
        <li>Auth: JWT + роли</li>
        <li>Real-time: Socket.IO</li>
      </ul>
    </section>
  );
}
