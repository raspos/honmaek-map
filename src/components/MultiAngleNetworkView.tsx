import { withOriginals } from "../relations";
import { canonicalFamily, currentPage, savePage } from "../navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Route, ChartNoAxesColumn, Network } from "lucide-react";
import type { Family, Person, Relation, CorporateGroup, Source } from "../types";
import type { MarriageScope } from "../relations";
import { buildFamilyGraph } from "../graphAnalysis";
import { PathFinder } from "./PathFinder";
import { NetworkRankings } from "./NetworkRankings";
import { SharedEquityNetwork } from "./SharedEquityNetwork";

interface MultiAngleNetworkViewProps {
  families: Family[];
  persons: Person[];
  relations: Relation[];
  corporateGroups: CorporateGroup[];
  sources: Source[];
}

const views = [
  { id: "pathfinder", title: "최단경로 탐색", Icon: Route },
  { id: "centrality", title: "중심성 순위", Icon: ChartNoAxesColumn },
  { id: "equity", title: "지분·합작망", Icon: Network },
] as const;

const scopes = [
  { id: "all", title: "전체 혼인" },
  { id: "current", title: "종료 기록 없음" },
  { id: "past", title: "과거 혼인" },
] as const;

const examples = [
  { title: "삼성에서 현대까지 몇 단계일까?", start: "FAM_SAMSUNG", end: "FAM_HYUNDAI", scope: "all", blood: false },
  { title: "현대와 대우를 잇는 혼인은?", start: "FAM_HYUNDAI", end: "FAM_DAEWOO", scope: "all", blood: false },
  { title: "삼성과 대상의 과거 혼인은?", start: "FAM_SAMSUNG", end: "FAM_DAESANG", scope: "past", blood: false },
  { title: "삼성과 CJ의 혈연은?", start: "FAM_SAMSUNG", end: "FAM_CJ", scope: "all", blood: true },
] as const;

interface Selection {
  view: typeof views[number]["id"];
  scope: MarriageScope;
  original: boolean;
  includeBlood: boolean;
  start: string;
  end: string;
}

function readSelection(families: Family[]): Selection {
  const query = new URLSearchParams(currentPage().search);
  const familyId = (param: string, fallback: string) =>
    families.find(f => f.id === canonicalFamily(query.get(param) ?? ""))?.id ?? fallback;
  return {
    view: views.find(item => item.id === query.get("angle"))?.id ?? "pathfinder",
    scope: scopes.find(item => item.id === query.get("scope"))?.id ?? "all",
    original: query.get("original") === "1",
    includeBlood: query.get("blood") === "1",
    start: familyId("from", "FAM_SAMSUNG"),
    end: familyId("to", "FAM_HANWHA"),
  };
}

export function MultiAngleNetworkView({
  families, persons, relations, corporateGroups, sources,
}: MultiAngleNetworkViewProps) {
  const [selection, setSelection] = useState(() => readSelection(families));
  const { view, scope, includeBlood, original, start, end } = selection;

  useEffect(() => {
    const restore = () => setSelection(readSelection(families));
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [families]);

  function update(change: Partial<Selection>) {
    const next = { ...selection, ...change };
    setSelection(next);
    const url = currentPage();
    if (next.original) url.searchParams.set("original", "1");
    else url.searchParams.delete("original");
    url.searchParams.set("angle", next.view);
    url.searchParams.set("scope", next.scope);
    url.searchParams.set("blood", next.includeBlood ? "1" : "0");
    url.searchParams.set("from", next.start);
    url.searchParams.set("to", next.end);
    savePage(url);
  }

  const graph = useMemo(
    () => buildFamilyGraph(families, original ? withOriginals(relations, sources, 2) : relations, scope, includeBlood),
    [families, relations, scope, includeBlood, original, sources],
  );
  const scopeText = scopes.find(item => item.id === scope)!.title +
    (original ? " · 출처 2곳 이상" : "") + (includeBlood ? " · 가문 간 혈연 포함" : " · 혈연 제외");

  return (
    <div className="min-w-0 text-[#191d34] [overflow-wrap:anywhere] [&_button]:cursor-pointer [&_button]:transition-colors [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#5947db]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">네트워크 분석</h2>
        <div className="grid w-full grid-cols-3 rounded-xl border border-[#e3e6ef] bg-white p-1 sm:w-auto"
          role="group" aria-label="분석 방식">
          {views.map(({ id, title, Icon }) => (
            <button key={id} onClick={() => update({ view: id })} aria-pressed={view === id}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-0.5 text-[13px] font-semibold tracking-tight text-[#555a70] hover:bg-[#f6f7fb] aria-pressed:bg-[#5947db] aria-pressed:text-white sm:px-4 sm:text-sm">
              <Icon className="hidden size-4 sm:block" aria-hidden="true" />
              {title}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#e3e6ef] bg-white">
        {view !== "equity" && (
          <section aria-label="분석 범위" className="border-b border-[#e3e6ef] px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-1">
              <div role="group" aria-label="혼인 범위"
                className="flex w-full items-center justify-between rounded-xl bg-[#f6f7fb] p-1 sm:w-auto">
                {scopes.map(({ id, title }) => (
                  <button key={id} onClick={() => update({ scope: id })} aria-pressed={scope === id}
                    className="min-h-10 grow rounded-lg px-1 text-[13px] font-semibold tracking-tight text-[#555a70] hover:text-[#5947db] aria-pressed:bg-white aria-pressed:text-[#5947db] aria-pressed:shadow-sm sm:px-4 sm:text-sm">
                    {title}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 text-[13px] font-medium sm:gap-x-6 sm:text-sm">
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="checkbox" className="size-4 accent-[#5947db]"
                    checked={includeBlood} onChange={event => update({ includeBlood: event.target.checked })} />
                  가문 간 혈연 포함
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={original} className="size-4 accent-[#5947db]"
                    onChange={event => update({ original: event.target.checked })} />
                  출처 2곳 이상
                </label>
              </div>
            </div>
            <p className="text-[13px] leading-relaxed text-[#60657a] sm:mt-2">
              과거 혼인은 이혼·사별 등 종료 기록이 있는 관계입니다. 종료 기록이 없어도 현재 혼인 중이라고 단정할 수 없습니다.
              {includeBlood && " 혈연은 근거가 있는 가문 간 관계만 포함하며 계열 분리는 제외합니다."}
            </p>
          </section>
        )}

        {view === "pathfinder" && (
          <>
            <PathFinder graph={graph} persons={persons} sources={sources} scopeText={scopeText}
              start={start} end={end} selectPair={(start, end) => update({ start, end })} />
            <section className="border-t border-[#e3e6ef] px-4 py-4 sm:px-6" aria-label="가문과 관계 범위를 함께 선택하는 예시">
              <h3 className="mb-2 font-semibold">다른 경로 살펴보기</h3>
              <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                {examples.filter(item => graph.has(item.start) && graph.has(item.end)).map(item => (
                  <button key={item.title}
                    className="flex min-h-11 items-center justify-between gap-2 border-t border-[#e3e6ef] py-2 text-left text-sm text-[#5947db] hover:underline"
                    onClick={() => {
                      update({ start: item.start, end: item.end, scope: item.scope, includeBlood: item.blood });
                      const panel = document.getElementById("path-selection");
                      panel?.focus({ preventScroll: true });
                      panel?.scrollIntoView({ block: "start" });
                    }}>
                    {item.title}
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
        {view === "centrality" && <NetworkRankings graph={graph} scopeText={scopeText} />}
        {view === "equity" && <SharedEquityNetwork corporateGroups={corporateGroups} />}
      </div>
    </div>
  );
}
