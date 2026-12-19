import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getDecisionsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('Переменная GEMINI_API_KEY не настроена на сервере.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getHttpStatus(error: unknown): number {
  if (error && typeof error === 'object') {
    const maybe = error as { statusCode?: number; status?: number };
    if (typeof maybe.statusCode === 'number' && maybe.statusCode >= 400 && maybe.statusCode < 600) {
      return maybe.statusCode;
    }
    if (typeof maybe.status === 'number' && maybe.status >= 400 && maybe.status < 600) {
      return maybe.status;
    }
  }
  return 500;
}

app.post('/api/analyze-answer', async (req, res) => {
  try {
    const {
      lemma,
      translation,
      declension,
      subtype,
      gender,
      stem,
      caseName,
      number,
      expectedForm,
      expectedEnding,
      userAnswer,
      inputMode,
      isExactMatch,
    } = req.body ?? {};

    if (
      typeof lemma !== 'string' ||
      typeof expectedForm !== 'string' ||
      typeof userAnswer !== 'string' ||
      userAnswer.trim().length === 0
    ) {
      res.status(400).json({
        error: 'Некорректные параметры запроса для разбора ответа.',
      });
      return;
    }

    const decisionsAi = getDecisionsClient();

    const payload = {
      noun: {
        lemma,
        translation: typeof translation === 'string' ? translation : '',
        declension,
        subtype: subtype ?? null,
        gender,
        stem,
      },
      target: {
        caseName,
        number,
        expectedForm,
        expectedEnding: expectedEnding ?? '',
        inputMode: inputMode === 'ending' ? 'ending' : 'full',
      },
      student: {
        userAnswer: userAnswer.trim().slice(0, 100),
        exactMatchWithoutMacrons: Boolean(isExactMatch),
      },
    };

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: [
        {
          type: 'text',
          text:
            'Analyze this Russian university student answer in a Latin noun declension trainer. Ignore missing macrons.\n' +
            JSON.stringify(payload),
        },
      ],
      questions: {
        error_category: {
          type: 'choice',
          instructions:
            'What is the single primary reason `student.userAnswer` differs from `target.expectedForm` (or `target.expectedEnding` when `inputMode` is `ending`)? If exactMatchWithoutMacrons is true, pick `correct_answer`.',
          criteria: {
            correct_answer: 'The student answered correctly (ignoring macrons, case, and spaces).',
            wrong_stem: 'The student changed the stem incorrectly (e.g., used Nominative stem instead of oblique Genitive stem like corpus- instead of corpor-, or miles- instead of milit-).',
            third_decl_subtype_error: 'The student confused consonant, vowel, or mixed subtype endings in III declension (e.g., -e vs -i in Abl. sg., -um vs -ium in Gen. pl., or -a vs -ia in neuter pl.).',
            neuter_rule_error: 'The student violated the neuter rule (Accusative must equal Nominative, or plural Nom/Acc/Voc must end in -a/-ia/-ua).',
            declension_confusion: 'The student applied an ending belonging to a different declension (I–V).',
            case_confusion: 'The student used the correct declension/stem, but picked the wrong case or number ending from the same declension (e.g., Vocative -us instead of -e, or Gen. sg. instead of Dat. sg.).',
            typo_or_spelling: 'Minor spelling slip, swapped/missing single letter, or stray character while clearly knowing the right form.',
            other: 'Blank, unrelated text, or mixed error outside the listed categories.',
          },
        },
        is_near_miss: {
          type: 'noul',
          instructions:
            'Is `student.userAnswer` a minor near-miss (1 letter off or very close to the expected form) rather than a fundamental declension/stem error?',
          criteria: {
            true_description: 'Very close spelling or single-character mistake showing strong partial recall.',
            false_description: 'Clear conceptual mismatch in stem, declension, case, gender rule, or unrelated input.',
          },
        },
        mastery_rubric: {
          type: 'score',
          instructions:
            'Rate the student mastery of this specific Latin noun form based on `student.userAnswer` compared with `target.expectedForm`.',
          criteria: [
            'No recall: unrelated form, wrong stem and wrong ending, or random guess.',
            'Fragmentary: either partial stem recall or plausible Latin ending, but wrong grammar choice.',
            'Developing: right stem and close declension pattern, with only a subtype, case, or minor spelling slip.',
            'Mastered: exact correct form (macrons ignored).',
          ],
        },
      },
    });

    if (!result.answers) {
      res.status(502).json({
        error: 'Модель не вернула оценки ответа.',
        promptFeedback: result.prompt_feedback ?? null,
      });
      return;
    }

    const errorCategory = result.answers.error_category;
    const isNearMiss = result.answers.is_near_miss;
    const masteryRubric = result.answers.mastery_rubric;

    res.json({
      model: 'gemini-decision-2',
      errorCategory:
        errorCategory?.type === 'choice'
          ? {
              choice: errorCategory.choice,
              confidence: errorCategory.confidence,
              probabilities: errorCategory.probabilities,
            }
          : null,
      isNearMiss:
        isNearMiss?.type === 'noul'
          ? {
              probability: isNearMiss.noul,
              confidence: isNearMiss.confidence,
            }
          : null,
      masteryRubric:
        masteryRubric?.type === 'score'
          ? {
              score: masteryRubric.score,
              maxScore: 3,
              confidence: masteryRubric.confidence,
              probabilities: masteryRubric.probabilities,
              legend: masteryRubric.legend,
            }
          : null,
    });
  } catch (error) {
    const status = getHttpStatus(error);
    res.status(status).json({
      error: error instanceof Error ? error.message : 'Ошибка обращения к сервису анализа ответов.',
    });
  }
});

app.post('/api/session-readiness', async (req, res) => {
  try {
    const { stats, recentMistakes } = req.body ?? {};
    if (!stats || typeof stats.total !== 'number' || stats.total <= 0) {
      res.status(400).json({
        error: 'Сначала выполните хотя бы одно задание, чтобы оценить готовность.',
      });
      return;
    }

    const decisionsAi = getDecisionsClient();

    const payload = {
      stats: {
        correct: Number(stats.correct) || 0,
        incorrect: Number(stats.incorrect) || 0,
        total: Number(stats.total) || 0,
        accuracyPercent: Number(stats.accuracyPercent) || 0,
        byDeclension: stats.byDeclension ?? {},
      },
      recentMistakes: Array.isArray(recentMistakes) ? recentMistakes.slice(0, 20) : [],
    };

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: [
        {
          type: 'text',
          text:
            'Evaluate this student session history in a Latin noun declension trainer (I–V declensions, III declension subtypes: consonant/vowel/mixed, irregular nouns).\n' +
            JSON.stringify(payload),
        },
      ],
      questions: {
        recommended_focus: {
          type: 'choice',
          instructions:
            'Based on the accuracy breakdown and recent mistakes, which category should the student drill next?',
          criteria: {
            decl_1: 'I declension nouns (-a, -ae).',
            decl_2: 'II declension nouns (-us/-er/-um, -i, including Voc. sg. -e).',
            decl_3_consonant: 'III declension consonant subtype (Abl. sg. -e, Gen. pl. -um, oblique stem changes).',
            decl_3_vowel: 'III declension vowel subtype (mare, turris, securis, vis: Abl. sg. -i, Gen. pl. -ium, pl. n. -ia).',
            decl_3_mixed: 'III declension mixed subtype (urbs, nubes, pars, civis: Abl. sg. -e, Gen. pl. -ium).',
            decl_4: 'IV declension nouns (-us/-u, -us).',
            decl_5: 'V declension nouns (res, dies, -ei).',
            exceptions: 'Irregular and gender-exception words (domus, vis, bos, Iuppiter, masculine I decl, feminine IV decl).',
            mixed_review: 'All declensions look strong; ready for comprehensive mixed review.',
          },
        },
        ready_for_exam: {
          type: 'noul',
          instructions:
            'Is this student currently ready to pass a mixed Latin declension quiz covering all 5 declensions (>= 80% accuracy across broad coverage with no severe blind spots)?',
          criteria: {
            true_description: 'Strong overall accuracy and enough answered items without clustered mistakes.',
            false_description: 'Too few items practiced, low overall accuracy, or recurring errors in a specific declension/subtype.',
          },
        },
        readiness_level: {
          type: 'score',
          instructions:
            'Score the student current readiness for Latin noun declension mastery on a 0–4 linear scale.',
          criteria: [
            'Beginner: just starting or frequent fundamental mistakes (< 40% accuracy).',
            'Elementary: recognizes basic I–II forms but struggles with III–V or stems.',
            'Intermediate: solid on most regular forms (60–75%), minor errors in III subtypes or exceptions.',
            'Proficient: strong accuracy (76–90%) with isolated slips.',
            'Exam-ready: consistently accurate (> 90%) across varied declensions and exceptions.',
          ],
        },
      },
    });

    if (!result.answers) {
      res.status(502).json({
        error: 'Модель не вернула оценку готовности.',
        promptFeedback: result.prompt_feedback ?? null,
      });
      return;
    }

    const focus = result.answers.recommended_focus;
    const ready = result.answers.ready_for_exam;
    const level = result.answers.readiness_level;

    res.json({
      model: 'gemini-decision-2',
      recommendedFocus:
        focus?.type === 'choice'
          ? {
              choice: focus.choice,
              confidence: focus.confidence,
              probabilities: focus.probabilities,
            }
          : null,
      readyForExam:
        ready?.type === 'noul'
          ? {
              probability: ready.noul,
              confidence: ready.confidence,
            }
          : null,
      readinessLevel:
        level?.type === 'score'
          ? {
              score: level.score,
              maxScore: 4,
              confidence: level.confidence,
              probabilities: level.probabilities,
              legend: level.legend,
            }
          : null,
    });
  } catch (error) {
    const status = getHttpStatus(error);
    res.status(status).json({
      error: error instanceof Error ? error.message : 'Ошибка оценки готовности.',
    });
  }
});

async function start() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
