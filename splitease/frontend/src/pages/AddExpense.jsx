// FILE: frontend/src/pages/AddExpense.jsx

import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'

export default function AddExpense({ user }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    title: '', amount: '', category: 'Other', paid_by: user.user_id, split_type: 'equal'
  })
  const [splits, setSplits] = useState([]) // [{user_id, value}]

  useEffect(() => {
    api.get(`/groups/${id}`).then(res => {
      setMembers(res.data.members)
      setSplits(res.data.members.map(m => ({ user_id: m.user_id, value: 0 })))
    }).finally(() => setLoading(false))
  }, [id])

  const handleSplitValueChange = (uid, val) => {
    setSplits(splits.map(s => s.user_id === uid ? { ...s, value: parseFloat(val) || 0 } : s))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const amount = parseFloat(formData.amount)
    
    // Validation
    if (formData.split_type === 'exact') {
      const total = splits.reduce((acc, s) => acc + s.value, 0)
      if (Math.abs(total - amount) > 0.01) return alert(`Total splits (₹${total}) must equal amount (₹${amount})`)
    } else if (formData.split_type === 'percent') {
      const total = splits.reduce((acc, s) => acc + s.value, 0)
      if (Math.abs(total - 100) > 0.01) return alert(`Total percentage (${total}%) must equal 100%`)
    }

    try {
      await api.post('/expenses/', { ...formData, group_id: id, splits })
      navigate(`/groups/${id}`)
    } catch (err) {
      alert(err.response?.data?.error || "Failed to add expense")
    }
  }

  if (loading) return <div className="page">Loading...</div>

  return (
    <div className="page" style={{ maxWidth: '600px' }}>
      <h1>Add Expense</h1>
      <div className="card mt-20">
        <form onSubmit={handleSubmit}>
          <label>Expense Title</label>
          <input type="text" placeholder="e.g. Dinner" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
          
          <label>Total Amount (₹)</label>
          <input type="number" step="0.01" placeholder="0.00" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} required />

          <label>Category</label>
          <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option>Food</option>
            <option>Travel</option>
            <option>Utilities</option>
            <option>Entertainment</option>
            <option>Shopping</option>
            <option>Other</option>
          </select>

          <label>Paid By</label>
          <select value={formData.paid_by} onChange={e => setFormData({...formData, paid_by: parseInt(e.target.value)})}>
            {members.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>

          <label>Split Type</label>
          <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
            {['equal', 'exact', 'percent'].map(type => (
              <label key={type} style={{ margin: 0, fontWeight: 'normal', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <input 
                  type="radio" 
                  name="split_type" 
                  value={type} 
                  checked={formData.split_type === type} 
                  onChange={e => setFormData({...formData, split_type: e.target.value})}
                  style={{ width: 'auto', marginTop: 0, marginRight: '8px' }}
                />
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </label>
            ))}
          </div>

          <div style={{ marginTop: '20px', padding: '15px', background: '#f9f9f9', borderRadius: '6px' }}>
            {formData.split_type === 'equal' && (
              <p style={{ fontSize: '14px', color: '#666' }}>Will be split equally among all {members.length} members.</p>
            )}
            {(formData.split_type === 'exact' || formData.split_type === 'percent') && (
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
                  {formData.split_type === 'exact' ? 'Enter amount for each:' : 'Enter percentage for each:'}
                </p>
                {members.map(m => (
                  <div key={m.user_id} className="flex mb-20" style={{ gap: '10px' }}>
                    <span style={{ fontSize: '14px', flex: 1 }}>{m.name}</span>
                    <input 
                      type="number" 
                      step="0.01" 
                      style={{ width: '100px', marginTop: 0 }} 
                      placeholder="0"
                      onChange={e => handleSplitValueChange(m.user_id, e.target.value)}
                    />
                    <span style={{ fontSize: '14px' }}>{formData.split_type === 'exact' ? '₹' : '%'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex mt-20" style={{ gap: '12px' }}>
            <button type="submit" style={{ flex: 1 }}>Add Expense</button>
            <button type="button" className="secondary" style={{ flex: 1 }} onClick={() => navigate(`/groups/${id}`)}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
