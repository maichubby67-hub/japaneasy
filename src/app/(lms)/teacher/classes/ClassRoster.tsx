"use client";

import { Copy, Lock, LockOpen, Pencil, RefreshCw } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { FULL_NAME_MAX_LENGTH, MAX_NAMES_PER_ADD } from "@/constants/app";
import { LMS, ROSTER } from "@/constants/labels.vi";
import { parseNameList } from "@/domain/class-access";
import { addStudents, classLink, removeDevices, renewClassLink, setNameLocked } from "@/lib/class-access";
import { formatDateTime } from "@/lib/format";
import { useTwoTaps } from "@/lib/use-two-taps";
import { removeFromClass, renameStudent } from "./actions";

export interface RosterStudent {
  id: string;
  name: string;
  locked: boolean;
  /** Devices signed in under this name, latest first. */
  devices: string[];
  lastSeen: string | null;
}

interface Props {
  cls: { id: string; name: string; level: string; join_code: string; students: RosterStudent[] };
  onChanged: () => void;
}

function ClassLinkBox({ code, onRenew }: { code: string; onRenew: () => void }) {
  const [copied, setCopied] = useState(false);
  const renew = useTwoTaps(onRenew);
  const url = classLink(code);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-stripe px-4 py-3">
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-bold">{ROSTER.link}</p>
        <p className="select-all break-all">{url}</p>
      </div>
      <button
        type="button"
        className="pill bg-primary text-sm"
        onClick={() =>
          navigator.clipboard.writeText(url).then(
            () => setCopied(true),
            // The link itself can still be selected and copied by hand.
            () => setCopied(false),
          )
        }
      >
        <Copy
          aria-hidden
          size={16}
        />
        {copied ? ROSTER.copied : ROSTER.copyLink}
      </button>
      <button
        type="button"
        className="pill bg-surface text-sm"
        onClick={renew.onClick}
        onBlur={renew.onBlur}
      >
        <RefreshCw
          aria-hidden
          size={16}
        />
        {renew.asking ? ROSTER.renewConfirm : ROSTER.renewLink}
      </button>
    </div>
  );
}

function AddStudents({ classId, onAdded }: { classId: string; onAdded: () => void }) {
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const names = parseNameList(text);

  async function add() {
    if (names.length > MAX_NAMES_PER_ADD) return setMessage(ROSTER.tooMany(MAX_NAMES_PER_ADD));
    setAdding(true);
    const result = await addStudents(classId, names);
    setAdding(false);
    // Some names may be in even when a later one failed.
    onAdded();
    if (!result.ok) return setMessage(LMS.errorGeneric);
    setText("");
    setMessage(ROSTER.added(result.data.added));
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 basis-72 space-y-1">
        <span className="text-sm text-muted">{ROSTER.addLabel}</span>
        <textarea
          value={text}
          rows={2}
          className={inputClass}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="pill bg-primary"
        disabled={names.length === 0 || adding}
        onClick={() => void add()}
      >
        {adding ? ROSTER.adding : ROSTER.add}
      </button>
      {message && (
        <p
          role="status"
          className="w-full"
        >
          {message}
        </p>
      )}
    </div>
  );
}

interface RowProps {
  classId: string;
  student: RosterStudent;
  /** Runs a change, then reloads the page data or says that it failed. */
  change: (action: () => Promise<boolean>) => Promise<void>;
}

function NameCell({ student, change }: Omit<RowProps, "classId">) {
  const [name, setName] = useState<string | null>(null);
  if (name === null) {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <strong>{student.name}</strong>
        <button
          type="button"
          aria-label={`${ROSTER.rename}: ${student.name}`}
          title={ROSTER.rename}
          className="grid size-9 place-items-center text-muted hover:text-ink"
          onClick={() => setName(student.name)}
        >
          <Pencil
            aria-hidden
            size={16}
          />
        </button>
        {student.locked && <span className="chip bg-[color:var(--event-due)]">{ROSTER.locked}</span>}
      </span>
    );
  }
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void change(() => renameStudent(student.id, name)).then(() => setName(null));
      }}
    >
      <input
        autoFocus
        required
        maxLength={FULL_NAME_MAX_LENGTH}
        aria-label={ROSTER.nameOf(student.name)}
        value={name}
        className={`${inputClass} min-w-36`}
        onChange={(e) => setName(e.target.value)}
      />
      <button
        type="submit"
        className="pill bg-primary text-sm"
      >
        {LMS.save}
      </button>
    </form>
  );
}

function StudentRow({ classId, student, change }: RowProps) {
  const signOutDevices = async () => (await removeDevices(classId, student.id)).ok;
  const leave = useTwoTaps(() => void change(async () => (await signOutDevices()) && removeFromClass(student.id)));
  const LockIcon = student.locked ? LockOpen : Lock;
  return (
    <tr className="border-t border-[color:var(--line)]">
      <td className="py-2 pr-3">
        <NameCell
          student={student}
          change={change}
        />
      </td>
      <td className="py-2 pr-3">{student.devices.length > 0 ? student.devices.join(" · ") : ROSTER.noDevice}</td>
      <td className="py-2 pr-3 whitespace-nowrap">
        {student.lastSeen ? formatDateTime(student.lastSeen) : ROSTER.never}
      </td>
      <td className="py-2">
        <div className="flex flex-wrap justify-end gap-2">
          {student.devices.length > 0 && (
            <button
              type="button"
              className="pill bg-surface text-sm"
              onClick={() => void change(signOutDevices)}
            >
              {ROSTER.removeDevices}
            </button>
          )}
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={() => void change(() => setNameLocked(classId, student.id, !student.locked))}
          >
            <LockIcon
              aria-hidden
              size={16}
            />
            {student.locked ? ROSTER.unlock : ROSTER.lock}
          </button>
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={leave.onClick}
            onBlur={leave.onBlur}
          >
            {leave.asking ? ROSTER.leaveConfirm : ROSTER.leaveClass}
          </button>
        </div>
      </td>
    </tr>
  );
}

/** One class: its link, its names, and which devices use them. */
export function ClassRoster({ cls, onChanged }: Props) {
  const [failed, setFailed] = useState(false);
  const { columns } = ROSTER;
  const inside = cls.students.filter((s) => s.devices.length > 0).length;

  async function change(action: () => Promise<boolean>) {
    setFailed(!(await action().catch(() => false)));
    onChanged();
  }

  return (
    <section
      aria-label={cls.name}
      className="panel space-y-4 p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-head text-fluid-h2">{`${cls.name} · ${cls.level}`}</h2>
        <span>{ROSTER.entered(inside, cls.students.length)}</span>
      </div>
      <ClassLinkBox
        code={cls.join_code}
        onRenew={() => void change(() => renewClassLink(cls.id))}
      />
      <AddStudents
        classId={cls.id}
        onAdded={onChanged}
      />
      {failed && <p role="alert">{LMS.errorGeneric}</p>}
      {cls.students.length === 0 ? (
        <p>{ROSTER.empty}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="py-2 pr-3">{columns.student}</th>
                <th className="py-2 pr-3">{columns.devices}</th>
                <th className="py-2 pr-3">{columns.lastSeen}</th>
                <th className="py-2">
                  <span className="sr-only">{columns.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {cls.students.map((student) => (
                <StudentRow
                  key={student.id}
                  classId={cls.id}
                  student={student}
                  change={change}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
