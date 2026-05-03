// FILE: frontend/src/pages/Register.jsx

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'

export default function Register({ setUser }) {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (formData.password !== formData.confirm) return setError("Passwords do not match")
    
    setLoading(true)
    try {
      const res = await api.post('/auth/register', { 
        name: formData.name, 
        email: formData.email, 
        password: formData.password 
      })
      setUser(res.data)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f5f5f5' }}>
      <div className="card" style={{ width: '400px' }}>
        <h2 style={{ marginBottom: '20px', textAlign: 'center' }}>Create Account</h2>
        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input 
            type="text" 
            placeholder="John Doe" 
            value={formData.name} 
            onChange={e => setFormData({...formData, name: e.target.value})} 
            required 
          />

          <label>Email Address</label>
          <input 
            type="email" 
            placeholder="email@example.com" 
            value={formData.email} 
            onChange={e => setFormData({...formData, email: e.target.value})} 
            required 
          />
          
          <label>Password</label>
          <input 
            type="password" 
            placeholder="••••••••" 
            value={formData.password} 
            onChange={e => setFormData({...formData, password: e.target.value})} 
            required 
          />

          <label>Confirm Password</label>
          <input 
            type="password" 
            placeholder="••••••••" 
            value={formData.confirm} 
            onChange={e => setFormData({...formData, confirm: e.target.value})} 
            required 
          />
          
          {error && <div className="error">{error}</div>}
          
          <button type="submit" style={{ width: '100%', marginTop: '24px' }} disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        
        <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: '#666' }}>
          Already have an account? <Link to="/login" style={{ color: '#1a1a1a', fontWeight: 600 }}>Log in</Link>
        </p>
      </div>
    </div>
  )
}
