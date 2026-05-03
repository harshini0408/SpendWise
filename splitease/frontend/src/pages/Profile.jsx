// FILE: frontend/src/pages/Profile.jsx

import { useState, useEffect } from 'react'
import api from '../api'

export default function Profile({ user }) {
  const [stats, setStats] = useState({ total_paid: 0, group_count: 0, total_settled: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Aggregating some stats for the profile
    Promise.all([
      api.get('/groups/'),
      api.get('/settlements/dashboard')
    ]).then(([grpRes, setRes]) => {
      const groups = grpRes.data
      setStats({
        group_count: groups.length,
        total_paid: groups.reduce((acc, g) => acc + (g.my_balance > 0 ? g.my_balance : 0), 0),
        total_settled: setRes.data.owed_to_me
      })
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page">
      <h1>Your Profile</h1>
      <div className="grid-2 mt-20">
        <div className="card">
          <h3>Account Info</h3>
          <div style={{ marginTop: '16px' }}>
            <label>Name</label>
            <p style={{ padding: '8px 0', fontWeight: 500 }}>{user.name}</p>
            
            <label>Email</label>
            <p style={{ padding: '8px 0', fontWeight: 500 }}>{user.email}</p>
            
            <label>Member Since</label>
            <p style={{ padding: '8px 0', fontWeight: 500 }}>{new Date(user.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="card">
          <h3>Activity Summary</h3>
          <div style={{ marginTop: '16px' }}>
            <div className="flex mb-20">
              <span>Total Groups</span>
              <span style={{ fontWeight: 'bold' }}>{stats.group_count}</span>
            </div>
            <div className="flex mb-20">
              <span>Amount Owed to You</span>
              <span style={{ fontWeight: 'bold', color: '#166534' }}>₹{stats.total_settled}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
