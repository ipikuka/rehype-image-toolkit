import { describe, it, expect } from "vitest";

import { processMd, processHtml } from "./util/index.js";
import { splitTitle, parseSrcDirective } from "../src/utils/index.js";

describe("the brackets and parentheses in the source", () => {
  // ******************************************
  it.each([
    ["![](/image(1).png)", '<img src="/image(1).png" alt="">'],
    ["![](image[1].png)", '<img src="image%5B1%5D.png" alt="">'],
    ["![](/a%20(1).png)", '<img src="/a%20(1).png" alt="">'],
    ["![]({props.list[0]})", '<img src="%7Bprops.list%5B0%5D%7D" alt="">'],
    ["![]({props.fn()})", '<img src="%7Bprops.fn()%7D" alt="">'],
    ["![](</{props.list[0]}.png>)", '<img src="/%7Bprops.list%5B0%5D%7D.png" alt="">'],
  ])("%s is not wrapped, so the source is kept as it is", async (input, expected) => {
    expect(String(await processMd(input))).toBe(`<p>${expected}</p>`);
  });

  // ******************************************
  it.each([
    ["![]([/image(1).png])", "/image(1).png"],
    ["![]((/image(1).png))", "/image(1).png"],
    ["![]((/image[1].png))", "/image[1].png"],
  ])("%s is wrapped, so it is autolinked", async (input, src) => {
    expect(String(await processMd(input))).toBe(
      `<p><a href="${src}" target="_blank"><img src="${src}" alt=""></a></p>`,
    );
  });

  // ******************************************
  it("works for the videos and html elements as well", async () => {
    expect(String(await processMd("![](/video(1).mp4)"))).toBe(
      '<video><source src="/video(1).mp4" type="video/mp4"></video>',
    );
    expect(String(await processHtml('<img src="/image(1).png">'))).toBe(
      '<img src="/image(1).png">',
    );
  });

  // ******************************************
  it("a malformed URI does not stop the process", async () => {
    expect(String(await processMd("![](/%E0.png)"))).toBe('<p><img src="/%E0.png" alt=""></p>');
    expect(parseSrcDirective("[/%E0.png]")).toEqual({
      src: "/%E0.png",
      isValidAutolink: true,
      wrapper: "bracket",
    });
  });
});

describe("the greater operator in the title", () => {
  // ******************************************
  it.each([
    ["title", ["title"]],
    ["title > .cls", ["title", ".cls"]],
    ["> .cls", ["", ".cls"]],
    ["a > b > c", ["a", "b", "c"]],
    ["{a > b}", ["{a > b}"]],
    ["{a >= b} > .cls", ["{a >= b}", ".cls"]],
    ["{a > b} {c > d} > .cls", ["{a > b} {c > d}", ".cls"]],
    ["{a} > .cls {b}", ["{a}", ".cls {b}"]],
    // the curly braces are not matched
    ["{a > .cls", ["{a", ".cls"]],
    ["a} > .cls", ["a}", ".cls"]],
    ["a > .cls}", ["a", ".cls}"]],
  ])("%j", (title, expected) => {
    expect(splitTitle(title)).toEqual(expected);
  });

  // ******************************************
  it("does not split an expression", async () => {
    const input = `![](image.png "{n > 3 ? 1 : 2} > .cls 300x200")`;

    expect(String(await processMd(input))).toBe(
      `<p><img src="image.png" alt="" title="{n > 3 ? 1 : 2}" class="cls" width="300" height="200"></p>`,
    );
  });
});
