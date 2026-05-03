// FILE: frontend/src/components/SettleModal.jsx

import { useState } from 'react'
import api from '../api'

export default function SettleModal({ members, groupId, currentUser, onSuccess, onClose }) {
  const [settle, setSettle] = useState({ paid_to: '', amount: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/settlements/', { group_id: groupId, ...settle })
      onSuccess()
      onClose()
    } catch (err) {
      alert(err.response?.data?.error || "Failed to record settlement")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ 
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', 
      background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 
    }}>
      <div className="card" style={{ width: '400px' }}>
        <h3>Record a Payment</h3>
        <form onSubmit={handleSubmit} style={{ marginTop: '16px' }}>
          <label>Who did you pay?</label>
          <select value={settle.paid_to} onChange={e => setSettle({...settle, paid_to: e.target.value})} required>
            <option value="">Select Member</option>
            {members.filter(m => m.user_id !== currentUser.user_id).map(m => (
              <option key={m.user_id} value={m.user_id}>{m.name}</option>
            ))}
          </select>
          
          <label>Amount (₹)</label>
          <input type="number" step="0.01" value={settle.amount} onChange={e => setSettle({...settle, amount: e.target.value})} required />
          
          <div className="flex mt-20" style={{ gap: '12px' }}>
            <button type="submit" style={{ flex: 1 }} disabled={loading}>
              {loading ? 'Recording...' : 'Record Payment'}
            </button>
            <button type="button" className="secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
