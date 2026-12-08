const SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'AWS',
  'Figma', 'Agile', 'Leadership', 'Communication', 'Project management',
  'Data analysis', 'Accessibility', 'REST APIs', 'Testing', 'CSS', 'HTML',
  'Product strategy', 'Stakeholder management',
]

const STOP_WORDS = new Set([
  'about', 'across', 'after', 'also', 'and', 'are', 'build', 'building',
  'candidate', 'company', 'create', 'develop', 'development', 'experience',
  'for', 'from', 'have', 'into', 'looking', 'more', 'must', 'our', 'role',
  'should', 'that', 'their', 'this', 'with', 'will', 'work', 'years', 'your',
])

const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim()
const hasTerm = (text, term) => ` ${normalize(text)} `.includes(` ${normalize(term)} `)

function extractKeywords(jobDescription) {
  const words = jobDescription.match(/[a-z][a-z+#.-]{2,}/gi) ?? []
  const counts = new Map()
  for (const word of words) {
    const key = normalize(word)
    if (key.length > 3 && !STOP_WORDS.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word]) => word)
}

function points(matches, maximum) {
  return matches.length ? Math.round(maximum * matches.filter(Boolean).length / matches.length) : 0
}

export function createAnalysis({ resumeText, jobDescription, fileName }) {
  const matchedSkills = SKILLS.filter((skill) => hasTerm(jobDescription, skill) && hasTerm(resumeText, skill))
  const missingSkills = SKILLS.filter((skill) => hasTerm(jobDescription, skill) && !hasTerm(resumeText, skill))
  const keywords = extractKeywords(jobDescription)
  const matchedKeywords = keywords.filter((keyword) => hasTerm(resumeText, keyword))
  const missingKeywords = keywords.filter((keyword) => !hasTerm(resumeText, keyword))
  const expTerms = ['years', 'senior', 'lead', 'manager', 'experience']
  const experienceHits = expTerms.filter((term) => hasTerm(resumeText, term)).length
  const educationFound = ['bachelor', 'master', 'degree', 'diploma', 'phd'].some((term) => hasTerm(resumeText, term))
  const projectFound = ['project', 'portfolio', 'built', 'launched'].some((term) => hasTerm(resumeText, term))
  const achievementFound = /\b( increased | reduced | improved | achieved | delivered | saved )\b/i.test(` ${resumeText} `)
  const sections = ['experience', 'education', 'skills'].filter((term) => hasTerm(resumeText, term)).length
  const categories = [
    { name: 'Skills match', max: 30, score: points(SKILLS.filter((s) => hasTerm(jobDescription, s)).map((s) => hasTerm(resumeText, s)), 30), detail: `${matchedSkills.length} of ${matchedSkills.length + missingSkills.length} recognized role skills appear in the resume.`, evidence: matchedSkills },
    { name: 'Experience relevance', max: 25, score: Math.round(25 * Math.min(experienceHits, 4) / 4), detail: `${experienceHits} of 4 experience signals were found using a basic term scan.`, evidence: expTerms.filter((term) => hasTerm(resumeText, term)) },
    { name: 'Keyword coverage', max: 20, score: points(keywords.map((term) => hasTerm(resumeText, term)), 20), detail: `${matchedKeywords.length} of ${keywords.length} extracted role keywords appear in the resume.`, evidence: matchedKeywords },
    { name: 'Education & qualifications', max: 10, score: educationFound ? 10 : 0, detail: educationFound ? 'Education or qualification terms were found.' : 'No common education or qualification terms were found.', evidence: educationFound ? ['Education or qualification term'] : [] },
    { name: 'Projects & achievements', max: 10, score: (projectFound ? 5 : 0) + (achievementFound ? 5 : 0), detail: 'Checks for project language and common measurable impact verbs.', evidence: [projectFound && 'Project language', achievementFound && 'Impact language'].filter(Boolean) },
    { name: 'Structure & readability', max: 5, score: Math.round(5 * sections / 3), detail: `${sections} of 3 common section headings were found in the extracted text.`, evidence: ['experience', 'education', 'skills'].filter((term) => hasTerm(resumeText, term)) },
  ]
  const score = categories.reduce((total, category) => total + category.score, 0)
  const strengths = categories.filter((category) => category.score > 0).map((category) => `${category.name}: ${category.detail}`)
  const weaknesses = categories.filter((category) => category.score < category.max).map((category) => `${category.name}: ${category.detail}`)

  return {
    id: crypto.randomUUID(), fileName, createdAt: new Date().toISOString(), score,
    matchedSkills, missingSkills, matchedKeywords, missingKeywords,
    experienceRelevance: categories[1].max ? Math.round(100 * categories[1].score / categories[1].max) : 0,
    educationRelevance: educationFound ? 100 : 0,
    categories, strengths, weaknesses,
    suggestions: [
      missingSkills.length ? `Review these role skills and add evidence only where they reflect your experience: ${missingSkills.slice(0, 4).join(', ')}.` : 'Support each relevant skill with a concrete example from your experience.',
      missingKeywords.length ? `Where accurate, use role language naturally when describing your work: ${missingKeywords.slice(0, 4).join(', ')}.` : 'Use concise bullets that show the outcome and scope of your work.',
      'Check that the most relevant experience and qualifications are easy to find near the top of the resume.',
    ],
    disclaimer: 'Deterministic browser analysis using recognized skills, keyword presence, and basic resume structure checks. Not an employer ATS score, semantic assessment, or hiring prediction.',
  }
}
