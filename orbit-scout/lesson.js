/*
 * Local choice grading adapted from THU-MAIC/OpenMAIC (TypeScript types omitted).
 * https://github.com/THU-MAIC/OpenMAIC/blob/main/lib/quiz/grading.ts
 * https://github.com/THU-MAIC/OpenMAIC/blob/main/packages/@openmaic/dsl/src/stage.ts
 *
 * MIT License
 *
 * Copyright (c) 2026 THU-MAIC
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
(() => {
  'use strict';

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    const sa = [...a].sort();
    const sb = [...b].sort();
    return sa.every((v, i) => v === sb[i]);
  }

  function toArray(v) {
    if (!v) return [];
    return Array.isArray(v) ? v : [v];
  }

  function isShortAnswer(q) {
    return q.type === 'short_answer';
  }

  function resolveAnswerKeyToValue(q, answer) {
    const opts = q.options ?? [];
    if (opts.length === 0) return answer;
    const valueMatches = opts.filter((o) => o.value === answer);
    if (valueMatches.length === 1) return valueMatches[0].value;
    const labelMatches = opts.filter((o) => o.label === answer);
    if (labelMatches.length === 1) return labelMatches[0].value;
    return answer;
  }

  function gradeChoiceQuestions(questions, answers) {
    return questions
      .filter((q) => !isShortAnswer(q))
      .map((q) => {
        const pts = q.points ?? 1;
        // Compatibility resolution applies to the persisted key only. The
        // submission is a value the UI produced from the options, so resolving
        // it too would let a label (or any alias the key accepts) be submitted
        // and accepted as a different option.
        const userAnswer = toArray(answers[q.id]);
        const correctAnswer = toArray(q.answer).map((a) => resolveAnswerKeyToValue(q, a));
        const correct = correctAnswer.length > 0 && arraysEqual(userAnswer, correctAnswer);
        return {
          questionId: q.id,
          correct,
          status: correct ? 'correct' : 'incorrect',
          earned: correct ? pts : 0,
        };
      });
  }

  // Zero-based indexes into each body's fact cards, in quiz order.
  const hints = {
    sun:     [0, 1, 3], // fusion, light travel, sunspots
    mercury: [1, 0, 2], // cold traps, nights, solar day
    venus:   [0, 1, 2], // greenhouse, rotation, pressure
    earth:   [0, 1, 2], // daylight, seasons, water
    moon:    [0, 1, 3], // tidal lock, phases, mass
    mars:    [0, 1, 2], // rust, deltas, ice
    jupiter: [0, 2, 3], // interior, storm, Europa
    saturn:  [0, 1, 2], // orbits, ring thickness, hexagon
    uranus:  [0, 1, 2], // seasons, methane, ice giants
    neptune: [0, 2, 3], // prediction, light travel, Triton
  };

  // Build @openmaic/dsl QuizContent using stable option IDs, then expose
  // the single-choice presentation model used by this game.
  function quizContent(body) {
    return {
      type: 'quiz',
      questions: body.quiz.map((item, i) => {
        const options = item.options.map((label, j) => ({
          label, value: String.fromCharCode(65 + j)
        }));
        return {
          id: body.id + '-q' + (i + 1),
          type: 'single',
          question: item.q,
          options,
          answer: [options[item.answer].value],
          analysis: item.why,
          hasAnswer: true,
          points: 1
        };
      })
    };
  }

  window.buildLesson = function buildLesson(body) {
    const content = quizContent(body);
    return {
      questions: content.questions.map((q, i) => ({
        id: q.id,
        stem: q.question,
        choices: q.options.map(option => ({id: option.value, text: option.label})),
        answer: q.answer[0],
        explanation: q.analysis,
        hintIndex: hints[body.id][i]
      }))
    };
  };

  window.grade = function grade(question, choiceId) {
    if (!question || typeof choiceId !== 'string' ||
        !question.choices.some(choice => choice.id === choiceId)) return false;
    const q = {
      id: question.id,
      type: 'single',
      question: question.stem,
      options: question.choices.map(choice => ({value: choice.id, label: choice.text})),
      answer: [question.answer],
      analysis: question.explanation,
      hasAnswer: true,
      points: 1
    };
    return gradeChoiceQuestions([q], { [q.id]: choiceId })[0].correct;
  };
})();
