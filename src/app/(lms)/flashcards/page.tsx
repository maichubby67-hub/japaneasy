"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { ExamGate } from "@/components/exams/ExamGate";
import { FlashcardLesson } from "@/components/flashcards/FlashcardLesson";
import { FlashcardLessons } from "@/components/flashcards/FlashcardLessons";
import { Loading } from "@/components/lms/Loading";
import { useOptionalLessonParam } from "@/lib/use-id-param";
import { workbookQuery } from "@/lib/workbooks";

function Lesson({ lesson, studentId }: { lesson: number; studentId: string }) {
  const { data: workbook } = useQuery(workbookQuery(`bai-${lesson}`));
  if (workbook === undefined) return <Loading />;
  if (!workbook?.flashcards) notFound();
  return (
    <FlashcardLesson
      key={`${lesson}:${studentId}`}
      workbook={workbook}
      flashcards={workbook.flashcards}
      studentId={studentId}
    />
  );
}

/** Flashcards for the teacher and students alike: every lesson, or the one named in the URL. */
export default function FlashcardsPage() {
  const lesson = useOptionalLessonParam();
  return (
    <ExamGate>
      {({ username }) =>
        lesson === null ? (
          <FlashcardLessons studentId={username} />
        ) : (
          <Lesson
            lesson={lesson}
            studentId={username}
          />
        )
      }
    </ExamGate>
  );
}
