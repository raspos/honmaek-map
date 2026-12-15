import { useMemo, useRef, useState } from "react";
import { ArrowRightLeft, Download } from "lucide-react";
import { toPng } from "html-to-image";
import type { Person, Source } from "../types";
import { type FamilyGraph, shortestPath } from "../graphAnalysis";
import { isPastMarriage } from "../relations";
import { RelationSources } from "./RelationSources";

interface PathFinderProps {
  graph: FamilyGraph;
  persons: Person[];
  sources: Source[];
  scopeText: string;
  start: string;
  end: string;
  selectPair: (start: string, end: string) => void;
}

export function PathFinder({
  graph, persons, sources, scopeText, start, end, selectPair,
}: PathFinderProps) {
  const resultRef = useRef<HTMLDivElement>(null);
  const [exportFailed, setExportFailed] = useState(false);
  const people = useMemo(() => new Map(persons.map(p => [p.id, p])), [persons]);
  const options = [...graph.values()].map(({ family }) => (
    <option key={family.id} value={family.id}>
      {family.name}{family.founder && ` · ${family.founder}`}
    </option>
  ));
  const path = shortestPath(graph, start, end);
  const from = graph.get(start)?.family.name;
  const to = graph.get(end)?.family.name;
  const selectStyle = "block w-full min-h-11 mt-1.5 px-3 py-2 text-base sm:text-sm font-medium text-[#191d34] bg-white rounded-xl border border-[#d5d8e4] hover:border-[#5947db] cursor-pointer";

  async function exportPath() {
    if (!resultRef.current) return;
    setExportFailed(false);
    try {
      const link = document.createElement("a");
      link.href = await toPng(resultRef.current, { backgroundColor: "#ffffff" });
      link.download = `가문경로_${from}_${to}.png`;
      link.click();
    } catch {
      setExportFailed(true);
    }
  }

  return (
    <section id="path-selection" className="min-w-0 scroll-mt-44 px-4 py-5 sm:px-6 sm:py-6" tabIndex={-1} aria-label="가문 간 최단경로">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-lg font-bold tracking-tight">두 가문은 어떻게 이어져 있을까?</h3>
        {path && path.length > 1 && (
          <button onClick={exportPath} className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#5947db] hover:underline">
            <Download className="size-4" aria-hidden="true" />
            경로 PNG 저장
          </button>
        )}
      </div>
      {exportFailed && <p role="alert" className="text-sm font-medium">이미지를 저장하지 못했습니다. 다시 시도해 주세요.</p>}

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end sm:gap-4">
        <label className="block min-w-0 text-[13px] font-semibold text-[#555a70]">
          출발 가문
          <select value={start} className={selectStyle} onChange={e => selectPair(e.target.value, end)}>
            {options}
          </select>
        </label>
        <button aria-label="출발 가문과 도착 가문 바꾸기" title="출발·도착 바꾸기"
          onClick={() => selectPair(end, start)}
          className="col-start-2 row-span-2 row-start-1 grid size-11 place-items-center rounded-xl border border-[#e3e6ef] text-[#5947db] hover:bg-[#f6f7fb] sm:row-span-1">
          <ArrowRightLeft className="size-[18px] rotate-90 sm:rotate-0" aria-hidden="true" />
        </button>
        <label className="block min-w-0 text-[13px] font-semibold text-[#555a70]">
          도착 가문
          <select value={end} className={selectStyle} onChange={e => selectPair(start, e.target.value)}>
            {options}
          </select>
        </label>
      </div>

      <div ref={resultRef} className="mt-5 bg-white">
        <div role="status" className="rounded-xl bg-[#f6f7fb] p-4 text-sm leading-relaxed sm:px-5">
          {start === end ? (
            <p>서로 다른 두 가문을 골라 주세요.</p>
          ) : !path ? (
            <p>
              <strong>{from} ↔ {to}</strong> 사이를 잇는 경로를 찾지 못했습니다.
              혼인 범위나 혈연 포함 여부를 바꿔 보세요. 수록된 기록이 부족할 수도 있습니다.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <strong className="text-xl font-bold tracking-tight text-[#5947db] sm:text-2xl">최소 {path.length - 1}단계</strong>
              <div className="min-w-0 flex-auto">
                <p className="text-base font-semibold">{from} ↔ {to}</p>
                <p className="mt-0.5 text-[#555a70]">
                  경유 가문 {path.length - 2}개
                  {path.length > 2 && ` · ${path.slice(1, -1).map(id => graph.get(id)!.family.name).join(" → ")}`}
                </p>
              </div>
            </div>
          )}
          <p className="mt-2 text-[13px] text-[#60657a]">{scopeText}</p>
        </div>

        {path && path.length > 1 && (
          <ol className="mt-5" aria-label="최단경로의 단계별 관계">
            {path.slice(1).map((id, index) => {
              const previous = path[index];
              const node = graph.get(previous)!;
              const records = node.neighbors.get(id)!;
              return (
                <li key={id} className="relative pb-6 pl-10 last:pb-1 before:absolute before:inset-y-0 before:left-3.5 before:w-px before:bg-[#e3e6ef] last:before:hidden">
                  <h4 className="flex min-h-7 items-center text-[15px] font-bold tracking-tight sm:text-base">
                    <span className="absolute top-0 left-0 grid size-7 place-items-center rounded-full bg-[#5947db] text-[13px] font-semibold text-white">{index + 1}</span>
                    {node.family.name} → {graph.get(id)!.family.name}
                  </h4>
                  <div className="mt-1 divide-y divide-[#e3e6ef]">
                    {records.map(record => {
                      const forward = record.fam_from === previous;
                      const first = people.get(forward ? record.from_id : record.to_id);
                      const second = people.get(forward ? record.to_id : record.from_id);
                      const kind = record.type === "BLOOD" ? "혈연"
                        : isPastMarriage(record) ? "과거 혼인" : "혼인 · 종료 기록 없음";
                      return (
                        <div key={record.id} className="space-y-1.5 py-2 text-sm leading-relaxed text-[#555a70] [&_a]:text-[#5947db]">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <strong className="font-semibold text-[#191d34]">
                              {first && second ? `${first.name} ↔ ${second.name}` : record.label}
                            </strong>
                            <span className="text-[13px] font-medium">
                              {kind}
                              {record.type === "MARRIAGE" && record.start_year && ` · ${record.start_year}년`}
                              {record.type === "MARRIAGE" && record.end_year && ` ~ ${record.end_year}년`}
                            </span>
                          </div>
                          {record.desc && <p>{record.desc}</p>}
                          <RelationSources relation={record} sources={sources} />
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
