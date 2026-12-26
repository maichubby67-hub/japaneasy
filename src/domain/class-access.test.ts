import { describe, expect, it } from "vitest";
import { deviceLabel, newNames, parseNameList, studentEmail, visibleEmail } from "./class-access";

describe("adding students by name", () => {
  it("reads one name per line and drops blanks and repeats", () => {
    expect(parseNameList(" Lan \n\nMinh  Anh\r\nlan\n")).toEqual(["Lan", "Minh Anh"]);
  });
  it("skips names the class already has, in any case or spelling form", () => {
    expect(newNames(["LÊ CHI", "Lê Chi".normalize("NFD"), "Hoa"], ["Lê Chi"])).toEqual(["Hoa"]);
  });
});

describe("student addresses", () => {
  it("hides the made-up address and keeps a real one", () => {
    expect(visibleEmail(studentEmail("x"))).toBeNull();
    expect(visibleEmail("an@example.test")).toBe("an@example.test");
  });
});

describe("deviceLabel", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0", "Edge, Windows"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile Safari/604.1", "Safari, iPhone"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36", "Chrome, Mac"],
    ["", ""],
  ])("reads %s", (agent, label) => expect(deviceLabel(agent)).toBe(label));
});
