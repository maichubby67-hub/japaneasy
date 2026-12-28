import { describe, expect, it } from "vitest";
import {
  choiceTally,
  exerciseGrade,
  keyAnswer,
  mergeStudentState,
  mergeTeacherState,
  nextStep,
  singleQuestionContent,
  toExercises,
  toPublicContent,
  toStudentExercises,
  withAnswer,
  withRoom,
  type LiveAnswerRow,
  type LiveContent,
  type LiveQuestionState,
  type LiveRoom,
  type LiveTeacherState,
} from "./live-class";
import { itemPoints, itemScore } from "./workbook";

const content: LiveContent = {
  id: "g",
  title: "Bài 1",
  items: [{ id: "q1", kind: "choice", prompt: "p", choices: ["a", "b"], correctIndex: 1, note: "why" }],
};
const room = (version: number, id = "q1", state: LiveQuestionState = "open"): LiveRoom => ({
  id: "s",
  version,
  status: "active",
  mode: "guided",
  count: 3,
  question: { id, position: 1, state, content },
});
const answer = (studentId: string, value = 1, liveQuestionId = "q1"): LiveAnswerRow => ({
  liveQuestionId,
  studentId,
  answer: value,
  score: value,
  maxScore: 1,
});
const teacher = (over: Partial<LiveTeacherState> = {}): LiveTeacherState => ({
  room: room(1),
  questions: [
    { id: "q1", state: "open" },
    { id: "q2", state: "pending" },
    { id: "q3", state: "pending" },
  ],
  connected: [],
  answers: [],
  ...over,
});

describe("late and repeated messages", () => {
  it("ignores an older room and accepts a new class", () => {
    const known = { room: room(5), mine: null };
    expect(mergeStudentState(known, { room: room(4, "q0"), mine: null })?.room.version).toBe(5);
    const other = { ...room(0), id: "s2" };
    expect(mergeStudentState(known, { room: other, mine: null })?.room.id).toBe("s2");
    expect(mergeStudentState(known, null)).toBeNull();
  });

  it("keeps the submitted answer only while its question is current", () => {
    const mine = { liveQuestionId: "q1", answer: 1 };
    const known = { room: room(1), mine };
    expect(mergeStudentState(known, { room: room(2, "q1", "closed"), mine: null })?.mine).toEqual(mine);
    expect(mergeStudentState(known, { room: room(3, "q2"), mine })?.mine).toBeNull();
  });

  it("counts each student once, however often their answer arrives", () => {
    const once = withAnswer(teacher(), answer("a"));
    expect(withAnswer(once, answer("a")).answers).toHaveLength(1);
    expect(withAnswer(once, answer("b", 1, "q0")).answers).toHaveLength(1);
    // A poll that started before the answer was stored does not remove it.
    expect(mergeTeacherState(once, teacher({ answers: [answer("b")] })).answers).toHaveLength(2);
  });

  it("clears the answers when the question changes", () => {
    const next = withRoom(teacher({ answers: [answer("a")] }), room(2, "q2"));
    expect(next.answers).toEqual([]);
    expect(next.questions[1].state).toBe("open");
    expect(withRoom(next, room(1)).room.version).toBe(2);
  });
});

describe("the main button", () => {
  const step = (state: LiveQuestionState, picked: string | null = null) =>
    nextStep(
      teacher({
        room: room(1, "q1", state),
        questions: [
          { id: "q1", state },
          { id: "q2", state: "pending" },
          { id: "q3", state: "pending" },
        ],
      }),
      picked,
    );
  it("goes open, close, reveal, next", () => {
    expect(step("open")).toEqual({ action: "close", questionId: "q1" });
    expect(step("closed")).toEqual({ action: "reveal", questionId: "q1" });
    expect(step("revealed")).toEqual({ action: "open", questionId: "q2" });
    expect(step("revealed", "q3")).toEqual({ action: "open", questionId: "q3" });
    expect(step("revealed", "q1")).toEqual({ action: "open", questionId: "q2" });
  });
  it("starts with the first question, resumes a pause and ends after the last", () => {
    const waiting: LiveRoom = { ...room(0), status: "waiting", question: null };
    const all = (state: LiveQuestionState) => [{ id: "q1", state }];
    expect(nextStep(teacher({ room: waiting, questions: all("pending") }), null).action).toBe("open");
    expect(nextStep(teacher({ room: { ...room(1), status: "paused" } }), "q2").action).toBe("resume");
    const last = teacher({ room: room(1, "q1", "revealed"), questions: all("revealed") });
    expect(nextStep(last, null).action).toBe("end");
  });
});

describe("question content", () => {
  it("hides every answer until the reveal", () => {
    const [item] = toPublicContent(content).items;
    expect(item).toMatchObject({ choices: ["a", "b"], correctIndex: -1 });
    expect(item).not.toHaveProperty("note");
  });
  it("turns single questions into the same shape", () => {
    const { items } = singleQuestionContent(
      { id: "x", kind: "fill", prompt: "p", passage: "text", acceptedAnswers: ["たべる", "食べる"] },
      "Bài 1",
    );
    expect(itemScore(items[0], ["taberu"])).toBe(1);
    expect(JSON.stringify(toPublicContent({ ...content, items }))).not.toContain("食べる");
  });
  it("counts choices and fills in the key", () => {
    const [item] = content.items;
    expect(choiceTally(item, [answer("a"), answer("b"), answer("c", 0)])).toEqual([1, 2]);
    expect(itemScore(item, keyAnswer(item))).toBe(itemPoints(item));
  });
});

describe("self-paced class", () => {
  const work = ["q1", "q2", "q3"].map((id, i) => ({
    id,
    revealed: id !== "q3",
    content: { ...content, id: i < 2 ? "g" : "h", items: [{ ...content.items[0], id: `bank-${id}` }] },
    answer: id === "q1" ? 0 : null,
  }));
  const [first, second] = toExercises(work);

  it("puts the questions of an exercise together under their live ids", () => {
    expect(first.group.items.map((i) => i.id)).toEqual(["q1", "q2"]);
    expect([first.firstNumber, second.firstNumber]).toEqual([1, 3]);
  });
  it("counts an exercise as submitted and revealed only as a whole", () => {
    expect(toStudentExercises(work).map((e) => [e.submitted, e.revealed])).toEqual([
      [null, true],
      [null, false],
    ]);
    // The first choice has index 0, which is an answer too.
    const all = work.map((q) => ({ ...q, answer: 0 }));
    expect(toStudentExercises(all)[0].submitted).toEqual({ q1: 0, q2: 0 });
  });
  it("grades a student once the whole exercise has arrived", () => {
    const rows = [answer("a"), answer("a", 0, "q2"), answer("b")];
    expect(exerciseGrade(first, rows, "a")).toEqual({ score: 1, maxScore: 2 });
    expect(exerciseGrade(first, rows, "b")).toBeNull();
  });
  it("keeps the answers to every question, each once", () => {
    const own: LiveRoom = { ...room(1), mode: "self_paced", question: null };
    const state = [answer("a"), answer("a", 0, "q2"), answer("a")].reduce(withAnswer, teacher({ room: own }));
    expect(state.answers).toHaveLength(2);
    expect(withRoom(state, { ...own, version: 2 }).answers).toHaveLength(2);
    expect(mergeTeacherState(state, teacher({ room: own, answers: [answer("b")] })).answers).toHaveLength(3);
  });
});
