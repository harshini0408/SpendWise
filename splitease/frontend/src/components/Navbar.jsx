// FILE: frontend/src/components/Navbar.jsx

import { NavLink, useNavigate } from 'react-router-dom'
import api from '../api'

export default function Navbar({ user, setUser }) {
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      navigate('/login')
    } catch (err) {
      console.error("Logout failed", err)
    }
  }

  return (
    <nav style={{ 
      background: '#fff', 
      borderBottom: '1px solid #eee', 
      padding: '0 20px', 
      height: '60px', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ fontWeight: 'bold', fontSize: '20px', cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>
        SplitEase
      </div>
      
      <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
        <NavLink to="/dashboard" className={({isActive}) => isActive ? "active-link" : ""}>Dashboard</NavLink>
        <NavLink to="/groups" className={({isActive}) => isActive ? "active-link" : ""}>Groups</NavLink>
        <NavLink to="/profile" className={({isActive}) => isActive ? "active-link" : ""}>Profile</NavLink>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: '10px' }}>
          <span style={{ fontSize: '14px', color: '#666' }}>{user.name}</span>
          <button onClick={handleLogout} className="secondary" style={{ padding: '6px 12px' }}>Logout</button>
        </div>
      </div>

      <style>{`
        .active-link { font-weight: 600; border-bottom: 2px solid #1a1a1a; padding-bottom: 4px; }
        nav a { font-size: 14px; color: #444; }
        nav a:hover { color: #000; }
      `}</style>
    </nav>
  )
}
