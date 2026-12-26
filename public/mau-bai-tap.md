# Cách viết file bài tập cho Japaneasy

Gửi file này cho Claude cùng với tài liệu gốc và nói: "Chuyển tài liệu này thành file bài tập theo đúng mẫu dưới đây."
Có tranh thì nén file bài tập và tranh vào một file .zip. Không có tranh thì chỉ cần file .md.

## Quy tắc

- Dòng đầu là `# Bài <số>` (1-50). Mỗi phần là `## <tên phần>`, mỗi bài tập là `### <tên bài>`.
- Tên phần nên dùng: `Renshuu B`, `Mondai`, `Fukushuu`, `Bài tập bổ trợ`, `Kanji`.
- Furigana viết trong ngoặc vuông ngay sau kanji: `勉強[べんきょう]`. Kiểm tra kỹ cách đọc (ví dụ 5時[じ], không phải とき).
- `>` là yêu cầu của bài. `Ví dụ:` là câu mẫu. `Từ:` là khung từ cho sẵn, cách nhau bằng ` / `, từ đã dùng ở ví dụ viết `~~từ~~`.
- Tranh: `![](ten-tranh.png)`, đặt ngay dưới tên bài.
- Mỗi câu bắt đầu bằng số thứ tự: `1. ...`. Ô trống viết `＿＿` hoặc `（　）`. Câu không có ô trống sẽ có một ô trả lời bên dưới.
- Mỗi ô trống có một dòng `Đáp án: ...` theo đúng thứ tự. Nhiều đáp án đúng cách nhau bằng ` / `.
- Web tự chấp nhận cả kanji lẫn kana. Nếu chỉ chấp nhận đúng chữ đã viết (ví dụ bài viết kanji), dùng `Đáp án (đúng y): 学校`.
- Câu trả lời tự do: `Đáp án: tự do (mẫu: わたしは 学生です。)`.
- Trắc nghiệm: các dòng `A. ...`, `B. ...`, rồi `Đáp án: B`.
- Giải thích hiện sau khi nộp: `Giải thích: ...`.
- Bảng chia động từ: dòng đầu là tên cột, ô cần điền viết trong `{ }`.
- Mọi câu phải có đáp án. Bài nghe chưa có đáp án thì bỏ ra.

## Mẫu

```
# Bài 28

## Renshuu B

### Bài 1: ～ながら
> Nối hai câu bằng ～ながら.
Ví dụ: 音楽[おんがく]を 聞[き]きます・勉強[べんきょう]します → 音楽を 聞きながら 勉強します。

1. テレビを 見[み]ます・ご飯[はん]を 食[た]べます
Đáp án: テレビを 見[み]ながら ご飯[はん]を 食[た]べます。

2. コーヒーを ＿＿、新聞[しんぶん]を ＿＿。
Đáp án: 飲[の]みながら
Đáp án: 読[よ]みます / 読[よ]む
Giải thích: ます bỏ đi rồi thêm ながら.

### Bài 2: Chọn trợ từ
![](tranh-1.png)

1. ピアノ（　）ひけます。
A. が
B. に
Đáp án: A

### Bài 3: Bảng chia
| Vます | Thể khả năng |
| 書[か]きます | {書[か]けます} |
| 食[た]べます | {食[た]べられます} |
```
