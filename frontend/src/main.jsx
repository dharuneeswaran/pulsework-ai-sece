import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import App from './App.jsx'
import User from './components/User.jsx'
import UserDetails from './components/UserDetails.jsx'
import Tasks from './components/Tasks.jsx'
import TaskDetails from './components/TaskDetails.jsx'
import HomeLayout from './components/HomeLayout.jsx'
import Login from './components/pages/login.jsx'
import Register from './components/pages/register.jsx'
import PublicLayout from './components/layout/publiclayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { WorkspaceProvider } from './context/WorkspaceContext.jsx'
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<WorkspaceProvider><HomeLayout /></WorkspaceProvider>}>
          <Route path="/home" element={<App />} />
          <Route path="user/:userId" element={<UserDetails />} />
          <Route path="user" element={<User />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="tasks/:taskId" element={<TaskDetails />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  </BrowserRouter>
)