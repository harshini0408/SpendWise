// FILE: frontend/src/pages/Dashboard.jsx

import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'

export default function Dashboard({ user }) {
  const [summary, setSummary] = useState({ i_owe: 0, owed_to_me: 0 })
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      api.get('/settlements/dashboard'),
      api.get('/groups/')
    ]).then(([sumRes, grpRes]) => {
      setSummary(sumRes.data)
      setGroups(grpRes.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page">Loading dashboard...</div>

  return (
    <div className="page">
      <div className="flex mb-20">
        <h1>Dashboard</h1>
        <button onClick={() => navigate('/groups')}>+ New Group</button>
      </div>

      <div className="grid-2 mb-20" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ color: '#666', fontSize: '13px' }}>You owe</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: summary.i_owe > 0 ? '#dc2626' : '#1a1a1a' }}>
            ₹{summary.i_owe}
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ color: '#666', fontSize: '13px' }}>Owed to you</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: summary.owed_to_me > 0 ? '#166534' : '#1a1a1a' }}>
            ₹{summary.owed_to_me}
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ color: '#666', fontSize: '13px' }}>Groups</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{groups.length}</div>
        </div>
      </div>

      <h3 className="mb-20">Your Groups</h3>
      {groups.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p>You are not in any groups yet.</p>
          <button className="secondary mt-20" onClick={() => navigate('/groups')}>Create or Join a Group</button>
        </div>
      ) : (
        <div className="grid-2">
          {groups.map(g => (
            <div key={g.group_id} className="card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/groups/${g.group_id}`)}>
              <div className="flex">
                <h4 style={{ margin: 0 }}>{g.group_name}</h4>
                <span className="badge gray">{g.member_count} members</span>
              </div>
              <p style={{ fontSize: '13px', color: '#666', margin: '8px 0' }}>{g.description || 'No description'}</p>
              <div style={{ marginTop: '12px', fontSize: '14px' }}>
                Your balance: 
                <span style={{ 
                  marginLeft: '8px', 
                  fontWeight: 'bold', 
                  color: g.my_balance > 0 ? '#166534' : g.my_balance < 0 ? '#dc2626' : '#666' 
                }}>
                  {g.my_balance > 0 ? `+₹${g.my_balance}` : g.my_balance < 0 ? `-₹${Math.abs(g.my_balance)}` : 'Settled'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
