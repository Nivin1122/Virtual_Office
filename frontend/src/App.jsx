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
import HomePage from './HomePage'
import ManagerPage from './ManagerPage'
import EmployeePage from './EmployeePage'
import AdminPage from './AdminPage'





function App() {
  return (
  <div>
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/manager" element={<ManagerPage />} />
          <Route path="/employee" element={<EmployeePage />} />
          <Route path="/admin-dashboard" element={<AdminPage />} />
        </Route>

      </Routes>
    </Router>
  </div>

  )
}

export default App