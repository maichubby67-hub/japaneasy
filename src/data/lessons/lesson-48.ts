// Lesson 48 content: original questions written for the lesson's grammar
// and vocabulary. The textbook is used only as a syllabus reference.
import type { LessonContent } from "@/domain/types";
import { choice, fill, vocab } from "./builders";

export const LESSON_48: LessonContent = {
  lesson: 48,
  grammarPoints: [
    { id: "l48-gp1", pattern: "使役形（V-せる・V-させる）", noteVi: "Thể sai khiến: bắt / cho phép ai làm gì. する → させる, 来る → 来させる." },
    { id: "l48-gp2", pattern: "N（人）を 自動詞-させます", noteVi: "Với tự động từ, người làm hành động đi với を." },
    { id: "l48-gp3", pattern: "N（人）に N を 他動詞-させます", noteVi: "Với tha động từ (đã có を), người làm hành động đi với に." },
    { id: "l48-gp4", pattern: "V-させて いただけませんか", noteVi: "Xin phép rất lịch sự: cho phép tôi được làm ... không ạ?" },
  ],
  vocab: [
    vocab("おろします", "降ろします", "HÀNG", "cho xuống, hạ xuống", "えきの まえで おろして ください。", "Cho tôi xuống trước ga."),
    vocab("とどけます", "届けます", "GIỚI", "chuyển đến", "しょるいを とどけさせます。", "Bảo người mang giấy tờ đến."),
    vocab("せわを します", "世話を します", "THẾ THOẠI", "chăm sóc", "いぬの せわを します。", "Chăm sóc chó."),
    vocab("いやな", "嫌な", "HIỀM", "ghét, khó chịu", "いやな ゆめを 見ました。", "Tôi gặp ác mộng."),
    vocab("じゅく", "塾", "THỤC", "lớp học thêm", "むすこを じゅくに かよわせて います。", "Tôi cho con trai đi học thêm."),
    vocab("せいと", "生徒", "SINH ĐỒ", "học sinh", "せいとに さくぶんを 書かせます。", "Bắt học sinh viết bài văn."),
    vocab("じゆうに", "自由に", "TỰ DO", "tự do", "じゆうに つかわせて います。", "Cho sử dụng tự do."),
    vocab("えいぎょう", "営業", "DOANH NGHIỆP", "kinh doanh, bán hàng", "えいぎょうの しごとを して います。", "Tôi làm nghề kinh doanh."),
    vocab("たのしみます", "楽しみます", "LẠC", "tận hưởng", "なつやすみを たのしみました。", "Tôi đã tận hưởng kỳ nghỉ hè."),
    vocab("かまいません", "", "", "không sao, được", "あしたでも かまいません。", "Ngày mai cũng được."),
    vocab("スケジュール", "", "", "lịch trình", "スケジュールを たしかめます。", "Kiểm tra lịch trình."),
    vocab("やすみ", "休み", "HƯU", "nghỉ", "あした やすませて いただけませんか。", "Cho tôi nghỉ ngày mai được không ạ?"),
    vocab("ならいごと", "習い事", "TẬP SỰ", "môn học năng khiếu", "こどもに ならいごとを させます。", "Cho con học năng khiếu."),
    vocab("しゅくだい", "宿題", "TÚC ĐỀ", "bài tập về nhà", "せいとに しゅくだいを させます。", "Bắt học sinh làm bài tập."),
    vocab("ぶか", "部下", "BỘ HẠ", "cấp dưới", "ぶかに しりょうを コピーさせました。", "Tôi bảo cấp dưới photo tài liệu."),
  ],
  exerciseSets: [
    {
      id: "l48-s1-grammar-a",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 48 (1): Thể sai khiến",
      grammarPointIds: ["l48-gp1", "l48-gp2", "l48-gp3"],
      questions: [
        choice("l48-g1", "ぶちょうは ぶかを 大阪へ しゅっちょう＿＿。", ["しました", "されました", "できました", "させました"], 3),
        choice("l48-g2", "わたしは むすめ＿＿ ピアノを ならわせて います。", ["で", "に", "を", "が"], 1),
        choice("l48-g3", "先生は 学生＿＿ 立たせました。", ["に", "が", "で", "を"], 3),
        fill("l48-g4", "母は 毎日 わたしに やさいを 食べ＿＿＿＿。", "させます"),
        choice("l48-g5", "子どもを 外で ＿＿。", ["あそばれます", "あそべます", "あそばせます", "あそびさせます"], 2),
        choice("l48-g6", "先生は せいとに さくぶんを ＿＿。", ["書かせました", "書きさせました", "書かれました", "書けました"], 0),
        choice("l48-g7", "あした 9時に 山田さんを こちらへ ＿＿。", ["来られます", "来ます", "来させます", "来らせます"], 2),
      ],
    },
    {
      id: "l48-s1-grammar-b",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 48 (2): ～させていただけませんか",
      grammarPointIds: ["l48-gp4"],
      questions: [
        choice("l48-g8", "ねつが あるので、きょうは はやく ＿＿ いただけませんか。", ["かえって", "かえられて", "かえれて", "かえらせて"], 3),
        choice("l48-g9", "すみません、この でんわを ＿＿ いただけませんか。", ["つかえて", "つかわせて", "つかって", "つかわれて"], 1),
        fill("l48-g10", "あした 休ま＿＿＿ いただけませんか。", "せて"),
        choice("l48-g11", "その しごと、わたしに ＿＿ いただけませんか。", ["できて", "させて", "して", "されて"], 1),
        choice("l48-g12", "コピーきを ＿＿ いただきたいんですが……。", ["つかわれて", "つかって", "つかえて", "つかわせて"], 3),
      ],
    },
    {
      id: "l48-s1-kanji",
      session: 1,
      skill: "kanji",
      title: "Chữ Hán Bài 48",
      grammarPointIds: [],
      questions: [
        fill("l48-k1", "生徒", "せいと"),
        fill("l48-k2", "営業", "えいぎょう"),
        fill("l48-k3", "自由", "じゆう"),
        fill("l48-k4", "部下", "ぶか"),
        choice("l48-k5", "せわ", ["生話", "世詰", "世話", "世語"], 2),
        choice("l48-k6", "しゅくだい", ["宿題", "宿是", "縮題", "宿顔"], 0),
      ],
    },
    {
      id: "l48-s2-vocab",
      session: 2,
      skill: "vocab",
      title: "Từ vựng Bài 48",
      grammarPointIds: [],
      questions: [
        choice("l48-v1", "りょこうの あいだ、となりの 人に ねこの ＿＿を たのみました。", ["じゅく", "えいぎょう", "スケジュール", "せわ"], 3),
        choice("l48-v2", "むすこを ＿＿に かよわせて います。", ["やすみ", "じゅく", "せいと", "ぶか"], 1),
        choice("l48-v3", "すみません、つぎの かどで ＿＿ ください。", ["とどけて", "たのしんで", "かまって", "おろして"], 3),
        choice("l48-v4", "A：あしたでも いいですか。\nB：ええ、＿＿。", ["かまいません", "いやです", "たのしみます", "させます"], 0),
        choice("l48-v5", "この へやは ＿＿ つかって ください。", ["きゅうに", "むりに", "じゆうに", "いやに"], 2),
      ],
    },
    {
      id: "l48-s2-reading",
      session: 2,
      skill: "reading",
      title: "Đọc hiểu Bài 48",
      passage:
        "わたしが 小学生の とき、母は わたしに いろいろな ならいごとを させました。でも、わたしが すきな ことも じゆうに させて くれました。\nいま わたしにも むすこが います。むすこは サッカーが 大好きなので、毎週 サッカーきょうしつに 行かせて います。でも、じゅくには 行かせて いません。むすこが いやだと 言ったからです。\nむすこには すきな ことを じゆうに させたいと 思って います。",
      grammarPointIds: ["l48-gp1"],
      questions: [
        choice("l48-r1", "「わたし」の むすこは 何が 大好きですか。", ["ピアノ", "じゅく", "べんきょう", "サッカー"], 3),
        choice("l48-r2", "むすこを どうして じゅくに 行かせて いませんか。", ["母が はんたいしたから", "むすこが いやだと 言ったから", "お金が ないから", "じかんが ないから"], 1),
        choice("l48-r3", "「わたし」の 母は どんな 人でしたか。", ["何も させなかった", "サッカーを させた", "じゅくだけ 行かせた", "すきな ことも じゆうに させて くれた"], 3),
      ],
    },
  ],
};
