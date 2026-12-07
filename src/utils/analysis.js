const SKILLS = [
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'Python',
  'SQL',
  'AWS',
  'Figma',
  'Agile',
  'Leadership',
  'Communication',
  'Project management',
  'Data analysis',
  'Accessibility',
  'REST APIs',
  'Testing',
  'CSS',
  'HTML',
  'Product strategy',
  'Stakeholder management',
]

const KEYWORD_STOP_WORDS = new Set([
  'about', 'across', 'after', 'also', 'and', 'are', 'build', 'building',
  'candidate', 'company', 'create', 'develop', 'development', 'experience',
  'for', 'from', 'have', 'into', 'looking', 'more', 'must', 'our', 'role',
  'should', 'that', 'their', 'this', 'with', 'will', 'work', 'years', 'your',
])

function containsTerm(text, term) {
  return text.toLowerCase().includes(term.toLowerCase())
}

function extractKeywords(jobDescription) {
  const words = jobDescription.match(/[a-z][a-z+#.-]{2,}/gi) ?? []
  const counts = new Map()
  words.forEach((word) => {
    const normalized = word.toLowerCase().replace(/[.+#-]/g, '')
    if (!KEYWORD_STOP_WORDS.has(normalized) && normalized.length > 3) {
      counts.set(word, (counts.get(word) ?? 0) + 1)
    }
  })
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word]) => word)
}

export function createAnalysis({ resumeText, jobDescription, fileName }) {
  const normalizedResume = resumeText.toLowerCase()
  const normalizedJob = jobDescription.toLowerCase()
  const matchedSkills = SKILLS.filter(
    (skill) =>
      containsTerm(normalizedJob, skill) &&
      containsTerm(normalizedResume, skill),
  )
  const missingSkills = SKILLS.filter(
    (skill) =>
      containsTerm(normalizedJob, skill) &&
      !containsTerm(normalizedResume, skill),
  ).slice(0, 8)
  const keywords = extractKeywords(jobDescription)
  const matchedKeywords = keywords.filter((keyword) =>
    containsTerm(normalizedResume, keyword),
  )
  const missingKeywords = keywords.filter(
    (keyword) => !containsTerm(normalizedResume, keyword),
  )
  const baseScore = keywords.length
    ? Math.round((matchedKeywords.length / keywords.length) * 55 + matchedSkills.length * 5)
    : 56
  const score = Math.max(38, Math.min(96, baseScore))
  const jobWords = normalizedJob.split(/\s+/).filter(Boolean)
  const resumeWords = normalizedResume.split(/\s+/).filter(Boolean)
  const experienceTerms = ['years', 'senior', 'lead', 'manager', 'experience']
  const experienceHits = experienceTerms.filter((term) =>
    normalizedResume.includes(term),
  ).length

  return {
    id: crypto.randomUUID(),
    fileName,
    createdAt: new Date().toISOString(),
    score,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    missingKeywords,
    experienceRelevance: Math.min(96, 48 + experienceHits * 10),
    educationRelevance: normalizedResume.includes('bachelor') || normalizedResume.includes('master')
      ? 84
      : 64,
    strengths: [
      matchedSkills.length
        ? `Your resume clearly highlights ${matchedSkills.slice(0, 3).join(', ')}.`
        : 'Your resume includes relevant experience to build on.',
      matchedKeywords.length
        ? `${matchedKeywords.length} job-description keywords already appear in your resume.`
        : 'Your experience section gives you a foundation to tailor toward this role.',
      resumeWords.length > 140
        ? 'Your resume provides useful detail about your background.'
        : 'Your resume is concise and easy to scan.',
    ],
    weaknesses: [
      missingSkills.length
        ? `Add evidence for ${missingSkills.slice(0, 3).join(', ')} where it reflects your real experience.`
        : 'Make sure each key skill is supported by a specific accomplishment.',
      missingKeywords.length
        ? `Consider naturally incorporating “${missingKeywords.slice(0, 2).join('” and “')}” when accurate.`
        : 'Use measurable outcomes to make your relevant experience more concrete.',
      jobWords.length > 110
        ? 'The job description has several requirements; prioritize the most important ones.'
        : 'Review the role requirements and tailor your summary to the employer.',
    ],
    suggestions: [
      'Move the most role-relevant experience and skills into the top third of your resume.',
      'Replace generic responsibilities with concise bullets that show impact and measurable results.',
      'Use the job description’s language naturally, but only for skills and experience you genuinely have.',
    ],
    summary: `Results-oriented professional with experience in ${matchedSkills.slice(0, 2).join(' and ') || 'relevant role responsibilities'}. Brings a track record of delivering thoughtful solutions, collaborating across teams, and contributing to measurable outcomes. Interested in applying this background to the opportunity at hand.`,
    improvedBullets: [
      'Led a cross-functional initiative that improved team delivery and strengthened stakeholder alignment.',
      'Applied role-relevant tools and processes to streamline workflows and support measurable business outcomes.',
      'Collaborated with partners to identify opportunities, resolve complex challenges, and deliver high-quality results.',
    ],
    disclaimer: 'Simulated demo analysis based on text processed in this browser. Not an actual ATS score or hiring prediction.',
  }
}
