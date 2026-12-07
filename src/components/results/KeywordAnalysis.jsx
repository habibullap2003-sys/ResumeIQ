import { Check, X } from 'lucide-react'

function KeywordColumn({ title, items, matched }) {
  return <div className="keyword-column"><h3><span className={`keyword-icon ${matched ? 'keyword-icon-match' : 'keyword-icon-missing'}`}>{matched ? <Check size={13} /> : <X size={13} />}</span>{title}</h3>{items.length ? <div className="keyword-list">{items.map((item) => <span className={matched ? 'keyword-match' : 'keyword-missing'} key={item}>{item}</span>)}</div> : <p className="muted-copy">{matched ? 'No obvious job-description keywords found.' : 'No additional role keywords to consider.'}</p>}</div>
}

export default function KeywordAnalysis({ matched, missing }) {
  return <section className="panel result-card"><div className="card-heading"><div><h2>Keyword alignment</h2><p>A simple local comparison of terms in both documents</p></div></div><div className="keyword-columns"><KeywordColumn items={matched} matched title="Found in your resume" /><KeywordColumn items={missing} matched={false} title="Not found in your resume" /></div></section>
}
