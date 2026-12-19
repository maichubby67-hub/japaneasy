import { notFound } from "next/navigation";
import { ExamRunner } from "@/components/exams/ExamRunner";
import { EXAMS, findExam } from "@/data/exams";

export function generateStaticParams() {
  return EXAMS.map((exam) => ({ examId: exam.id }));
}

export const dynamicParams = false;

export default async function ExamPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const exam = findExam(examId);
  if (!exam) notFound();
  return <ExamRunner exam={exam} />;
}
