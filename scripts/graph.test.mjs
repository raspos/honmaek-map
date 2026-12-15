import test from "node:test";
import assert from "node:assert/strict";
import families from "../src/data/families.json" with { type: "json" };
import relations from "../src/data/relations.json" with { type: "json" };
import { buildFamilyGraph, shortestPath, centrality } from "../src/graphAnalysis.ts";

const nodes = ["A", "B", "C", "D"].map(id => ({ id }));
function marriage(a, b, end = null) {
  return {
    id: a + b, type: "MARRIAGE", status: "REVIEW", is_inter_family: true,
    fam_from: a, fam_to: b, end_year: end, label: "혼인",
  };
}

test("경로는 양방향이며 중복 통혼도 한 단계, 세부 기록은 모두 유지", () => {
  const edges = [
    marriage("A", "B", 2009), marriage("B", "A"), marriage("B", "C"),
    marriage("B", "B"), marriage("C", "missing"),
    { ...marriage("A", "C"), type: "SPINOFF" },
    { ...marriage("A", "D"), type: "BLOOD" },
  ];
  const graph = buildFamilyGraph(nodes, edges, "all", true);
  assert.deepEqual(shortestPath(graph, "A", "B"), ["A", "B"]);
  assert.deepEqual(shortestPath(graph, "C", "A"), ["C", "B", "A"]);
  assert.deepEqual(shortestPath(graph, "A", "A"), ["A"]);
  assert.equal(shortestPath(graph, "A", "D"), null);
  assert.equal(shortestPath(graph, "A", "missing"), null);
  assert.equal(graph.get("B").neighbors.size, 2);
  assert.equal(graph.get("A").neighbors.get("B").length, 2);
  const current = buildFamilyGraph(nodes, edges, "current", false);
  assert.deepEqual(current.get("A").neighbors.get("B").map(r => r.id), ["BA"]);
  const past = buildFamilyGraph(nodes, edges, "past", false);
  assert.deepEqual(past.get("A").neighbors.get("B").map(r => r.id), ["AB"]);
  assert.equal(shortestPath(past, "A", "C"), null);
});

test("고립 가문을 포함한 정규화, 같은 가문 쌍의 중복 관계 제외", () => {
  const edges = [marriage("A", "B"), marriage("B", "A", 2000), marriage("B", "C")];
  const graph = buildFamilyGraph(nodes, edges, "all", false);
  const [a, b, , d] = centrality(graph);
  assert.equal(b.degree, 2 / 3);
  assert.equal(b.betweenness, 1 / 3);
  assert.equal(b.closeness, 2 / 3);
  assert.equal(a.closeness, 4 / 9);
  assert.deepEqual(d, { family: nodes[3], degree: 0, closeness: 0, betweenness: 0 });
  assert.equal(centrality(buildFamilyGraph(nodes.slice(0, 2), edges, "all", false))[0].betweenness, 0);
});

test("길이가 같은 여러 최단경로에 매개 중심성 배분", () => {
  const edges = [marriage("A", "B"), marriage("A", "C"), marriage("B", "D"), marriage("C", "D")];
  for (const score of centrality(buildFamilyGraph(nodes, edges, "all", false))) {
    assert.equal(score.betweenness, 1 / 6);
    assert.equal(score.closeness, 3 / 4);
  }
});

test("현대·대우는 직접 혼인, 삼성·대상은 과거 혼인, 삼성·CJ는 혈연으로 직접 연결", () => {
  const all = buildFamilyGraph(families, relations, "all", false);
  const current = buildFamilyGraph(families, relations, "current", false);
  const past = buildFamilyGraph(families, relations, "past", false);
  const withBlood = buildFamilyGraph(families, relations, "all", true);
  assert.deepEqual(shortestPath(all, "FAM_HYUNDAI", "FAM_DAEWOO"), ["FAM_HYUNDAI", "FAM_DAEWOO"]);
  assert.deepEqual(shortestPath(past, "FAM_SAMSUNG", "FAM_DAESANG"), ["FAM_SAMSUNG", "FAM_DAESANG"]);
  assert.equal(current.get("FAM_SAMSUNG").neighbors.has("FAM_DAESANG"), false);
  assert.equal(all.get("FAM_SAMSUNG").neighbors.has("FAM_CJ"), false);
  assert.deepEqual(shortestPath(withBlood, "FAM_SAMSUNG", "FAM_CJ"), ["FAM_SAMSUNG", "FAM_CJ"]);
});
