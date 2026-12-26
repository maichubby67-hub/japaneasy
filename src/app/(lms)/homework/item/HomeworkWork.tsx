"use client";

import { useState } from "react";
import { ExerciseAside } from "@/components/exams/ExerciseAside";
import { WorkbookGroupView } from "@/components/exams/WorkbookGroupView";
import { LMS } from "@/constants/labels.vi";
import { homeworkStatus } from "@/domain/homework";
import type { GradeResult } from "@/domain/grading";
import type { HomeworkExercise, WorkbookAnswers } from "@/domain/homework-exercises";
import type { PublicQuestion } from "@/domain/types";
import { gradeGroup, percentScore, type WorkbookAnswer } from "@/domain/workbook";
import { formatDateTime } from "@/lib/format";
import { SingleQuestions } from "./SingleQuestions";
import { useDraftAutosave, type SaveHomeworkDraft } from "./useDraftAutosave";

type Submitted<T> = Promise<({ ok: true } & T) | { ok: false }>;

/** Grades on the server for a student; in the browser, saving nothing, for the teacher's preview. */
export interface HomeworkActions {
  submitExercise: (exerciseId: string, answers: WorkbookAnswers) => Submitted<{ exercise: HomeworkExercise }>;
  submitSingles: (answers: WorkbookAnswers) => Submitted<{ result: GradeResult }>;
  /** Autosaves unsubmitted answers; left out in the preview. */
  saveDraft?: SaveHomeworkDraft;
}

interface Props {
  assignment: { id: string; title: string; lesson: number; due_at: string };
  questions: PublicQuestion[];
  exercises: HomeworkExercise[];
  /** Result of the single questions, when already submitted. */
  singlesResult: GradeResult | null;
  /** Submitted answers of the single questions, or the saved draft. */
  initialAnswers: WorkbookAnswers;
  actions: HomeworkActions;
  backHref: string;
  /** Teacher preview: allow trying again after seeing the result. */
  allowRetry?: boolean;
}

/** Anchor and "which one is being sent" key of the single questions. */
const SINGLES = "cau-hoi-le";

/** One homework: workbook exercises submitted one by one, then the single questions together. */
export function HomeworkWork({
  assignment,
  questions,
  exercises: loaded,
  singlesResult,
  initialAnswers,
  actions,
  backHref,
  allowRetry = false,
}: Props) {
  const [answers, setAnswers] = useState(initialAnswers);
  /** Exercises submitted since the page opened, with their answer keys. */
  const [submittedNow, setSubmittedNow] = useState<ReadonlyMap<string, HomeworkExercise>>(new Map());
  const [result, setResult] = useState(singlesResult);
  const [openedAt] = useState(() => new Date());
  const [sending, setSending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const draft = useDraftAutosave(assignment.id, actions.saveDraft);

  const exercises = loaded.map((e) => submittedNow.get(e.group.id) ?? e);
  const numberOf = new Map(exercises.flatMap((e) => e.group.items).map((item, i) => [item.id, i + 1]));
  const grades = exercises.map((e) => (e.submitted ? gradeGroup(e.group, e.submitted) : null));

  function answer(questionId: string, value: WorkbookAnswer) {
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    draft.queue(next);
  }

  /** One submission at a time; `run` returns false when it did not go through. */
  async function send(id: string, run: () => Promise<boolean>) {
    setSending(id);
    setFailed(null);
    await draft.flush();
    const ok = await run().catch(() => false);
    setSending(null);
    if (!ok) setFailed(id);
  }

  const submitExercise = ({ group }: HomeworkExercise) =>
    send(group.id, async () => {
      const own = Object.fromEntries(group.items.map((item) => [item.id, answers[item.id] ?? null]));
      const response = await actions.submitExercise(group.id, own);
      if (response.ok) setSubmittedNow((prev) => new Map(prev).set(group.id, response.exercise));
      return response.ok;
    });

  const submitSingles = () =>
    send(SINGLES, async () => {
      const own = Object.fromEntries(questions.map((q) => [q.id, answers[q.id] ?? null]));
      const response = await actions.submitSingles(own);
      if (response.ok) {
        setResult(response.result);
        document.getElementById(SINGLES)?.scrollIntoView();
      }
      return response.ok;
    });

  /** Teacher preview: open again with empty boxes. */
  function clear(ids: string[]) {
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.includes(id))));
  }
  function retakeExercise({ group }: HomeworkExercise) {
    clear(group.items.map((i) => i.id));
    setSubmittedNow((prev) => new Map([...prev].filter(([id]) => id !== group.id)));
  }
  function retakeSingles() {
    clear(questions.map((q) => q.id));
    setResult(null);
  }

  const singles = questions.length > 0 && (
    <SingleQuestions
      id={SINGLES}
      questions={questions}
      answers={answers}
      result={result}
      submitting={sending === SINGLES}
      problem={failed === SINGLES ? LMS.errorGeneric : null}
      onAnswer={answer}
      onSubmit={() => void submitSingles()}
      onRetake={allowRetry ? retakeSingles : undefined}
    />
  );

  const graded = [...grades, result].filter((g) => g !== null);
  const score = graded.reduce((sum, g) => sum + g.score, 0);
  const maxScore = graded.reduce((sum, g) => sum + g.maxScore, 0);

  const allSubmitted = graded.length === grades.length + (questions.length > 0 ? 1 : 0);
  const isSaved = draft.state === "saved" || (draft.state === "idle" && graded.length > 0 && !!actions.saveDraft);
  const status = draft.state === "failed" ? LMS.draftFailed : isSaved ? LMS.draftSaved : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      <ExerciseAside
        belowTopBar
        backHref={backHref}
        backLabel={LMS.backToList}
        eyebrow={LMS.lessonLabel(assignment.lesson)}
        due={{
          label: LMS.due(formatDateTime(assignment.due_at)),
          late: homeworkStatus(assignment.due_at, allSubmitted, openedAt) === "overdue",
        }}
        title={assignment.title}
        submitted={graded.length}
        score={graded.length > 0 ? LMS.totalScore(percentScore(score, maxScore)) : null}
        exercises={[
          ...exercises.map(({ group }, i) => {
            const grade = grades[i];
            return { id: group.id, title: group.title, percent: grade && percentScore(grade.score, grade.maxScore) };
          }),
          ...(questions.length > 0
            ? [{ id: SINGLES, title: LMS.singleQuestions, percent: result && percentScore(result.score, result.maxScore) }]
            : []),
        ]}
        status={status}
      />
      <div className="min-w-0 space-y-5">
        {exercises.map((exercise) => (
          <WorkbookGroupView
            key={exercise.group.id}
            group={exercise.group}
            numberOf={numberOf}
            answers={exercise.submitted ?? answers}
            locked={exercise.submitted !== null}
            submitting={sending === exercise.group.id}
            problem={failed === exercise.group.id ? LMS.errorGeneric : null}
            onAnswer={answer}
            onSubmit={() => void submitExercise(exercise)}
            onRetake={allowRetry ? () => retakeExercise(exercise) : undefined}
          />
        ))}
        {singles}
      </div>
    </div>
  );
}
