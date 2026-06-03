import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import './style.css';
import { clearAuth, getUser } from './api.js';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const About = lazy(() => import('./pages/About.jsx'));

function Layout() {
  const navigate = useNavigate();
  const user = getUser();

  function logout() {
    clearAuth();
    navigate('/login');
  }

  return (
    <>
      <header className="header">
        <div>
          <strong>Fullstack Kanban KR5</strong>
          <span className="subtitle">Контрольная работа №5</span>
        </div>
        <nav>
          <NavLink to="/">Доска</NavLink>
          <NavLink to="/about">О проекте</NavLink>
          {user ? <button onClick={logout}>Выйти</button> : <NavLink to="/login">Вход</NavLink>}
        </nav>
      </header>

      <main className="container">
        <Suspense fallback={<div className="card">Загрузка...</div>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  </React.StrictMode>
);
