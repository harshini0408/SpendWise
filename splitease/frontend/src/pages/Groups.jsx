// FILE: frontend/src/pages/Groups.jsx

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function Groups() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [newGroup, setNewGroup] = useState({ group_name: '', description: '' })
  const [inviteCode, setInviteCode] = useState('')
  const [msg, setMsg] = useState({ type: '', text: '' })
  const navigate = useNavigate()

  const fetchGroups = async () => {
    try {
      const res = await api.get('/groups/')
      setGroups(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchGroups() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setMsg({ type: '', text: '' })
    try {
      await api.post('/groups/', newGroup)
      setNewGroup({ group_name: '', description: '' })
      setMsg({ type: 'success', text: 'Group created successfully!' })
      fetchGroups()
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to create group' })
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    setMsg({ type: '', text: '' })
    try {
      await api.post('/groups/join', { invite_code: inviteCode })
      setInviteCode('')
      setMsg({ type: 'success', text: 'Joined group successfully!' })
      fetchGroups()
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to join group' })
    }
  }

  return (
    <div className="page">
      <h1>Manage Groups</h1>
      
      <div className="grid-2 mt-20 mb-20">
        <div className="card">
          <h3>Create a Group</h3>
          <form onSubmit={handleCreate}>
            <label>Group Name</label>
            <input 
              value={newGroup.group_name} 
              onChange={e => setNewGroup({...newGroup, group_name: e.target.value})} 
              placeholder="e.g. Goa Trip 2025" 
              required 
            />
            <label>Description</label>
            <textarea 
              value={newGroup.description} 
              onChange={e => setNewGroup({...newGroup, description: e.target.value})} 
              placeholder="What is this group for?" 
              style={{ width: '100%', marginTop: '4px', padding: '8px', borderRadius: '6px', border: '1px solid #d1d1d1' }}
            />
            <button type="submit" style={{ marginTop: '16px', width: '100%' }}>Create Group</button>
          </form>
        </div>

        <div className="card">
          <h3>Join a Group</h3>
          <form onSubmit={handleJoin}>
            <label>Invite Code</label>
            <input 
              value={inviteCode} 
              onChange={e => setInviteCode(e.target.value)} 
              placeholder="Enter 8-digit code" 
              required 
            />
            <button type="submit" className="secondary" style={{ marginTop: '16px', width: '100%' }}>Join Group</button>
          </form>
          {msg.text && <div className={msg.type === 'error' ? 'error' : 'success'} style={{ marginTop: '12px' }}>{msg.text}</div>}
        </div>
      </div>

      <div className="card">
        <h3>Your Groups</h3>
        {loading ? <p>Loading groups...</p> : (
          <table style={{ marginTop: '10px' }}>
            <thead>
              <tr>
                <th>Group Name</th>
                <th>Members</th>
                <th>Your Balance</th>
                <th>Invite Code</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(g => (
                <tr key={g.group_id}>
                  <td style={{ fontWeight: 500 }}>{g.group_name}</td>
                  <td>{g.member_count}</td>
                  <td>
                    <span className={`badge ${g.my_balance > 0 ? 'green' : g.my_balance < 0 ? 'red' : 'gray'}`}>
                      {g.my_balance > 0 ? `+₹${g.my_balance}` : g.my_balance < 0 ? `-₹${Math.abs(g.my_balance)}` : 'Settled'}
                    </span>
                  </td>
                  <td><code style={{ background: '#f0f0f0', padding: '2px 6px', borderRadius: '4px' }}>{g.invite_code}</code></td>
                  <td>
                    <button className="secondary" onClick={() => navigate(`/groups/${g.group_id}`)}>View</button>
                  </td>
                </tr>
              ))}
              {groups.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                    You are not in any groups yet. Create one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
