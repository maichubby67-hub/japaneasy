// Lesson 46 content: original questions written for the lesson's grammar
// and vocabulary. The textbook is used only as a syllabus reference.
import type { LessonContent } from "@/domain/types";
import { choice, fill, vocab } from "./builders";

export const LESSON_46: LessonContent = {
  lesson: 46,
  grammarPoints: [
    { id: "l46-gp1", pattern: "V-る／V-て いる／V-た ところです", noteVi: "Sắp làm / đang làm / vừa mới làm xong (nhấn mạnh thời điểm của hành động)." },
    { id: "l46-gp2", pattern: "V-た ばかりです", noteVi: "Vừa mới ... (theo cảm nhận của người nói, có thể đã lâu)." },
    { id: "l46-gp3", pattern: "普通形 はずです", noteVi: "Chắc chắn là ... (suy luận có căn cứ). なA: ～なはず, N: ～のはず." },
  ],
  vocab: [
    vocab("わたします", "渡します", "ĐỘ", "đưa, trao", "しりょうを わたしました。", "Tôi đã đưa tài liệu."),
    vocab("かえって きます", "帰って 来ます", "QUY", "về (đến nơi)", "ちちは もうすぐ かえって きます。", "Bố tôi sắp về."),
    vocab("でます", "出ます", "XUẤT", "(xe) xuất phát", "バスは いま でた ところです。", "Xe buýt vừa mới chạy."),
    vocab("とどきます", "届きます", "GIỚI", "được gửi đến", "にもつが とどきました。", "Hàng đã được gửi đến."),
    vocab("にゅうがくします", "入学します", "NHẬP HỌC", "nhập học", "4がつに にゅうがくしました。", "Tôi nhập học tháng 4."),
    vocab("やきます", "焼きます", "THIÊU", "nướng", "いま パンを やいて いる ところです。", "Tôi đang nướng bánh mì."),
    vocab("るす", "留守", "LƯU THỦ", "vắng nhà", "きのうは るすでした。", "Hôm qua tôi vắng nhà."),
    vocab("たくはいびん", "宅配便", "TRẠCH PHỐI TIỆN", "dịch vụ chuyển phát", "たくはいびんで おくります。", "Gửi bằng dịch vụ chuyển phát."),
    vocab("げんいん", "原因", "NGUYÊN NHÂN", "nguyên nhân", "じこの げんいんを しらべて います。", "Đang điều tra nguyên nhân tai nạn."),
    vocab("はんとし", "半年", "BÁN NIÊN", "nửa năm", "日本に 来て はんとしです。", "Tôi đến Nhật được nửa năm."),
    vocab("ちょうど", "", "", "vừa đúng", "ちょうど いま でかける ところです。", "Đúng lúc tôi đang định ra ngoài."),
    vocab("たったいま", "たった今", "KIM", "vừa mới đây", "たったいま かえって きた ところです。", "Tôi vừa mới về đến."),
    vocab("ぐあい", "具合", "CỤ HỢP", "tình trạng", "テレビの ぐあいが おかしいです。", "Ti vi có vấn đề."),
    vocab("おかしい", "", "", "lạ, có vấn đề", "でんわの おとが おかしいです。", "Âm thanh điện thoại lạ."),
    vocab("むかいます", "向かいます", "HƯỚNG", "hướng tới", "いま そちらに むかって います。", "Tôi đang trên đường tới đó."),
    vocab("さいきん", "最近", "TỐI CẬN", "gần đây", "さいきん いそがしいです。", "Gần đây tôi bận."),
  ],
  exerciseSets: [
    {
      id: "l46-s1-grammar-a",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 46 (1): ～ところです",
      grammarPointIds: ["l46-gp1"],
      questions: [
        choice("l46-g1", "A：もう ひるごはんを 食べましたか。\nB：いいえ、これから ＿＿ ところです。", ["食べる", "食べた", "食べて いる", "食べ"], 0),
        choice("l46-g2", "A：レポートは できましたか。\nB：いま ＿＿ ところです。もう すこし まって ください。", ["書いた", "書き", "書いて いる", "書く"], 2),
        fill("l46-g3", "たったいま 会社に つい＿ ところです。", "た"),
        choice("l46-g4", "A：もしもし、いま いいですか。\nB：すみません、ちょうど いまから 出かける ＿＿なんです。", ["ばかり", "はず", "よう", "ところ"], 3),
        choice("l46-g5", "バスは いま ＿＿ ところですから、つぎの バスは 20分後です。", ["出", "出た", "出る", "出て いる"], 1),
        choice("l46-g6", "いま オーブンで パンを ＿＿ところです。あと 10分で やけます。", ["やいた", "やいて", "やき", "やいて いる"], 3),
      ],
    },
    {
      id: "l46-s1-grammar-b",
      session: 1,
      skill: "grammar",
      title: "Ngữ pháp Bài 46 (2): ～たばかりです・～はずです",
      grammarPointIds: ["l46-gp2", "l46-gp3"],
      questions: [
        choice("l46-g7", "この パソコンは 先週 ＿＿ばかりなのに、もう こわれて しまいました。", ["買い", "買った", "買う", "買って"], 1),
        choice("l46-g8", "日本に 来た ＿＿ですから、まだ 日本語が よく わかりません。", ["ばかり", "ところ", "はず", "そう"], 0),
        fill("l46-g9", "きのう おくりましたから、きょう にもつが とどく＿＿です。", "はず"),
        choice("l46-g10", "ミラーさんは アメリカに 10年 すんで いたから、えいごが じょうず＿＿ はずです。", ["だ", "で", "な", "の"], 2),
        choice("l46-g11", "かいぎは 3時まで＿＿ はずです。", ["の", "な", "だ", "が"], 0),
        choice("l46-g12", "やまださんは きょう 休みですから、会社に ＿＿ はずです。", ["いた", "いて", "いない", "いる"], 2),
      ],
    },
    {
      id: "l46-s1-kanji",
      session: 1,
      skill: "kanji",
      title: "Chữ Hán Bài 46",
      grammarPointIds: [],
      questions: [
        fill("l46-k1", "留守", "るす"),
        fill("l46-k2", "原因", "げんいん"),
        fill("l46-k3", "半年", "はんとし"),
        fill("l46-k4", "入学", "にゅうがく"),
        choice("l46-k5", "とどきます", ["届けます", "届きます", "屈きます", "居きます"], 1),
        choice("l46-k6", "ぐあい", ["貝合", "具会", "見合", "具合"], 3),
      ],
    },
    {
      id: "l46-s2-vocab",
      session: 2,
      skill: "vocab",
      title: "Từ vựng Bài 46",
      grammarPointIds: [],
      questions: [
        choice("l46-v1", "きのう 来ましたが、＿＿でした。だれも いませんでした。", ["るす", "げんいん", "ぐあい", "はんとし"], 0),
        choice("l46-v2", "この しりょうを ぶちょうに ＿＿ ください。", ["むかって", "やけて", "わたして", "とどいて"], 2),
        choice("l46-v3", "でんしゃが とまった ＿＿は まだ わかりません。", ["げんいん", "ぐあい", "るす", "ところ"], 0),
        choice("l46-v4", "テレビの ＿＿が わるいので、見て いただけませんか。", ["げんいん", "たくはいびん", "はんとし", "ぐあい"], 3),
        choice("l46-v5", "いま タクシーで えきに ＿＿ います。あと 10分で つきます。", ["やいて", "むかって", "わたして", "とどいて"], 1),
      ],
    },
    {
      id: "l46-s2-reading",
      session: 2,
      skill: "reading",
      title: "Đọc hiểu Bài 46",
      passage:
        "きのう 国の 母に たくはいびんで プレゼントを おくりました。ふつうは 3日で とどきますから、あさって とどく はずです。\nさっき 母から 電話が ありましたが、わたしは ちょうど シャワーを あびて いる ところで、出られませんでした。\nいま かけなおした ところですが、母は るすでした。母は さいきん スポーツクラブに 入った ばかりですから、たぶん クラブに 行って いるんでしょう。",
      grammarPointIds: ["l46-gp1", "l46-gp2", "l46-gp3"],
      questions: [
        choice("l46-r1", "プレゼントは いつ とどく はずですか。", ["あさって", "きょう", "あした", "3日前"], 0),
        choice("l46-r2", "母から 電話が あった とき、「わたし」は 何を して いましたか。", ["でかけて いました", "スポーツクラブに いました", "シャワーを あびて いました", "ねて いました"], 2),
        choice("l46-r3", "母は いま どこに いると 思いますか。", ["スポーツクラブ", "うち", "ゆうびんきょく", "会社"], 0),
      ],
    },
  ],
};
