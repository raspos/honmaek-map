import { currentPage, savePage } from "../navigation";
import { useMemo, useState } from "react";
import { type FamilyGraph, centrality } from "../graphAnalysis";

interface NetworkRankingsProps {
  graph: FamilyGraph;
  scopeText: string;
}

const metrics = [
  {
    id: "betweenness",
    title: "매개 중심성",
    description: "다른 두 가문을 잇는 최단경로가 이 가문을 얼마나 자주 거치는지 봅니다. 경로가 여러 개면 해당 경로의 비율을 구하고, 이를 자신을 제외한 모든 가문 쌍에 대해 평균냅니다. 연결되지 않은 쌍은 0으로 셉니다.",
  },
  {
    id: "degree",
    title: "연결 중심성",
    description: "직접 이어진 가문 수를 자신을 제외한 전체 가문 수로 나눕니다.",
  },
  {
    id: "closeness",
    title: "근접 중심성",
    description: "도달할 수 있는 다른 가문까지 평균 몇 단계가 필요한지 구합니다. 그 역수에 다른 가문 중 도달 가능한 가문의 비율을 곱합니다. 고립된 가문은 0점입니다.",
  },
] as const;

export function NetworkRankings({ graph, scopeText }: NetworkRankingsProps) {
  const [metric, setMetric] = useState<typeof metrics[number]["id"]>(() => metrics.find(m => m.id === currentPage().searchParams.get("metric"))?.id ?? "betweenness");
  const [expanded, setExpanded] = useState(false);
  const scores = useMemo(() => centrality(graph), [graph]);
  const degrees = [...graph.values()].map(node => node.neighbors.size);
  const connected = degrees.filter(count => count > 0).length;
  const pairs = degrees.reduce((sum, count) => sum + count, 0) / 2;
  const ranked = scores
    .map(item => ({ family: item.family, score: Number(item[metric].toFixed(4)) }))
    .sort((a, b) => b.score - a.score || a.family.name.localeCompare(b.family.name, "ko"));
  const maxScore = ranked[0]?.score ?? 0;
  const visible = expanded ? ranked : ranked.slice(0, 10);

  return (
    <section className="min-w-0 px-4 py-5 sm:px-6 sm:py-6" aria-label="가문별 중심성 순위">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold tracking-tight">가문별 중심성 순위</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-[#60657a]">{scopeText}</p>
        </div>
        <dl aria-live="polite" className="grid w-full grid-cols-3 divide-x divide-[#e3e6ef] text-center sm:w-auto">
          {[
            ["전체 가문", graph.size],
            ["연결된 가문", connected],
            ["연결된 쌍", pairs],
          ].map(([name, count]) => (
            <div key={name} className="px-1.5 sm:px-5">
              <dt className="text-[13px] text-[#60657a]">{name}</dt>
              <dd className="text-xl font-bold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div role="group" aria-label="중심성 지표" className="mt-4 grid grid-cols-3 border-b border-[#e3e6ef] sm:flex sm:gap-6">
        {metrics.map(item => (
          <button key={item.id} onClick={() => {
            setMetric(item.id);
            const url = currentPage();
            url.searchParams.set("metric", item.id);
            savePage(url);
          }} aria-pressed={metric === item.id}
            className="min-h-11 border-b-2 border-transparent text-[13px] font-semibold text-[#555a70] hover:text-[#5947db] aria-pressed:border-[#5947db] aria-pressed:text-[#5947db] sm:text-sm">
            {item.title}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[13px] leading-relaxed text-[#555a70] sm:text-sm" aria-live="polite">
        {metrics.find(item => item.id === metric)!.description}
      </p>

      {maxScore === 0 ? (
        <p role="status" className="my-5 rounded-xl bg-[#f6f7fb] p-4 text-sm">선택한 범위에서 모든 가문의 점수가 0입니다.</p>
      ) : (
        <>
          <div aria-hidden="true" className="mt-5 flex gap-2 border-b border-[#e3e6ef] pb-2 text-[13px] text-[#60657a] sm:gap-4">
            <span className="w-9">순위</span>
            <span className="flex-1">가문</span>
            <span>점수</span>
          </div>
          <ol id="centrality-list" className="divide-y divide-[#e3e6ef]" aria-label={metrics.find(item => item.id === metric)!.title}>
            {visible.map(({ family, score }) => {
              const rank = ranked.findIndex(item => item.score === score) + 1;
              return (
                <li key={family.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 py-3 text-sm sm:gap-x-4 lg:grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_4.5rem]">
                  <span className={`tabular-nums font-semibold ${rank === 1 ? "text-[#5947db]" : "text-[#60657a]"}`}>{rank}위</span>
                  <strong className="font-semibold">{family.name}</strong>
                  <div className="col-span-2 col-start-2 row-start-2 h-1.5 overflow-hidden rounded-full bg-[#f0f1f6] lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:h-2" aria-hidden="true">
                    <div className="h-full rounded-full bg-[#5947db]" style={{ width: `${score / maxScore * 100}%` }} />
                  </div>
                  <strong className="col-start-3 row-start-1 text-right font-semibold tabular-nums lg:col-start-4">{score.toFixed(4)}</strong>
                  <p className="col-span-2 col-start-2 text-[13px] leading-relaxed text-[#60657a] lg:col-span-3">
                    직접 연결 {graph.get(family.id)!.neighbors.size}개 가문
                    {family.related_groups.length > 0 && ` · ${family.related_groups.join(", ")}`}
                  </p>
                </li>
              );
            })}
          </ol>
          {ranked.length > 10 && (
            <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="centrality-list"
              className="mt-2 min-h-11 w-full rounded-xl border border-[#e3e6ef] text-sm font-semibold text-[#5947db] hover:bg-[#f6f7fb]">
              {expanded ? "상위 10개만 보기" : `전체 ${ranked.length}개 가문 보기`}
            </button>
          )}
        </>
      )}

      <div className="mt-5 space-y-1 text-[13px] leading-relaxed text-[#60657a]">
        <p>
          같은 두 가문 사이의 관계는 여러 건이어도 한 쌍으로 셉니다. 고립된 {graph.size - connected}개 가문도 계산에 포함합니다.
          소수점 넷째 자리까지 점수가 같으면 공동 순위입니다.
        </p>
        <p>수록된 관계의 범위에 따라 순위가 달라집니다. 이 점수만으로 기업의 지배력이나 사회적 영향력을 판단할 수 없습니다.</p>
      </div>
    </section>
  );
}
