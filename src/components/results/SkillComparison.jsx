import { Check, X } from 'lucide-react'

export default function SkillComparison({ matched, missing }) {
  return (
    <section className="panel result-card">
      <div className="card-heading"><div><h2>Skill comparison</h2><p>Skills mentioned in the role and found in resume text</p></div></div>
      <div className="skill-columns">
        <div className="skill-column"><h3><span className="skill-heading-icon skill-match"><Check size={14} /></span>Skills found <span className="skill-count">{matched.length}</span></h3>{matched.length ? <div className="skill-pills">{matched.map((skill) => <span className="skill-pill skill-pill-match" key={skill}>{skill}</span>)}</div> : <p className="muted-copy">No direct skill matches found in the extracted text. Review your resume and the role requirements.</p>}</div>
        <div className="skill-column"><h3><span className="skill-heading-icon skill-missing"><X size={14} /></span>Skills to consider <span className="skill-count">{missing.length}</span></h3>{missing.length ? <div className="skill-pills">{missing.map((skill) => <span className="skill-pill skill-pill-missing" key={skill}>{skill}</span>)}</div> : <p className="muted-copy">No obvious gaps from the demo skill list. Consider whether your achievements show depth.</p>}</div>
      </div>
      <p className="section-footnote">Only include skills that accurately represent your experience.</p>
    </section>
  )
}
