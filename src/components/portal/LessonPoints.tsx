import { JaText } from "@/components/exams/JaText";
import { lessonPoints } from "@/data/course-plan";

const WORD_JOINER = "\u2060";

/** The grammar of a lesson in short; a line breaks between points, and inside one only when it is wider than the column. */
export function LessonPoints({ lesson }: { lesson: number }) {
  return (
    <span className="flex flex-wrap gap-x-2.5 leading-normal">
      {lessonPoints(lesson).map((point) => (
        <JaText
          key={point}
          // The joiner keeps "～" with what follows it.
          text={point.replaceAll("～", `～${WORD_JOINER}`)}
          className="min-w-0 break-keep wrap-anywhere"
        />
      ))}
    </span>
  );
}
