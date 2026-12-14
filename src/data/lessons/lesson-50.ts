// Lesson 50 content: original questions written for the lesson's grammar
// and vocabulary. The textbook is used only as a syllabus reference.
import type { LessonContent } from "@/domain/types";
import { choice, fill, vocab } from "./builders";

export const LESSON_50: LessonContent = {
  lesson: 50,
  grammarPoints: [
    { id: "l50-gp1", pattern: "お V-ます します／ご N します", noteVi: "Khiêm nhường ngữ: hạ mình khi làm gì cho người trên." },
    { id: "l50-gp2", pattern: "特別な謙譲語（まいる・おる・いただく・もうす・いたす・はいけんする・ぞんじる・うかがう・おめにかかる）", noteVi: "Các động từ khiêm nhường đặc biệt." },
    { id: "l50-gp3", pattern: "丁重語（ございます・～で ございます）", noteVi: "Cách nói trang trọng của あります／です." },
  ],
  vocab: [
    vocab("まいります", "参ります", "THAM", "đi, đến (khiêm nhường)", "あした 10じに まいります。", "Ngày mai 10 giờ tôi sẽ đến."),
    vocab("おります", "", "", "ở (khiêm nhường)", "ちちは いま うちに おります。", "Bố tôi bây giờ ở nhà."),
    vocab("はいけんします", "拝見します", "BÁI KIẾN", "xem (khiêm nhường)", "おしゃしんを はいけんしました。", "Tôi đã xem ảnh của ngài."),
    vocab("いたします", "致します", "TRÍ", "làm (khiêm nhường)", "わたしが あんないいたします。", "Tôi sẽ hướng dẫn."),
    vocab("もうします", "申します", "THÂN", "nói, tên là (khiêm nhường)", "ミラーと もうします。", "Tôi tên là Miller."),
    vocab("うかがいます", "伺います", "TỨ", "hỏi, thăm (khiêm nhường)", "あした おたくに うかがいます。", "Ngày mai tôi sẽ đến thăm nhà ngài."),
    vocab("おめに かかります", "お目に かかります", "MỤC", "gặp (khiêm nhường)", "おめに かかれて うれしいです。", "Rất vui được gặp ngài."),
    vocab("ぞんじます", "存じます", "TỒN", "biết (khiêm nhường)", "その けんは ぞんじて おります。", "Việc đó tôi có biết."),
    vocab("よういします", "用意します", "DỤNG Ý", "chuẩn bị", "しりょうを ごよういしました。", "Tôi đã chuẩn bị tài liệu."),
    vocab("わたくし", "私", "TƯ", "tôi (trang trọng)", "わたくしが たんとうです。", "Tôi là người phụ trách."),
    vocab("ガイド", "", "", "hướng dẫn viên", "ガイドが ごあんないします。", "Hướng dẫn viên sẽ dẫn đường."),
    vocab("さらいしゅう", "再来週", "TÁI LAI CHU", "tuần sau nữa", "さらいしゅう うかがいます。", "Tuần sau nữa tôi sẽ đến."),
    vocab("きんちょうします", "緊張します", "KHẨN TRƯƠNG", "căng thẳng, hồi hộp", "スピーチの まえは きんちょうします。", "Trước bài phát biểu tôi hồi hộp."),
    vocab("ほうそうします", "放送します", "PHÓNG TỐNG", "phát sóng", "この ばんぐみは まいばん ほうそうされます。", "Chương trình được phát sóng mỗi tối."),
    vocab("しぜん", "自然", "TỰ NHIÊN", "thiên nhiên", "しぜんが ゆたかな ところです。", "Là nơi thiên nhiên phong phú."),
    vocab("きょうりょくします", "協力します", "HIỆP LỰC", "hợp tác", "ごきょうりょく ありがとう ございました。", "Cảm ơn sự hợp tác của quý vị."),
    vocab("かんしゃします", "感謝します", "CẢM TẠ", "cảm tạ", "こころから かんしゃいたします。", "Tôi xin chân thành cảm ơn."),
    vocab("こころから", "心から", "TÂM", "từ đáy lòng", "こころから おれいを もうしあげます。", "Xin chân thành cảm ơn."),
  ],
  exerciseSets: [
    {
      id: "l50-s1-grammar-a",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 50 (1): お～します・ご～します",
      grammarPointIds: ["l50-gp1"],
      questions: [
        choice("l50-g1", "にもつが おもそうですね。わたしが ＿＿。", ["おもちします", "おもちに なります", "もたれます", "おもちください"], 0),
        choice("l50-g2", "かいぎしつまで ＿＿します。", ["あんないに", "ごあんないに", "ごあんない", "おあんない"], 2),
        fill("l50-g3", "あとで こちらから お電話 ＿＿＿。", "します", "いたします"),
        choice("l50-g4", "先生、かさを ＿＿しましょうか。", ["かし", "おかしに", "ごかし", "おかし"], 3),
        choice("l50-g5", "らいしゅうの スケジュールを ＿＿します。", ["ごれんらくに", "ごれんらく", "おれんらく", "れんらくに"], 1),
        choice("l50-g6", "しゃちょうに しりょうを ＿＿しました。", ["ごわたし", "わたされ", "おわたしに", "おわたし"], 3),
      ],
    },
    {
      id: "l50-s1-grammar-b",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 50 (2): Khiêm nhường ngữ đặc biệt・ございます",
      grammarPointIds: ["l50-gp2", "l50-gp3"],
      questions: [
        choice("l50-g7", "はじめまして。リンと ＿＿。", ["おいいします", "もうします", "おっしゃいます", "いわれます"], 1),
        choice("l50-g8", "あした 3時に そちらへ ＿＿。", ["まいります", "いらっしゃいます", "おいでに なります", "いかれます"], 0),
        fill("l50-g9", "せんせいの おしゃしんを はいけん＿＿＿＿。", "しました"),
        choice("l50-g10", "A：ぶちょうさんは いらっしゃいますか。\nB：いま せきを はずして ＿＿。", ["いらっしゃいます", "まいります", "なさいます", "おります"], 3),
        choice("l50-g11", "トイレは 2かいに ＿＿。", ["いたします", "ございます", "いらっしゃいます", "おります"], 1),
        choice("l50-g12", "らいしゅう おたくに ＿＿ても よろしいでしょうか。", ["いらっしゃっ", "おいでになっ", "めしあがっ", "うかがっ"], 3),
        choice("l50-g13", "こちらが 新しい しょうひん＿＿。", ["で まいります", "で ございます", "で いらっしゃいます", "で おります"], 1),
      ],
    },
    {
      id: "l50-s1-kanji",
      session: 1,
      skill: "kanji",
      title: "Chữ Hán Bài 50",
      grammarPointIds: [],
      questions: [
        fill("l50-k1", "拝見", "はいけん"),
        fill("l50-k2", "自然", "しぜん"),
        fill("l50-k3", "緊張", "きんちょう"),
        fill("l50-k4", "再来週", "さらいしゅう"),
        choice("l50-k5", "かんしゃ", ["感誌", "感謝", "感射", "惑謝"], 1),
        choice("l50-k6", "よういします", ["用音します", "要意します", "用億します", "用意します"], 3),
      ],
    },
    {
      id: "l50-s2-vocab",
      session: 2,
      skill: "vocab",
      title: "Từ vựng Bài 50",
      grammarPointIds: [],
      questions: [
        choice("l50-v1", "はじめて 先生に ＿＿ときは、とても きんちょうしました。", ["おめに かかった", "ごらんに なった", "めしあがった", "いらっしゃった"], 0),
        choice("l50-v2", "みなさまの ごきょうりょくに こころから ＿＿いたします。", ["ほうそう", "しぜん", "かんしゃ", "よてい"], 2),
        choice("l50-v3", "スピーチの まえは いつも ＿＿します。", ["きんちょう", "ほうそう", "ぞんじ", "かんしゃ"], 0),
        choice("l50-v4", "その けんは よく ＿＿ おります。", ["ごぞんじで", "しられて", "うかがって", "ぞんじて"], 3),
        choice("l50-v5", "＿＿が 町を ごあんないいたします。", ["こころ", "ガイド", "しぜん", "さらいしゅう"], 1),
      ],
    },
    {
      id: "l50-s2-reading",
      session: 2,
      skill: "reading",
      title: "Đọc hiểu Bài 50",
      passage:
        "山田先生\nごぶさたして おります。ベトナムの リンで ございます。\n日本で 先生に お世話に なってから、もう 2年に なります。わたくしは いま ハノイの 日本の 会社で はたらいて おります。\nさらいげつ しゅっちょうで 東京へ まいります。そのとき、先生に ぜひ おめに かかりたいと ぞんじます。ごつごうの いい 日を おしらせ いただけませんか。\nベトナムの おみやげも ごよういして おります。\nリン",
      grammarPointIds: ["l50-gp1", "l50-gp2", "l50-gp3"],
      questions: [
        choice("l50-r1", "リンさんは いま どこで はたらいて いますか。", ["ハノイの 日本の 会社", "東京の 会社", "山田先生の 学校", "ベトナムの 大学"], 0),
        choice("l50-r2", "リンさんは いつ 東京へ 行きますか。", ["らいげつ", "2年後", "さらいげつ", "らいしゅう"], 2),
        choice("l50-r3", "リンさんは 先生に 何を たのんで いますか。", ["つごうの いい 日を 知らせる こと", "おみやげを 買う こと", "会社を しょうかいする こと", "ベトナムへ 来る こと"], 0),
      ],
    },
  ],
};
