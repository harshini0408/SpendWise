// FILE: frontend/src/App.jsx

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import api from './api'
import Navbar     from './components/Navbar'
import Login      from './pages/Login'
import Register   from './pages/Register'
import Dashboard  from './pages/Dashboard'
import Groups     from './pages/Groups'
import GroupDetail from './pages/GroupDetail'
import AddExpense from './pages/AddExpense'
import Profile    from './pages/Profile'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/auth/me')
      .then(r => setUser(r.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{padding:40, textAlign:'center'}}>Loading SplitEase...</div>

  return (
    <BrowserRouter>
      {user && <Navbar user={user} setUser={setUser} />}
      <div className="main-content">
        <Routes>
          <Route path="/login"    element={!user ? <Login setUser={setUser}/> : <Navigate to="/dashboard"/>} />
          <Route path="/register" element={!user ? <Register setUser={setUser}/> : <Navigate to="/dashboard"/>} />
          <Route path="/dashboard" element={user ? <Dashboard user={user}/> : <Navigate to="/login"/>} />
          <Route path="/groups"    element={user ? <Groups user={user}/> : <Navigate to="/login"/>} />
          <Route path="/groups/:id" element={user ? <GroupDetail user={user}/> : <Navigate to="/login"/>} />
          <Route path="/groups/:id/add-expense" element={user ? <AddExpense user={user}/> : <Navigate to="/login"/>} />
          <Route path="/profile"   element={user ? <Profile user={user}/> : <Navigate to="/login"/>} />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"}/>} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
