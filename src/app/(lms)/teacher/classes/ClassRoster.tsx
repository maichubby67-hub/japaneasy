"use client";

import { Eye, EyeOff, Lock, LockOpen, MonitorX, Pencil, RefreshCw, UserMinus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { FULL_NAME_MAX_LENGTH, MAX_NAMES_PER_ADD } from "@/constants/app";
import { LMS, ROSTER } from "@/constants/labels.vi";
import { parseNameList } from "@/domain/class-access";
import { addStudents, removeDevices, renewPin, setNameLocked } from "@/lib/class-access";
import { formatDateTime } from "@/lib/format";
import { useTwoTaps } from "@/lib/use-two-taps";
import { removeFromClass, renameStudent } from "./actions";

export interface RosterStudent {
  id: string;
  name: string;
  /** Private code the student enters with; null when they have none yet. */
  pin: string | null;
  locked: boolean;
  /** Devices signed in under this name, latest first. */
  devices: string[];
  lastSeen: string | null;
}

interface Props {
  cls: { id: string; level: string; students: RosterStudent[] };
  onChanged: () => void;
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
    <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-stripe px-4 py-3">
      <label className="min-w-0 flex-1 basis-60 space-y-1">
        <span className="font-bold">{ROSTER.add}</span>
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
        {adding ? ROSTER.adding : ROSTER.addButton}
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

/** Small round button of a row; its label is read out and shown on hover. */
function IconButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center rounded-full text-muted hover:bg-stripe hover:text-ink"
      onClick={onClick}
    >
      <Icon
        aria-hidden
        size={18}
      />
    </button>
  );
}

/** Icon that turns into a written question first, because the change is awkward to take back. */
function AskingButton({ icon, label, question, run }: { icon: LucideIcon; label: string; question: string; run: () => void }) {
  const { asking, onClick, onBlur } = useTwoTaps(run);
  if (!asking) {
    return (
      <IconButton
        icon={icon}
        label={label}
        onClick={onClick}
      />
    );
  }
  return (
    <button
      type="button"
      autoFocus
      className="pill bg-surface text-sm"
      onClick={onClick}
      onBlur={onBlur}
    >
      {question}
    </button>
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
      <span className="flex flex-wrap items-center gap-x-1">
        <strong>{student.name}</strong>
        <IconButton
          icon={Pencil}
          label={ROSTER.rename}
          onClick={() => setName(student.name)}
        />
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

function StudentRow({ classId, student, showPin, change }: RowProps & { showPin: boolean }) {
  const signOutDevices = async () => (await removeDevices(classId, student.id)).ok;
  return (
    <tr className="border-t border-[color:var(--line)]">
      <td className="py-1.5 pr-3">
        <NameCell
          student={student}
          change={change}
        />
      </td>
      <td className="py-1.5 pr-3">
        <span className="flex items-center gap-1">
          <span className="w-12 font-bold tracking-widest tabular-nums">
            {showPin ? student.pin : ROSTER.hiddenPin}
          </span>
          <AskingButton
            icon={RefreshCw}
            label={ROSTER.renewPin}
            question={ROSTER.renewPinConfirm}
            run={() => void change(async () => (await renewPin(classId, student.id)).ok)}
          />
        </span>
      </td>
      <td className="py-1.5 pr-3 text-sm">
        {student.devices.length > 0 ? student.devices.join(" · ") : ROSTER.noDevice}
        {student.lastSeen && <span className="block text-muted">{formatDateTime(student.lastSeen)}</span>}
      </td>
      <td className="py-1.5">
        <div className="flex justify-end">
          {student.devices.length > 0 && (
            <IconButton
              icon={MonitorX}
              label={ROSTER.removeDevices}
              onClick={() => void change(signOutDevices)}
            />
          )}
          <IconButton
            icon={student.locked ? LockOpen : Lock}
            label={student.locked ? ROSTER.unlock : ROSTER.lock}
            onClick={() => void change(() => setNameLocked(classId, student.id, !student.locked))}
          />
          <AskingButton
            icon={UserMinus}
            label={ROSTER.leaveClass}
            question={ROSTER.leaveConfirm}
            run={() => void change(async () => (await signOutDevices()) && removeFromClass(student.id))}
          />
        </div>
      </td>
    </tr>
  );
}

/** One class: its students, their codes, and which devices use each name. */
export function ClassRoster({ cls, onChanged }: Props) {
  const [failed, setFailed] = useState(false);
  // Hidden at first: this page may be on the projector.
  const [showPins, setShowPins] = useState(false);
  const { columns } = ROSTER;
  const inside = cls.students.filter((s) => s.devices.length > 0).length;

  async function change(action: () => Promise<boolean>) {
    setFailed(!(await action().catch(() => false)));
    onChanged();
  }

  return (
    <section
      aria-label={cls.level}
      className="panel min-w-0 space-y-4 p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-head text-fluid-h1">{cls.level}</h2>
        <span>{ROSTER.entered(inside, cls.students.length)}</span>
      </div>
      <AddStudents
        classId={cls.id}
        onAdded={onChanged}
      />
      {failed && <p role="alert">{LMS.errorGeneric}</p>}
      {cls.students.length > 0 && (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="pr-3">{columns.student}</th>
                <th className="pr-3">
                  <span className="flex items-center gap-1">
                    {columns.pin}
                    <IconButton
                      icon={showPins ? EyeOff : Eye}
                      label={showPins ? ROSTER.hidePins : ROSTER.showPins}
                      onClick={() => setShowPins(!showPins)}
                    />
                  </span>
                </th>
                <th className="pr-3">{columns.devices}</th>
                <th>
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
                  showPin={showPins}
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
