"use client";

import { ExternalLink, FileText, Link2, Pencil, Presentation, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayMonth, dayOf } from "@/domain/calendar";
import { deleteClassSession, type CalendarSession } from "@/lib/teacher-calendar";

const MATERIAL_ICON = { slide: Presentation, document: FileText, link: Link2 } as const;

interface Props {
  session: CalendarSession;
  onEdit: () => void;
  onRemoved: () => void;
  onOpenHomework: (id: string) => void;
  onShowAll: () => void;
}

/** Lesson, content, links and related homework of one teaching session. */
export function SessionPanel({ session, onEdit, onRemoved, onOpenHomework, onShowAll }: Props) {
  const [removeStep, setRemoveStep] = useState<"idle" | "confirm" | "blocked">("idle");

  async function remove() {
    if (removeStep !== "confirm") return setRemoveStep("confirm");
    const result = await deleteClassSession(session.id);
    if (result === "removed") return onRemoved();
    setRemoveStep("blocked");
  }

  return (
    <section
      aria-label={PORTAL.sessionDay(dayMonth(session.teachDate))}
      className="panel space-y-4 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <span className="chip bg-[color:var(--event-teaching)]">
            {PORTAL.sessionDay(dayMonth(session.teachDate))}
          </span>
          <h2 className="font-head text-fluid-h2">
            {PORTAL.sessionTitle(session.className, session.lesson, session.sessionNo)}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={onShowAll}
          >
            {PORTAL.allStudents}
          </button>
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={onEdit}
          >
            <Pencil
              aria-hidden
              size={16}
            />
            {PORTAL.edit}
          </button>
          <button
            type="button"
            className={`pill text-sm ${removeStep === "confirm" ? "bg-bad" : "bg-surface"}`}
            onClick={remove}
            onBlur={() => setRemoveStep((step) => (step === "confirm" ? "idle" : step))}
          >
            <Trash2
              aria-hidden
              size={16}
            />
            {removeStep === "confirm" ? PORTAL.removeConfirm : PORTAL.remove}
          </button>
        </div>
      </div>
      {removeStep === "blocked" && <p role="alert">{PORTAL.removeBlocked}</p>}

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-1">
          <h3 className="font-bold">{PORTAL.content}</h3>
          <p className="whitespace-pre-line">{session.content || PORTAL.noContent}</p>
          <p className="text-sm text-muted">{PORTAL.level(session.level)}</p>
        </div>
        <div className="space-y-1">
          <h3 className="font-bold">{PORTAL.materials}</h3>
          {session.materials.length === 0 && <p>{PORTAL.noMaterials}</p>}
          <ul className="space-y-1">
            {session.materials.map((m) => {
              const Icon = MATERIAL_ICON[m.kind];
              return (
                <li key={m.id}>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-8 items-center gap-2 underline underline-offset-4"
                  >
                    <Icon
                      aria-hidden
                      size={18}
                      className="shrink-0"
                    />
                    {m.title}
                    <ExternalLink
                      aria-hidden
                      size={14}
                      className="shrink-0"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="space-y-2">
          <h3 className="font-bold">{PORTAL.relatedHomework}</h3>
          {session.homework.length === 0 && <p>{PORTAL.noRelatedHomework}</p>}
          <ul className="space-y-2">
            {session.homework.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className="choice w-full text-sm"
                  onClick={() => onOpenHomework(h.id)}
                >
                  {PORTAL.relatedItem(h.title, dayMonth(dayOf(h.dueAt)))}
                </button>
              </li>
            ))}
          </ul>
          <Link
            href={ROUTES.teacherNewAssignmentFor(session.id)}
            className="pill bg-primary text-sm"
          >
            {PORTAL.assignForSession}
          </Link>
        </div>
      </div>
    </section>
  );
}
