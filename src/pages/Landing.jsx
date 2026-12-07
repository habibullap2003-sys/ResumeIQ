import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BarChart3, Check, ChevronDown, FileCheck2, FileText,
  ListChecks, LockKeyhole, MousePointer2, Sparkles, Target, UploadCloud,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { DEMO_FAQS, DEMO_TESTIMONIALS } from '../data/demoData'

function ProductPreview() {
  return (
    <div aria-label="Illustrative ResumeIQ analysis dashboard preview" className="preview-window">
      <div className="preview-topbar"><div className="preview-dots"><i /><i /><i /></div><span>resumeiq.app / report</span><span className="preview-avatar">JL</span></div>
      <div className="preview-body">
        <aside className="preview-sidebar"><div className="preview-logo"><Sparkles size={14} /></div><b /><b /><b /><b /><b /></aside>
        <div className="preview-content">
          <div className="preview-intro"><div><small>SAMPLE REPORT PREVIEW</small><h3>Your resume, in context.</h3></div><span className="preview-label">DEMO REPORT</span></div>
          <div className="preview-score-card">
            <div className="preview-score-ring"><strong>82</strong><small>/100</small></div>
            <div className="preview-score-copy"><span>ROLE ALIGNMENT</span><strong>Strong foundation</strong><p>A few focused edits could help your experience stand out.</p></div>
          </div>
          <div className="preview-grid"><div className="preview-mini-card"><span>SKILLS IN COMMON</span><div className="preview-pills"><i>React</i><i>Product</i><i>Research</i></div></div><div className="preview-mini-card"><span>OPPORTUNITIES</span><div className="preview-bars"><i /><i /><i /><i /></div></div></div>
          <div className="preview-recommendation"><span><Check size={13} /></span><div><b>A more tailored summary</b><small>Bring your most relevant experience forward.</small></div></div>
        </div>
      </div>
      <div className="preview-caption"><span className="caption-pulse" />Illustrative demo report · Not an actual ATS score</div>
    </div>
  )
}

export default function Landing() {
  const [openFaq, setOpenFaq] = useState(0)
  return (
    <div className="marketing-page">
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-grid-pattern" />
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-kicker"><span><Sparkles size={14} /></span> A calmer way to tailor your resume</div>
              <h1>Make your experience <em>stand out.</em></h1>
              <p className="hero-description">Compare your resume with the role you want, see where you already align, and find practical ways to tell your story more clearly.</p>
              <div className="hero-actions"><Link className="button button-primary button-lg" to="/signup">Analyze my resume <ArrowRight size={17} /></Link><a className="button button-secondary button-lg" href="#features">Explore features</a></div>
              <div className="hero-trust"><span><LockKeyhole size={15} /> Processed in your browser</span><i /> <span>No real AI service or ATS</span></div>
            </div>
            <div className="hero-visual"><ProductPreview /><div className="float-note float-note-top"><div className="float-icon"><Target size={17} /></div><div><strong>Clearer alignment</strong><span>Role by role</span></div></div><div className="float-note float-note-bottom"><div className="float-icon float-icon-green"><Check size={17} /></div><div><strong>Actionable next steps</strong><span>Built around your story</span></div></div></div>
          </div>
          <div className="hero-footnote"><span>DESIGNED FOR THOUGHTFUL JOB SEEKERS</span><span>Simple, private, and practical</span></div>
        </section>

        <section className="trust-strip"><p>A useful second look at the details that matter</p><div><span><FileCheck2 size={17} /> Skills and keywords</span><span><BarChart3 size={17} /> Role alignment</span><span><ListChecks size={17} /> Clear next steps</span></div></section>

        <section className="section section-features" id="features">
          <div className="section-heading"><span className="eyebrow">A BETTER WAY TO PREPARE</span><h2>Make every application<br className="desktop-break" /> feel more intentional.</h2><p>Get a structured view of what is already working and where to focus your next edit.</p></div>
          <div className="feature-grid">
            <article className="feature-card"><div className="feature-icon feature-blue"><FileText size={21} /></div><span className="feature-number">01</span><h3>See the overlap</h3><p>Understand which skills and phrases from the role are already present in your resume.</p><div className="feature-decoration feature-tags"><i>React</i><i>Research</i><i>+ more</i></div></article>
            <article className="feature-card feature-card-raised"><div className="feature-icon feature-violet"><BarChart3 size={21} /></div><span className="feature-number">02</span><h3>Spot the gaps</h3><p>Notice relevant requirements that could be easier to find—without stretching the truth.</p><div className="feature-decoration feature-progress"><span><i style={{ width: '72%' }} /></span><small>Role alignment</small></div></article>
            <article className="feature-card"><div className="feature-icon feature-green"><MousePointer2 size={21} /></div><span className="feature-number">03</span><h3>Make a clear next edit</h3><p>Use focused suggestions and sample bullets as a starting point for your own words.</p><div className="feature-decoration feature-check"><Check size={15} /><span>Make it specific</span></div></article>
          </div>
        </section>

        <section className="section how-section" id="how-it-works">
          <div className="how-copy"><span className="eyebrow">HOW IT WORKS</span><h2>Three steps to a<br />more focused resume.</h2><p>No complicated setup. Just a little context and a thoughtful review.</p><Link className="inline-link" to="/signup">Try the demo <ArrowRight size={16} /></Link></div>
          <div className="steps-list">
            <article><span className="step-count">01</span><div><div className="step-icon"><UploadCloud size={19} /></div><h3>Add your resume</h3><p>Upload a PDF. Its selectable text is read locally in your browser.</p></div></article>
            <article><span className="step-count">02</span><div><div className="step-icon"><FileText size={19} /></div><h3>Share the role</h3><p>Paste a job description so the demo can compare relevant terms.</p></div></article>
            <article><span className="step-count">03</span><div><div className="step-icon"><Sparkles size={19} /></div><h3>Review your report</h3><p>See simulated alignment, strengths, and ideas for your next edit.</p></div></article>
          </div>
        </section>

        <section className="benefit-section"><div className="benefit-inner"><div><span className="eyebrow">BUILT TO BE USEFUL</span><h2>Clarity, without the<br />black-box promises.</h2><p>ResumeIQ is designed to help you think through your application—not make decisions for you.</p><Link className="button button-light button-md" to="/signup">Get started <ArrowRight size={16} /></Link></div><div className="benefit-points"><article><div><LockKeyhole size={19} /></div><section><h3>Your document stays local</h3><p>Text extraction and the demo comparison happen inside this browser. No external analysis API.</p></section></article><article><div><Target size={19} /></div><section><h3>Suggestions, not guarantees</h3><p>Use the recommendations as prompts. Keep your application accurate and genuinely yours.</p></section></article><article><div><BarChart3 size={19} /></div><section><h3>Transparent by design</h3><p>Scores are simulated for this demo. They are not real ATS results or hiring predictions.</p></section></article></div></div></section>

        <section className="section testimonial-section"><div className="section-heading"><span className="eyebrow">KIND WORDS</span><h2>A little more confidence<br />in the application process.</h2><p>Illustrative demo testimonials—not real customer endorsements.</p></div><div className="testimonial-grid">{DEMO_TESTIMONIALS.map((testimonial) => <article key={testimonial.initials}><div className="quote-stars">★★★★★</div><blockquote>“{testimonial.quote}”</blockquote><div className="quote-person"><span>{testimonial.initials}</span><div><strong>{testimonial.name}</strong><small>{testimonial.role} · Illustrative demo</small></div></div></article>)}</div></section>

        <section className="pricing-section" id="pricing"><div className="section section-pricing"><div className="section-heading"><span className="eyebrow">SIMPLE PRICING</span><h2>Free to explore.<br />No surprises.</h2><p>Demo plans only. No payments or subscriptions are collected.</p></div><div className="pricing-grid"><article className="price-card"><span className="price-label">STARTER</span><h3>Free</h3><p>For your next application</p><ul><li><Check size={16} /> Resume-to-role comparison</li><li><Check size={16} /> Simulated demo report</li><li><Check size={16} /> Browser-only storage</li></ul><Link className="button button-secondary button-md button-full" to="/signup">Try it free</Link></article><article className="price-card price-card-featured"><span className="price-ribbon">DEMO PLAN</span><span className="price-label">PLUS</span><h3>$0 <small>/ demo</small></h3><p>For a more focused search</p><ul><li><Check size={16} /> Everything in Starter</li><li><Check size={16} /> Review and compare history</li><li><Check size={16} /> Suggestions to explore</li><li><Check size={16} /> Still no external AI</li></ul><Link className="button button-primary button-md button-full" to="/signup">Explore the demo</Link></article></div></div></section>

        <section className="section faq-section" id="faq"><div className="faq-heading"><span className="eyebrow">GOOD TO KNOW</span><h2>Frequently asked<br />questions.</h2><p>Clear answers about this frontend demo.</p></div><div className="faq-list">{DEMO_FAQS.map((faq, index) => <article className={`faq-item${openFaq === index ? ' faq-item-open' : ''}`} key={faq.q}><button aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)} type="button"><span>{faq.q}</span><ChevronDown size={18} /></button>{openFaq === index && <p>{faq.a}</p>}</article>)}</div></section>

        <section className="closing-cta"><div className="closing-icon"><Sparkles size={21} /></div><h2>Ready to give your resume<br />a more thoughtful look?</h2><p>Start with a role you care about. The rest is just a few minutes.</p><Link className="button button-primary button-lg" to="/signup">Analyze my resume <ArrowRight size={17} /></Link></section>
      </main>
      <Footer />
    </div>
  )
}
