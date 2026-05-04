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
          <h3>Your Balance Breakdown</h3>
          <div style={{ marginTop: '12px', maxHeight: '300px', overflowY: 'auto' }}>
            {data.user_debts.length > 0 && (() => {
              const debtGroups = data.user_debts.reduce((acc, d) => {
                const member = data.members.find(m => m.name === d.to_name);
                if (!acc[d.to_name]) {
                  const settled = data.settlements_sent_by_person.find(s => s.user_id === member?.user_id)?.total || 0;
                  acc[d.to_name] = { total_splits: 0, settled, items: [] };
                }
                acc[d.to_name].total_splits += parseFloat(d.amount);
                acc[d.to_name].items.push(d);
                return acc;
              }, {});

              const activeDebts = Object.entries(debtGroups).filter(([name, g]) => (g.total_splits - g.settled) > 0.01);

              if (activeDebts.length === 0) return null;

              return (
                <div className="mb-20">
                  <h4 style={{ color: '#dc2626', fontSize: '14px', marginBottom: '12px', borderBottom: '2px solid #fee2e2', paddingBottom: '4px' }}>Who You Owe</h4>
                  {activeDebts.map(([name, group]) => {
                    const remaining = group.total_splits - group.settled;
                    return (
                      <div key={name} style={{ marginBottom: '16px', padding: '10px', background: '#fffafb', borderRadius: '8px', border: '1px solid #fee2e2' }}>
                        <div className="flex" style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                          <span>{name}</span>
                          <span 
                            style={{ color: '#dc2626', cursor: 'pointer', textDecoration: 'underline' }} 
                            title="Click to settle remaining"
                            onClick={() => {
                              const member = data.members.find(m => m.name === name);
                              if (member) setSettle({ paid_to: member.user_id, amount: remaining.toFixed(2) });
                            }}
                          >
                            ₹{remaining.toFixed(2)}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#999', marginBottom: '6px' }}>
                          Original debt: ₹{group.total_splits.toFixed(2)} | Settled: ₹{group.settled.toFixed(2)}
                        </div>
                        {group.items.map((item, idx) => (
                          <div key={idx} className="flex" style={{ fontSize: '12px', color: '#666', padding: '4px 0' }}>
                            <span>• {item.title}</span>
                            <span>₹{item.amount}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {data.user_credits.length > 0 && (() => {
              const creditGroups = data.user_credits.reduce((acc, c) => {
                const member = data.members.find(m => m.name === c.from_name);
                if (!acc[c.from_name]) {
                  const settled = data.settlements_received_by_person.find(s => s.user_id === member?.user_id)?.total || 0;
                  acc[c.from_name] = { total_splits: 0, settled, items: [] };
                }
                acc[c.from_name].total_splits += parseFloat(c.amount);
                acc[c.from_name].items.push(c);
                return acc;
              }, {});

              const activeCredits = Object.entries(creditGroups).filter(([name, g]) => (g.total_splits - g.settled) > 0.01);

              if (activeCredits.length === 0) return null;

              return (
                <div className="mb-20">
                  <h4 style={{ color: '#166534', fontSize: '14px', marginBottom: '12px', borderBottom: '2px solid #dcfce7', paddingBottom: '4px' }}>Who Owes You</h4>
                  {activeCredits.map(([name, group]) => {
                    const remaining = group.total_splits - group.settled;
                    return (
                      <div key={name} style={{ marginBottom: '16px', padding: '10px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #dcfce7' }}>
                        <div className="flex" style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                          <span>{name}</span>
                          <span style={{ color: '#166534' }}>₹{remaining.toFixed(2)}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#999', marginBottom: '6px' }}>
                          Total owed: ₹{group.total_splits.toFixed(2)} | Received: ₹{group.settled.toFixed(2)}
                        </div>
                        {group.items.map((item, idx) => (
                          <div key={idx} className="flex" style={{ fontSize: '12px', color: '#666', padding: '4px 0' }}>
                            <span>• {item.title}</span>
                            <span>₹{item.amount}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {data.user_debts.length === 0 && data.user_credits.length === 0 && (
              <p style={{ color: '#999', fontSize: '13px', textAlign: 'center', padding: '20px' }}>No active splits for you.</p>
            )}
          </div>
          {(data.user_settlements_sent > 0 || data.user_settlements_received > 0) && (
            <div style={{ marginTop: '16px', padding: '12px', background: '#f9fafb', borderRadius: '8px', fontSize: '13px' }}>
              <div className="flex" style={{ marginBottom: '4px' }}>
                <span style={{ color: '#666' }}>Total Settlements Made:</span>
                <span style={{ fontWeight: 600 }}>₹{data.user_settlements_sent}</span>
              </div>
              <div className="flex">
                <span style={{ color: '#666' }}>Total Settlements Received:</span>
                <span style={{ fontWeight: 600 }}>₹{data.user_settlements_received}</span>
              </div>
            </div>
          )}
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
