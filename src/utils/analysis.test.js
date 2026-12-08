import test from 'node:test'
import assert from 'node:assert/strict'
import { createAnalysis } from './analysis.js'

test('createAnalysis returns the weighted category total and never invents candidate copy', () => {
    const report = createAnalysis({
      fileName: 'resume.pdf',
      resumeText: 'Skills: JavaScript React. Experience building accessible web projects.',
      jobDescription: 'React JavaScript engineer with testing and accessibility experience.',
    })
    assert.equal(report.score, report.categories.reduce((sum, category) => sum + category.score, 0))
    assert.equal(report.categories.reduce((sum, category) => sum + category.max, 0), 100)
    assert.ok(report.matchedSkills.includes('React'))
    assert.ok(report.missingSkills.includes('Testing'))
    assert.equal(report.summary, undefined)
    assert.equal(report.improvedBullets, undefined)
})

test('createAnalysis does not claim keyword coverage when there are no extracted role keywords', () => {
    const report = createAnalysis({ fileName: 'resume.pdf', resumeText: 'My experience is broad.', jobDescription: 'and with your work role' })
    assert.equal(report.categories.find(({ name }) => name === 'Keyword coverage').score, 0)
})
