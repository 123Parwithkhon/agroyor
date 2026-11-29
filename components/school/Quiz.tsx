'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { completeLessonAction, type ProgressResult } from '@/app/school/actions';

type Question = { id: number; question: string; options: string[]; correct: number; explain: string };

type Props = {
  lessonId: number;
  questions: Question[];
  alreadyDone: boolean;
  nextHref: string | null;
  labels: {
    title: string; check: string; answerAll: string; correct: string; wrong: string; passed: string; failed: string;
    retry: string; next: string; markRead: string; guest: string; login: string; done: string;
  };
};

/**
 * Тест в конце урока. Без <form>: в демо-версии (GitHub Pages) отправка форм перехватывается,
 * а проверить себя там тоже должно быть можно. Засчитывает урок сервер (completeLessonAction).
 */
export function Quiz({ lessonId, questions, alreadyDone, nextHref, labels }: Props) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const [missing, setMissing] = useState(false);
  const [result, setResult] = useState<ProgressResult | null>(null);
  const [pending, start] = useTransition();

  const allRight = questions.every((q, i) => answers[i] === q.correct);

  function check() {
    if (answers.some((a) => a === null)) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setChecked(true);
    if (questions.every((q, i) => answers[i] === q.correct)) {
      start(async () => setResult(await completeLessonAction(lessonId, answers as number[]).catch(() => 'error' as const)));
    }
  }

  function retry() {
    setAnswers(questions.map(() => null));
    setChecked(false);
    setResult(null);
  }

  const nextBtn = nextHref && (
    <Link href={nextHref} className="inline-flex min-h-12 items-center rounded-xl bg-leaf-700 px-5 font-bold text-white hover:bg-leaf-800">
      {labels.next} →
    </Link>
  );

  // Урок без теста — кнопка «Прочитал»
  if (questions.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        {result === 'saved' || alreadyDone ? (
          <p className="font-bold text-leaf-800">✓ {labels.done}</p>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setResult(await completeLessonAction(lessonId, []).catch(() => 'error' as const)))}
            className="min-h-12 rounded-xl bg-leaf-700 px-5 font-bold text-white disabled:opacity-60"
          >
            {labels.markRead}
          </button>
        )}
        {result === 'guest' && <GuestNote labels={labels} />}
        {nextBtn}
      </div>
    );
  }

  return (
    <section aria-labelledby="quiz-title" className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-sand-200 sm:p-7">
      <h2 id="quiz-title" className="text-xl font-extrabold text-forest-900">{labels.title}</h2>
      <ol className="mt-5 space-y-6">
        {questions.map((q, qi) => {
          const chosen = answers[qi];
          return (
            <li key={q.id}>
              <fieldset>
                <legend className="font-bold text-stone-900">
                  {qi + 1}. {q.question}
                </legend>
                <div className="mt-3 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const isChosen = chosen === oi;
                    const show = checked && isChosen;
                    const tone = !show
                      ? isChosen
                        ? 'border-leaf-700 bg-leaf-50'
                        : 'border-stone-300 bg-white hover:border-leaf-600'
                      : oi === q.correct
                        ? 'border-leaf-700 bg-leaf-50'
                        : 'border-anor-600 bg-anor-50';
                    return (
                      <label key={oi} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2 ${tone}`}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={isChosen}
                          disabled={checked}
                          onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                          className="size-5 accent-leaf-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
                {checked && (
                  <p role="status" className={`mt-2 text-sm ${chosen === q.correct ? 'text-leaf-800' : 'text-anor-700'}`}>
                    <b>{chosen === q.correct ? labels.correct : labels.wrong}</b> {q.explain}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {missing && <p role="alert" className="mt-4 text-anor-700">{labels.answerAll}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!checked ? (
          <button type="button" onClick={check} className="min-h-12 rounded-xl bg-leaf-700 px-6 text-lg font-bold text-white hover:bg-leaf-800">
            {labels.check}
          </button>
        ) : allRight ? (
          <>
            <p role="status" className="rounded-xl bg-leaf-50 px-4 py-3 font-bold text-leaf-800">🎉 {labels.passed}</p>
            {result === 'guest' && <GuestNote labels={labels} />}
            {nextBtn}
          </>
        ) : (
          <>
            <p role="alert" className="w-full rounded-xl bg-wheat-50 px-4 py-3 font-semibold text-wheat-700">{labels.failed}</p>
            <button type="button" onClick={retry} className="min-h-12 rounded-xl border-2 border-leaf-700 bg-white px-5 font-bold text-leaf-800">
              {labels.retry}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function GuestNote({ labels }: { labels: Props['labels'] }) {
  return (
    <p className="w-full text-sm text-stone-700">
      {labels.guest}{' '}
      <Link href="/login?next=/school" className="font-semibold text-leaf-700 underline">{labels.login}</Link>
    </p>
  );
}
