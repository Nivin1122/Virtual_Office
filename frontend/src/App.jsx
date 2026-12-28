import { use, useState,useEffect } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import axios from 'axios'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import LoginPage from './Login_page'
import RegisterPage from './RegisterPage'
import AdminPage from './AdminPage'
import DashboardPage from './pages/DashboardPage'
import Navbar from './components/Navbar'
import MainLayout from './layouts/MainLayout'
import ProfilePage from './pages/ProfilePage'
import ChatPage from './pages/ChatPage'




function App() {
  return (
  <div>
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute allowedRoles={["manager", "employee"]} />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/manager" element={<DashboardPage />} />
            <Route path="/employee" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:userId" element={<ChatPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin-dashboard" element={<AdminPage />} />
          <Route path="/admin-profile" element={<ProfilePage />} />
        </Route>

      </Routes>
    </Router>
  </div>

  )
}

export default App