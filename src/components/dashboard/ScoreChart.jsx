import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ILLUSTRATIVE_SCORE_TREND } from '../../data/demoData'

export default function ScoreChart({ reports }) {
  const sorted = [...reports].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).slice(-8)
  const data = sorted.length
    ? sorted.map((report, index) => ({ name: `Review ${index + 1}`, score: report.score }))
    : ILLUSTRATIVE_SCORE_TREND

  return (
    <div className="chart-card">
      <div className="card-heading">
        <div><h2>Match score overview</h2><p>{sorted.length ? 'Your latest saved reports' : 'Illustrative score trend'}</p></div>
        <span className="chart-legend"><i /> Match score</span>
      </div>
      <div aria-label="Match score trend chart" className="chart-container" role="img">
        <ResponsiveContainer height="100%" width="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="#edf0f5" strokeDasharray="4 5" vertical={false} />
            <XAxis axisLine={false} dataKey="name" tick={{ fill: '#8a94a6', fontSize: 11 }} tickLine={false} />
            <YAxis axisLine={false} domain={[0, 100]} tick={{ fill: '#8a94a6', fontSize: 11 }} tickLine={false} ticks={[0, 25, 50, 75, 100]} />
            <Tooltip contentStyle={{ border: '1px solid #e8ebf0', borderRadius: 10, boxShadow: '0 8px 24px rgba(20,35,65,.1)', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Match score']} />
            <Line activeDot={{ r: 5, fill: '#4169e1', stroke: '#fff', strokeWidth: 3 }} dataKey="score" dot={{ r: 3, fill: '#4169e1', stroke: '#fff', strokeWidth: 2 }} stroke="#4169e1" strokeWidth={2.5} type="monotone" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {!sorted.length && <span className="chart-note">Example data shown until you save your first analysis.</span>}
    </div>
  )
}
