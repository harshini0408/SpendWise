// FILE: frontend/src/components/BalanceCard.jsx

export default function BalanceCard({ title, amount, color }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ color: '#666', fontSize: '13px' }}>{title}</div>
      <div style={{ fontSize: '24px', fontWeight: 'bold', color: color || '#1a1a1a' }}>
        ₹{amount}
      </div>
    </div>
  )
}
