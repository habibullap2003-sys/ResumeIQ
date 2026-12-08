const RECOGNIZED_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'AWS',
  'Figma', 'Agile', 'Leadership', 'Communication', 'Project management',
  'Data analysis', 'Accessibility', 'REST APIs', 'Testing', 'CSS', 'HTML',
  'Product strategy', 'Stakeholder management', 'Java', 'C++', 'C#', 'Go',
  'Ruby', 'Django', 'Node', 'Express', 'PostgreSQL', 'Docker', 'Kubernetes',
  'CI/CD', 'Git', 'Linux', 'GraphQL', 'Vue', 'Angular', 'Next.js', 'Excel',
]
const STOP_WORDS = new Set([
  'about', 'across', 'after', 'also', 'and', 'are', 'build', 'building',
  'candidate', 'company', 'create', 'develop', 'development', 'experience',
  'for', 'from', 'have', 'into', 'looking', 'more', 'must', 'our', 'role',
  'should', 'that', 'their', 'this', 'with', 'will', 'work', 'years', 'your',
  'ability', 'responsibilities', 'requirements', 'preferred', 'required',
])

const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9+#/]+/g, ' ').trim()
const includesTerm = (text, term) => ` ${normalize(text)} `.includes(` ${normalize(term)} `)

function keywordsFrom(description) {
  const counts = new Map()
  for (const word of description.match(/[a-z][a-z+#./-]{2,}/gi) ?? []) {
    const key = normalize(word)
    if (key.length > 3 && !STOP_WORDS.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([word]) => word)
}

function excerptFor(text, terms) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const found = lines.filter((line) => terms.some((term) => includesTerm(line, term)))
  return [...new Set(found)].slice(0, 3).map((line) => line.slice(0, 280))
}

function pointsFrom(matches, maximum) {
  return matches.length ? Math.round(maximum * matches.filter(Boolean).length / matches.length) : 0
}

export function scoreResume({ resumeText, resumeContent, jobDescription }) {
  const recognizedRequirements = RECOGNIZED_SKILLS.filter((skill) => includesTerm(jobDescription, skill))
  const matchedSkills = recognizedRequirements.filter((skill) => includesTerm(resumeText, skill))
  const missingSkills = recognizedRequirements.filter((skill) => !includesTerm(resumeText, skill))
  const keywords = keywordsFrom(jobDescription)
  const matchedKeywords = keywords.filter((keyword) => includesTerm(resumeText, keyword))
  const missingKeywords = keywords.filter((keyword) => !includesTerm(resumeText, keyword))
  const experienceText = resumeContent.sections?.experience || resumeText
  const experienceTerms = keywords.slice(0, 8)
  const matchedExperienceTerms = experienceTerms.filter((term) => includesTerm(experienceText, term))
  const educationText = resumeContent.sections?.education || ''
  const educationRequirements = ['bachelor', 'master', 'degree', 'diploma', 'phd'].filter((term) => includesTerm(jobDescription, term))
  const educationEvidence = educationRequirements.filter((term) => includesTerm(educationText, term))
  const projectText = resumeContent.sections?.projects || ''
  const achievementSection = resumeContent.sections?.achievements || ''
  const achievementEvidence = excerptFor(achievementSection || experienceText, ['increased', 'reduced', 'improved', 'achieved', 'delivered', 'saved', '%', 'million', 'thousand'])
  const sections = ['experience', 'education', 'skills', 'projects'].filter((section) => Boolean(resumeContent.sections?.[section]?.trim()))

  const categories = [
    {
      name: 'Technical and professional skills', max: 30,
      score: pointsFrom(recognizedRequirements.map((skill) => includesTerm(resumeText, skill)), 30),
      explanation: recognizedRequirements.length ? `${matchedSkills.length} of ${recognizedRequirements.length} recognized skills mentioned in the job description also appear in the resume.` : 'No skills from ResumeIQ’s recognized skill list were detected in the job description.',
      evidence: excerptFor(resumeText, matchedSkills), missingRequirements: missingSkills,
    },
    {
      name: 'Experience relevance', max: 25,
      score: pointsFrom(experienceTerms.map((term) => includesTerm(experienceText, term)), 25),
      explanation: `${matchedExperienceTerms.length} of ${experienceTerms.length} extracted job terms appear in the resume’s experience text${resumeContent.sections?.experience ? '.' : ' (no experience heading was detected, so the full text was checked).'}`,
      evidence: excerptFor(experienceText, matchedExperienceTerms), missingRequirements: experienceTerms.filter((term) => !matchedExperienceTerms.includes(term)),
    },
    {
      name: 'Keyword coverage', max: 20,
      score: pointsFrom(keywords.map((term) => includesTerm(resumeText, term)), 20),
      explanation: `${matchedKeywords.length} of ${keywords.length} job-description terms selected by frequency appear in the resume. This is a literal term check, not semantic matching.`,
      evidence: excerptFor(resumeText, matchedKeywords), missingRequirements: missingKeywords,
    },
    {
      name: 'Education and qualifications', max: 10,
      score: educationRequirements.length ? pointsFrom(educationRequirements.map((term) => includesTerm(educationText, term)), 10) : (educationText ? 10 : 0),
      explanation: educationRequirements.length ? `${educationEvidence.length} of ${educationRequirements.length} detected education requirements appear in the education section.` : (educationText ? 'An education section with extracted text is present; the job description did not state a common degree requirement.' : 'No education section with extractable content was detected.'),
      evidence: excerptFor(educationText, educationRequirements), missingRequirements: educationRequirements.filter((term) => !educationEvidence.includes(term)),
    },
    {
      name: 'Projects and achievements', max: 10,
      score: (projectText ? 5 : 0) + (achievementEvidence.length ? 5 : 0),
      explanation: `Project text ${projectText ? 'was' : 'was not'} found; candidate-authored achievement or impact evidence ${achievementEvidence.length ? 'was' : 'was not'} detected.`,
      evidence: [...excerptFor(projectText, keywords), ...achievementEvidence], missingRequirements: [],
    },
    {
      name: 'Structure and readability', max: 5,
      score: Math.round(5 * sections.length / 4),
      explanation: `${sections.length} of 4 common sections (experience, education, skills, projects) were identified from document headings.`,
      evidence: sections, missingRequirements: ['experience', 'education', 'skills', 'projects'].filter((section) => !sections.includes(section)),
    },
  ]
  const score = categories.reduce((sum, category) => sum + category.score, 0)
  const feedback = {
    matchedSkills, missingSkills, matchedKeywords, missingKeywords, categories,
    strengths: categories.filter((category) => category.score > 0).map((category) => `${category.name}: ${category.explanation}`),
    weaknesses: categories.filter((category) => category.score < category.max).map((category) => `${category.name}: ${category.explanation}`),
    suggestions: [
      missingSkills.length ? `Check whether these listed requirements reflect skills you actually have, then add resume evidence where accurate: ${missingSkills.slice(0, 4).join(', ')}.` : 'Make sure each relevant skill is supported by a concrete example.',
      missingKeywords.length ? `If accurate, describe your real work using relevant terms found in the role: ${missingKeywords.slice(0, 4).join(', ')}.` : 'Use concise bullets that describe the work and its actual outcomes.',
      'Review that your experience, education, skills, and projects are clearly headed and easy to locate.',
    ],
    disclaimer: 'ResumeIQ estimated compatibility score based on deterministic text and section checks. It is not a proprietary employer ATS score or hiring prediction.',
  }
  return {
    score,
    scoreBreakdown: categories,
    feedback,
    skills: recognizedRequirements.map((name) => ({ name, matched: matchedSkills.includes(name), required: false, evidence: excerptFor(resumeText, [name]).join('\n') || null })),
  }
}
