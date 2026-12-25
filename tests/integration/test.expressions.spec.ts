import { describe, it, expect } from "vitest";
import { compile } from "@mdx-js/mdx";

import plugin from "../../src/index.js";

const toJsx = async (source: string) =>
  String(await compile(source, { jsx: true, rehypePlugins: [plugin] }));

describe("reyhpe-image-toolkit, the sources and titles of MdxJsx elements", () => {
  // ******************************************
  it("keeps the source which has parentheses or brackets in it", async () => {
    expect(await toJsx('<img src="/image(1).png" />')).toContain('<img src="/image(1).png" />');
    expect(await toJsx('<img src={"/image[1].png"} />')).toContain(
      '<img src={"/image[1].png"} />',
    );
  });

  // ******************************************
  it("does not split an expression in the title", async () => {
    expect(await toJsx(`<img src="a.png" title="{n > 3} > .cls" />`)).toContain(
      '<img src="a.png" title="{n > 3}" className="cls" />',
    );
  });
});
