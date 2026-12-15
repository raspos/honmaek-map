import { test } from "node:test";
import assert from "node:assert/strict";
import { planMap, tally } from "../src/mapLayout.ts";
import { matchesMarriage, withOriginals } from "../src/relations.ts";
import families from "../src/data/families.json" with {type:"json"};
import records from "../src/data/relations.json" with {type:"json"};
import sources from "../src/data/sources.json" with {type:"json"};

const marriages = records.filter(r=>matchesMarriage(r));
const sizes = [[877,417], [1080,610], [546,506], [350,535], [290,370]];

test("지도 크기나 출처 조건을 바꿔도 가문과 혼인 기록이 누락되지 않는다", () => {
  for (const [width,height] of sizes) {
    for (const scope of ["all","past","current"]) {
      for (const list of [marriages, withOriginals(marriages,sources,2)]) {
        const rows = list.filter(r=>matchesMarriage(r,scope));
        const counts = tally(rows);
        const show = families.filter(f=>counts.has(f.id));
        const {nodes,edges} = planMap(show, rows, width,height);
        assert.equal(nodes.length,counts.size);
        assert.equal(edges.length,rows.length);
        for (const n of nodes) {
          assert.ok(n.x>=n.r && n.x+n.r<=width && n.y>=n.r && n.y+n.r<=height,n.id);
          assert.ok(n.label && n.count===counts.get(n.id));
        }
      }
    }
  }
});

test("집중 보기에서는 선택한 가문과 직접 연결된 관계만 표시한다",()=>{
  for (const f of families) {
    const {edges,nodes} = planMap(families,marriages,352,294,f.id);
    const pairs = marriages.filter(m=>[m.fam_from,m.fam_to].includes(f.id));
    assert.equal(edges.length,pairs.length);
    assert.equal(nodes.length,new Set([f.id,...pairs.flatMap(r=>[r.fam_from,r.fam_to])]).size);
  }
  for (const m of marriages) {
    const {edges,nodes} = planMap(families,marriages,850,430,m.id);
    assert.equal(nodes.length,2);
    assert.deepEqual(edges.map(e=>e.record.id),[m.id]);
  }
});

test("기본 지도의 연결선이 당사자가 아닌 가문 기호를 통과하지 않는다", () => {
  const visible = families.filter(f=>tally(marriages).has(f.id));
  for (const [width,height] of sizes) {
    const {nodes,edges}=planMap(visible,marriages,width,height);
    for (const {a,b,record} of edges) {
      const dx=b.x-a.x, dy=b.y-a.y;
      for (const n of nodes) {
        if (n===a || n===b) continue;
        const t=Math.min(1,Math.max(0,((n.x-a.x)*dx+(n.y-a.y)*dy)/(dx*dx+dy*dy)));
        assert.ok(Math.hypot(n.x-a.x-t*dx,n.y-a.y-t*dy)>n.r,record.id+" / "+n.id+" / "+width);
      }
    }
  }
});
