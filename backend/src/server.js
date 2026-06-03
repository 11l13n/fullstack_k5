import dotenv from 'dotenv';
import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { initDb } from './db.js';

dotenv.config();

const port = process.env.PORT || 4000;
const httpServer = http.createServer();
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

const app = createApp(io);
httpServer.on('request', app);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
});

await initDb();

httpServer.listen(port, () => {
  console.log(`Backend API started on http://localhost:${port}`);
});
