import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import families from "../src/data/families.json" with { type: "json" };
import groups from "../src/data/corporate_groups.json" with { type: "json" };

test("공유 주소로 가문·기업 화면과 주요 검색 사례를 렌더링한다", async () => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  try {
    const { default: App } = await server.ssrLoadModule("/src/App.tsx");
    const screen = search => {
      globalThis.window = { location: new URL("https://example.org/" + search) };
      const html = renderToStaticMarkup(createElement(App));
      assert.doesNotMatch(html, /100% 검증|Zero-LLM|undefined조|NaN|가문 구성원 데이터를 불러오는 중/);
      return html;
    };
    assert.match(screen(""), /혼인 61건/);
    assert.match(screen("?tab=network&original=1"), /혼인 45건/);
    assert.match(screen("?tab=network&edge=M_HYUNDAI_LS"), /구은희/);
    assert.match(screen("?tab=network&scope=past&edge=M_POONGSAN_PARK"), /이혼 연도는 확인 중/);
    assert.match(screen("?tab=network&family=FAM_DAEWOO"), /정진희/);
    assert.match(screen("?tab=network&scope=past&edge=M_SAM_DS"), /AKR20090218181300004/);
    assert.match(screen("?tab=network-analysis&from=FAM_SAMSUNG&to=FAM_CJ&blood=1"), /이맹희 ↔ 이재현/);
    assert.match(screen("?tab=network-analysis&angle=centrality"), /매개 중심성/);
    assert.match(screen("?tab=network-analysis&angle=equity"), /아워홈/);
    assert.match(screen("?tab=chaebol-spinoff&family=FAM_SAMSUNG"), /이맹희/);
    assert.match(screen("?tab=methodology"), /databrew.co.kr\/contact/);
    assert.match(screen("?tab=corporate-match&group=GRP_SAMSUNG"), /695.785/);
    for (const {id, name} of groups) {
      const html = screen("?tab=corporate-match&group=" + id);
      assert.ok(html.includes(name), id);
    }
    for (const {id, name} of families) {
      const html = screen("?tab=genealogy&family=" + id);
      assert.ok(html.includes(name), id);
    }
  } finally {
    delete globalThis.window;
    await server.close();
  }
});
