import { test } from "node:test";
import assert from "node:assert/strict";
import families from "../src/data/families.json" with {type:"json"};
import persons from "../src/data/persons.json" with {type:"json"};
import corporateGroups from "../src/data/corporate_groups.json" with {type:"json"};
import relations from "../src/data/relations.json" with {type:"json"};
import sources from "../src/data/sources.json" with {type:"json"};
import { matchesMarriage, summarize, isDirectSource, withOriginals, isPastMarriage } from "../src/relations.ts";
import { readRoute, pageUrl } from "../src/navigation.ts";
import { buildFamilyGraph } from "../src/graphAnalysis.ts";

const catalog = { families, persons, corporateGroups };
const people = new Map(persons.map(p => [p.id, p]));
const references = new Map(sources.map(s => [s.id, s]));
const familyIds = new Set(families.map(f => f.id));
const groupIds = new Set(corporateGroups.map(g => g.id));

test("자료 식별자 중복, 가문 누락, 이전 가문 명칭 재등장 방지", () => {
  for (const list of [families, persons, corporateGroups, relations, sources]) {
    assert.equal(new Set(list.map(item => item.id)).size, list.length);
  }
  for (const item of [...persons, ...corporateGroups]) assert.ok(familyIds.has(item.family_id), item.id);
  for (const id of ["FAM_DAEWOO_PAST", "FAM_CHAHOSPITAL"]) assert.ok(!familyIds.has(id));
  assert.deepEqual(families.filter(f => f.founder === "김우중").map(f => f.founding_year), [1967]);
  assert.equal(families.find(f => f.id === "FAM_CHABIO").founder, "차경섭");
});

test("관계 양쪽의 인물·소속과 종료 연도, 중복 혼인 검사", () => {
  const couples = new Set();
  for (const r of relations) {
    if (r.type === "SPINOFF") {
      assert.ok(groupIds.has(r.from_id) && groupIds.has(r.to_id), r.id);
      continue;
    }
    if (!["BLOOD", "MARRIAGE"].includes(r.type)) continue;
    assert.equal(people.get(r.from_id)?.family_id, r.fam_from, r.id);
    assert.equal(people.get(r.to_id)?.family_id, r.fam_to, r.id);
    if (r.type !== "MARRIAGE") continue;
    const key = [r.from_id, r.to_id].sort().join("/") + "/" + (r.start_year ?? "");
    assert.ok(!couples.has(key), r.id);
    couples.add(key);
    if (r.end_year && r.start_year) assert.ok(r.end_year >= r.start_year, r.id);
    for (const id of [r.from_id, r.to_id]) {
      const person = people.get(id);
      assert.ok(r.label.includes(person.name), r.id);
      if (person.death) assert.ok(r.end_year && r.end_year <= person.death, r.id);
    }
  }
});

test("직접 근거와 참고 자료 구분 및 출처 누락 검사", () => {
  for (const row of [...families, ...relations]) {
    const refs = row.source_ids.map(id => references.get(id));
    assert.ok(refs.every(Boolean), row.id);
    if (row.status === "VERIFIED") {
      assert.ok(new Set(refs.filter(isDirectSource).map(s => s.publisher)).size >= 2, row.id);
    }
  }
  assert.ok(isDirectSource({type:"NEWS", url:"https://www.ilyo.co.kr/?ac=article_view&entry_id=1999"}));
  assert.ok(!isDirectSource({type:"NEWS", url:"https://www.ilyo.co.kr/?utm_source=example"}));
  assert.ok(!isDirectSource({type:"NEWS", url:""}));
  for (const source of sources) {
    const url = new URL(source.url);
    assert.equal(url.protocol, "https:");
    if (url.hostname === "namu.wiki") assert.ok(!isDirectSource(source));
  }
});

test("전체·기간별 지도와 통계, 그래프 간선 수 일치", () => {
  const stats = summarize(families, persons, relations, sources);
  assert.equal(stats.marriages, 61);
  assert.equal(stats.withSources, stats.marriages);
  assert.equal(stats.withTwoSources, 45);
  assert.equal(stats.past, 13);
  for (const scope of ["all", "past", "current"]) {
    const graph = buildFamilyGraph(families, relations, scope, false);
    const edges = [...graph.values()].flatMap(node => [...node.neighbors.values()].flat());
    const matches = relations.filter(r => matchesMarriage(r, scope));
    assert.equal(edges.length, matches.length * 2);
    assert.equal(new Set(edges.map(r => r.id)).size, matches.length);
    if (scope === "all") assert.equal([...graph.values()].filter(n => n.neighbors.size > 0).length, stats.connected);
  }
});

test("기업 자산과 순위의 기준 일치", () => {
  const samsung = corporateGroups.find(g => g.id === "GRP_SAMSUNG");
  assert.equal(samsung.assets_trillion, 695.785);
  const listed = corporateGroups.filter(g => g.ftc_rank).sort((a,b) => a.ftc_rank - b.ftc_rank);
  for (const g of corporateGroups) assert.equal(g.assets_trillion != null, g.ftc_rank != null);
  assert.equal(new Set(listed.map(g => g.ftc_rank)).size, listed.length);
  assert.ok(listed.every((g,i) => !i || g.assets_trillion <= listed[i-1].assets_trillion));
});

test("공유 주소의 이전 가문 ID 복구와 탭별 조건 정리", () => {
  assert.equal(readRoute("?tab=genealogy&family=FAM_DAEWOO_PAST", catalog).family, "FAM_DAEWOO");
  assert.equal(readRoute("?tab=genealogy&family=FAM_CHAHOSPITAL", catalog).family, "FAM_CHABIO");
  const next = pageUrl("https://example.org/?tab=network-analysis&scope=past&from=x&to=y&blood=1&angle=pathfinder", "genealogy", { person: "P_LEE_JAE_HYUN" });
  assert.equal(next.search, "?tab=genealogy&person=P_LEE_JAE_HYUN");
  assert.equal(readRoute(next.search, catalog).family, "FAM_CJ");
  assert.equal(readRoute("?tab=unknown", catalog).tab, "network");
});

test("같은 발행처의 원문 두 건이나 참고 자료를 별개 출처로 세지 않는다", () => {
  const article = { id: "one", publisher: "신문사", type: "NEWS", url: "https://example.org/news/1" };
  const same = { ...article, id: "two", url: "https://example.org/news/2" };
  const hint = { ...article, id: "hint", type: "SEED_NAMU", publisher: "참고" };
  const rows = [{source_ids:["one", "two", "hint"]}];
  assert.equal(withOriginals(rows, [article, same, hint], 2).length, 0);
  assert.equal(withOriginals(rows, [article, {...same, publisher:"다른 신문사"}], 2).length, 1);
});

test("잘못된 인물 연결 재발과 종료 연도 미상인 과거 혼인 누락 방지", () => {
  const byId = new Map(relations.map(r => [r.id, r]));
  for (const id of ["M_DS_SIS", "M_HYUNDAI_DONGA_ILBO", "M_LG_DONGA"]) assert.ok(!byId.has(id));
  const corrected = byId.get("M_HYUNDAI_LS");
  assert.equal(people.get(corrected.to_id).name, "구은희");
  assert.equal(corrected.fam_to, "FAM_LS");
  assert.equal(byId.get("M_LG_KIM_TAE_DONG").fam_to, "FAM_KIM_TAE_DONG");
  assert.equal(isPastMarriage(byId.get("M_POONGSAN_PARK")), true);
  assert.equal(matchesMarriage(byId.get("M_POONGSAN_PARK"), "current"), false);
});
