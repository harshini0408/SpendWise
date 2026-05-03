// FILE: frontend/src/components/ExpenseTable.jsx

export default function ExpenseTable({ expenses, onEmailDelete, currentUserId }) {
  return (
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
        {expenses.map(e => (
          <tr key={e.expense_id}>
            <td>{new Date(e.created_at).toLocaleDateString()}</td>
            <td style={{ fontWeight: 500 }}>{e.title}</td>
            <td><span className="badge gray">{e.category}</span></td>
            <td>₹{e.amount}</td>
            <td>{e.paid_by_name}</td>
            <td><span className="badge gray" style={{ textTransform: 'capitalize' }}>{e.split_type}</span></td>
            <td>
              {e.paid_by_id === currentUserId && (
                <button className="danger" style={{ padding: '4px 8px', fontSize: '11px' }} 
                        onClick={() => onEmailDelete(e.expense_id)}>Delete</button>
              )}
            </td>
          </tr>
        ))}
        {expenses.length === 0 && (
          <tr>
            <td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No expenses yet.</td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
