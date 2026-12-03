export function scoreRun({ seconds = 0, unsafeDecisions = 0, hazardsEncountered = 0, correctActions = 0, requiredActions = 1, safeArrival = false, tookSafeRoute = false, healthRemaining = 100, correctDecisions = 0, totalDecisions = 0, quizCorrect = 0, quizTotal = 3 }) {
  const actionRatio = requiredActions ? Math.min(correctActions / requiredActions, 1) : 1
  const decisionRatio = totalDecisions ? correctDecisions / totalDecisions : 1
  const quizRatio = quizTotal ? quizCorrect / quizTotal : 0
  const score = Math.max(0, Math.min(100, Math.round((safeArrival ? 30 : 0) + (tookSafeRoute ? 15 : 0) + actionRatio * 15 + Math.max(0, 10 - seconds / 30) + decisionRatio * 15 + Math.max(0, Math.min(healthRemaining, 100)) * .1 + quizRatio * 5 - unsafeDecisions * 8 - hazardsEncountered * 2)))
  const suggestions = []
  if (!safeArrival) suggestions.push('Reach the marked outdoor assembly point before ending your run.')
  if (!tookSafeRoute) suggestions.push('Use the recommended route and avoid routes marked as dangerous.')
  if (actionRatio < 1) suggestions.push('Complete the required protective actions before evacuating.')
  if (unsafeDecisions) suggestions.push('Pause to check route warnings before crossing into a hazard area.')
  if (healthRemaining < 60) suggestions.push('Crouch in smoke and move toward a clear route to reduce exposure.')
  if (totalDecisions && decisionRatio < 1) suggestions.push('Review the decision feedback and choose the safer response at each prompt.')
  if (quizTotal && quizCorrect < quizTotal) suggestions.push('Review the scenario guidance and try the knowledge check again.')
  if (!suggestions.length) suggestions.push('Strong response. Review your route and repeat the drill to build confidence.')
  return { score, suggestions }
}
