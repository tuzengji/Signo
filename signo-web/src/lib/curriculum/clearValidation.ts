export type SubmittedAnswer = {
  questionId: string
  choice: number
  msSpent: number
}

export type ValidatedAnswer = SubmittedAnswer & { isCorrect: true }

export type ClearAnswersValidation =
  | { ok: true; graded: ValidatedAnswer[] }
  | {
      ok: false
      code: 'INCOMPLETE' | 'DUPLICATE_QUESTION' | 'BAD_QUESTIONS' | 'NOT_ALL_CORRECT'
    }

/** Validate the wrong-to-requeue flow's final payload: exactly every expected question, all correct. */
export function validateCompleteCorrectAnswers(
  correctMap: Map<string, number>,
  answers: SubmittedAnswer[],
): ClearAnswersValidation {
  if (answers.length !== correctMap.size) {
    return { ok: false, code: 'INCOMPLETE' }
  }

  const seen = new Set<string>()
  for (const a of answers) {
    if (seen.has(a.questionId)) {
      return { ok: false, code: 'DUPLICATE_QUESTION' }
    }
    seen.add(a.questionId)
  }

  for (const a of answers) {
    if (!correctMap.has(a.questionId)) {
      return { ok: false, code: 'BAD_QUESTIONS' }
    }
    if (correctMap.get(a.questionId) !== a.choice) {
      return { ok: false, code: 'NOT_ALL_CORRECT' }
    }
  }

  return {
    ok: true,
    graded: answers.map((a) => ({ ...a, isCorrect: true })),
  }
}
