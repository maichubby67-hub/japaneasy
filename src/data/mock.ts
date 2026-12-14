// Prototype mock data. Questions are original, written for Lesson 1 grammar
// points; nothing is copied from the textbook.
import type {
  ClassSession,
  Homework,
  Question,
  VocabItem,
} from "@/domain/types";

export const STUDENT_NAME = "Lan";

export const SCHEDULE: ClassSession[] = [
  { lesson: 1, session: 1, date: "2026-12-01" },
  { lesson: 1, session: 2, date: "2026-12-04" },
  { lesson: 2, session: 1, date: "2026-12-08" },
  { lesson: 2, session: 2, date: "2026-12-11" },
  { lesson: 3, session: 1, date: "2026-12-15" },
  { lesson: 3, session: 2, date: "2026-12-18" },
  { lesson: 4, session: 1, date: "2026-12-22" },
  { lesson: 4, session: 2, date: "2026-12-25" },
];

export const QUESTIONS: Question[] = [
  {
    id: "g1",
    kind: "choice",
    prompt: "わたし＿＿ リンです。",
    hint: "Tôi là Linh.",
    choices: ["は", "が", "を", "に"],
    correctIndex: 0,
  },
  {
    id: "g2",
    kind: "choice",
    prompt: "わたしは いしゃ＿＿。",
    hint: "Tôi không phải là bác sĩ.",
    choices: ["です", "じゃ ありません", "ですか", "も"],
    correctIndex: 1,
  },
  {
    id: "g3",
    kind: "fill",
    prompt: "あの ひとは だれ＿＿。",
    hint: "Người kia là ai vậy? (điền 3 chữ kana)",
    acceptedAnswers: ["ですか"],
  },
  {
    id: "g4",
    kind: "choice",
    prompt: "さくら だいがく＿＿ がくせいです。",
    hint: "Là sinh viên của trường đại học Sakura.",
    choices: ["は", "の", "も", "か"],
    correctIndex: 1,
  },
  {
    id: "g5",
    kind: "choice",
    prompt: "アンさん＿＿ かいしゃいんです。",
    hint: "Anh An cũng là nhân viên công ty.",
    choices: ["の", "か", "も", "を"],
    correctIndex: 2,
  },
  {
    id: "v1",
    kind: "fill",
    prompt: "“giáo viên” tiếng Nhật là gì?",
    hint: "Gõ kana hoặc romaji, ví dụ: sensei",
    acceptedAnswers: ["せんせい", "先生", "きょうし", "教師"],
  },
  {
    id: "v2",
    kind: "choice",
    prompt: "びょういん nghĩa là gì?",
    choices: ["Trường học", "Bệnh viện", "Ngân hàng", "Công ty"],
    correctIndex: 1,
  },
  {
    id: "v3",
    kind: "choice",
    prompt: "“Bạn bao nhiêu tuổi?” chọn câu đúng:",
    choices: [
      "なんさいですか。",
      "だれですか。",
      "なんですか。",
      "どこですか。",
    ],
    correctIndex: 0,
  },
  {
    id: "v4",
    kind: "fill",
    prompt: "“sinh viên” tiếng Nhật là gì?",
    hint: "Gõ kana hoặc romaji",
    acceptedAnswers: ["がくせい", "学生"],
  },
];

export const HOMEWORKS: Homework[] = [
  {
    id: "hw-1-grammar",
    lesson: 1,
    title: "Ngữ pháp Bài 1: は・じゃ ありません・か・の・も",
    dueDate: "2026-12-16",
    questionIds: ["g1", "g2", "g3", "g4", "g5"],
  },
  {
    id: "hw-1-vocab",
    lesson: 1,
    title: "Từ vựng Bài 1",
    dueDate: "2026-12-19",
    questionIds: ["v1", "v2", "v3", "v4"],
  },
];

export const LIVE_QUIZ: Question[] = [
  {
    id: "q1",
    kind: "choice",
    prompt: "わたしは がくせい＿＿。",
    hint: "Tôi là sinh viên.",
    choices: ["です", "ですか", "の", "も"],
    correctIndex: 0,
  },
  {
    id: "q2",
    kind: "choice",
    prompt: "“Bác sĩ” là từ nào?",
    choices: ["いしゃ", "せんせい", "かいしゃいん", "がくせい"],
    correctIndex: 0,
  },
  {
    id: "q3",
    kind: "choice",
    prompt: "あの かたは どなた＿＿。",
    hint: "Vị kia là ai ạ?",
    choices: ["は", "ですか", "も", "の"],
    correctIndex: 1,
  },
];

export const VOCAB: VocabItem[] = [
  { word: "わたし", kana: "わたし", kanji: "私", hanViet: "TƯ", meaningVi: "tôi", example: "わたしは リンです。", exampleVi: "Tôi là Linh." },
  { word: "せんせい", kana: "せんせい", kanji: "先生", hanViet: "TIÊN SINH", meaningVi: "giáo viên, thầy/cô", example: "やまだせんせいは にほんじんです。", exampleVi: "Cô Yamada là người Nhật." },
  { word: "がくせい", kana: "がくせい", kanji: "学生", hanViet: "HỌC SINH", meaningVi: "học sinh, sinh viên", example: "わたしは がくせいです。", exampleVi: "Tôi là sinh viên." },
  { word: "かいしゃいん", kana: "かいしゃいん", kanji: "会社員", hanViet: "HỘI XÃ VIÊN", meaningVi: "nhân viên công ty", example: "アンさんは かいしゃいんです。", exampleVi: "Anh An là nhân viên công ty." },
  { word: "いしゃ", kana: "いしゃ", kanji: "医者", hanViet: "Y GIẢ", meaningVi: "bác sĩ", example: "ちちは いしゃです。", exampleVi: "Bố tôi là bác sĩ." },
  { word: "だいがく", kana: "だいがく", kanji: "大学", hanViet: "ĐẠI HỌC", meaningVi: "trường đại học", example: "さくらだいがくの がくせいです。", exampleVi: "Là sinh viên trường ĐH Sakura." },
  { word: "びょういん", kana: "びょういん", kanji: "病院", hanViet: "BỆNH VIỆN", meaningVi: "bệnh viện", example: "あそこは びょういんです。", exampleVi: "Chỗ kia là bệnh viện." },
  { word: "だれ", kana: "だれ", kanji: "誰", hanViet: "THÙY", meaningVi: "ai", example: "あの ひとは だれですか。", exampleVi: "Người kia là ai?" },
  { word: "なんさい", kana: "なんさい", kanji: "何歳", hanViet: "HÀ TUẾ", meaningVi: "mấy tuổi, bao nhiêu tuổi", example: "なんさいですか。", exampleVi: "Bạn bao nhiêu tuổi?" },
  { word: "にほんじん", kana: "にほんじん", kanji: "日本人", hanViet: "NHẬT BẢN NHÂN", meaningVi: "người Nhật", example: "わたしは にほんじんじゃ ありません。", exampleVi: "Tôi không phải người Nhật." },
];

export interface MockStudent {
  name: string;
  lesson1Submitted: number; // of HOMEWORKS for lesson 1
  accuracy: number | null;
  liveAnswerBias: number; // chance (0..1) of answering correctly in demo
}

export const ROSTER: MockStudent[] = [
  { name: "Nguyễn Thị Lan", lesson1Submitted: 0, accuracy: null, liveAnswerBias: 0.8 },
  { name: "Trần Minh Đức", lesson1Submitted: 2, accuracy: 89, liveAnswerBias: 0.9 },
  { name: "Lê Hoàng Anh", lesson1Submitted: 1, accuracy: 60, liveAnswerBias: 0.6 },
  { name: "Phạm Thu Hà", lesson1Submitted: 2, accuracy: 100, liveAnswerBias: 0.95 },
  { name: "Võ Quốc Bảo", lesson1Submitted: 0, accuracy: null, liveAnswerBias: 0.5 },
  { name: "Đặng Mai Phương", lesson1Submitted: 2, accuracy: 78, liveAnswerBias: 0.7 },
];
