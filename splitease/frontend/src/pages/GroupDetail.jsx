// FILE: frontend/src/pages/GroupDetail.jsx

import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'
import SpendingChart from '../components/SpendingChart'

export default function GroupDetail({ user }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [summary, setSummary] = useState([])
  const [loading, setLoading] = useState(true)
  const [settle, setSettle] = useState({ paid_to: '', amount: '' })

  const fetchData = async () => {
    try {
      const [res, sumRes] = await Promise.all([
        api.get(`/groups/${id}`),
        api.get(`/expenses/group/${id}/summary`)
      ])
      setData(res.data)
      setSummary(sumRes.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [id])

  const handleDeleteExpense = async (eid) => {
    if (!window.confirm("Delete this expense?")) return
    try {
      await api.delete(`/expenses/${eid}`)
      fetchData()
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete")
    }
  }

  const handleSettle = async (e) => {
    e.preventDefault()
    try {
      await api.post('/settlements/', { group_id: id, ...settle })
      setSettle({ paid_to: '', amount: '' })
      fetchData()
    } catch (err) {
      alert(err.response?.data?.error || "Failed to record settlement")
    }
  }

  const exportCSV = async () => {
    try {
      const res = await api.get(`/expenses/group/${id}/export`)
      const headers = ["Date", "Title", "Category", "Amount", "Paid By", "Split Type"]
      const rows = res.data.map(e => [e.created_at, e.title, e.category, e.amount, e.paid_by, e.split_type])
      const csvContent = [headers, ...rows].map(r => r.join(",")).join("\n")
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `expenses_group_${id}.csv`
      a.click()
    } catch (err) {
      alert("Export failed")
    }
  }

  if (loading) return <div className="page">Loading group details...</div>
  if (!data) return <div className="page">Group not found</div>

  return (
    <div className="page">
      <div className="flex mb-20">
        <div>
          <h1>{data.group.group_name}</h1>
          <p style={{ color: '#666' }}>{data.group.description}</p>
          <div style={{ marginTop: '8px', fontSize: '13px' }}>
            Invite Code: <code style={{ background: '#eee', padding: '2px 6px', borderRadius: '4px' }}>{data.group.invite_code}</code>
            <button className="secondary" style={{ marginLeft: '10px', padding: '2px 8px', fontSize: '11px' }} 
                    onClick={() => { navigator.clipboard.writeText(data.group.invite_code); alert("Copied!"); }}>Copy</button>
          </div>
        </div>
        <button onClick={() => navigate(`/groups/${id}/add-expense`)}>+ Add Expense</button>
      </div>

      <div className="grid-2 mb-20">
        <div className="card">
          <h3>Member Balances</h3>
          <div style={{ marginTop: '12px' }}>
            {data.members.map(m => (
              <div key={m.user_id} className="flex" style={{ padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
                <span>{m.name} {m.user_id === user.user_id && <small>(You)</small>}</span>
                <span style={{ fontWeight: 'bold', color: m.net_balance > 0 ? '#166534' : m.net_balance < 0 ? '#dc2626' : '#666' }}>
                  {m.net_balance > 0 ? `+₹${m.net_balance}` : m.net_balance < 0 ? `-₹${Math.abs(m.net_balance)}` : 'Settled'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Spending by Category</h3>
          <SpendingChart data={summary} />
        </div>
      </div>

      <div className="grid-2 mb-20">
        <div className="card">
          <h3>Settle Up</h3>
          <form onSubmit={handleSettle} style={{ marginTop: '10px' }}>
            <label>Who did you pay?</label>
            <select value={settle.paid_to} onChange={e => setSettle({...settle, paid_to: e.target.value})} required>
              <option value="">Select Member</option>
              {data.members.filter(m => m.user_id !== user.user_id).map(m => (
                <option key={m.user_id} value={m.user_id}>{m.name}</option>
              ))}
            </select>
            <label>Amount (₹)</label>
            <input type="number" step="0.01" value={settle.amount} onChange={e => setSettle({...settle, amount: e.target.value})} required />
            <button type="submit" style={{ marginTop: '16px', width: '100%' }}>Record Payment</button>
          </form>
        </div>

        <div className="card">
          <div className="flex">
            <h3>Settlement History</h3>
          </div>
          <div style={{ maxHeight: '200px', overflowY: 'auto', marginTop: '10px' }}>
            {data.settlements.map(s => (
              <div key={s.settlement_id} style={{ fontSize: '13px', padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
                <strong>{s.paid_by_name}</strong> paid <strong>{s.paid_to_name}</strong>
                <div className="flex" style={{ color: '#666', marginTop: '4px' }}>
                  <span>₹{s.amount}</span>
                  <span>{new Date(s.settled_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {data.settlements.length === 0 && <p style={{ color: '#999', fontSize: '13px' }}>No settlements recorded yet.</p>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex mb-20">
          <h3>Expenses</h3>
          <button className="secondary" onClick={exportCSV}>Export CSV</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Paid By</th>
              <th>Split</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.expenses.map(e => (
              <tr key={e.expense_id}>
                <td>{new Date(e.created_at).toLocaleDateString()}</td>
                <td style={{ fontWeight: 500 }}>{e.title}</td>
                <td><span className="badge gray">{e.category}</span></td>
                <td>₹{e.amount}</td>
                <td>{e.paid_by_name}</td>
                <td><span className="badge gray" style={{ textTransform: 'capitalize' }}>{e.split_type}</span></td>
                <td>
                  {e.paid_by_id === user.user_id && (
                    <button className="danger" style={{ padding: '4px 8px', fontSize: '11px' }} 
                            onClick={() => handleDeleteExpense(e.expense_id)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
            {data.expenses.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No expenses yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
