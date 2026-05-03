// FILE: frontend/src/components/SpendingChart.jsx

import { Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const COLORS = [
  '#2563eb', // Blue
  '#dc2626', // Red
  '#059669', // Green
  '#d97706', // Yellow
  '#7c3aed', // Purple
  '#4b5563'  // Gray
]

export default function SpendingChart({ data }) {
  if (!data || data.length === 0) {
    return <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No spending data available</div>
  }

  const chartData = {
    labels: data.map(d => d.category),
    datasets: [{
      data: data.map(d => d.total),
      backgroundColor: COLORS,
      borderWidth: 1
    }]
  }

  return (
    <div style={{ maxWidth: '300px', margin: '0 auto' }}>
      <Doughnut data={chartData} options={{ maintainAspectRatio: true }} />
    </div>
  )
}
