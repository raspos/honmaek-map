import React, { useState, useMemo } from "react";
import type { Family, Person, Relation, CorporateGroup, Source } from "../types";
import { isPastMarriage, matchesMarriage } from "../relations";
import { RelationSources, SourceList } from "./RelationSources";
import {
  Users,
  HeartHandshake,
  GitBranch,
  Search,
  LayoutGrid,
  ArrowRight,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import structuredData from "../data/structured_genealogies.json";

interface TreeNode {
  id: string;
  name: string;
  birthDeath?: string;
  role: string;
  company?: string;
  generation: number;
  orderLabel?: string;
  spouses?: {
    name: string;
    birthDeath?: string;
    familyOrigin?: string;
  }[];
  interMarriage?: {
    partnerName: string;
  };
  match?: boolean;
  marriage?: Relation;
  children?: TreeNode[];
}

// The editorial tree and the person index have different coverage. Keep
// ancestors of matches so a tree search never changes a person's parent.
function prepareTree(node: TreeNode, query: string, records: Map<string, Relation>): TreeNode | undefined {
  const children = node.children?.flatMap(child => {
    const branch = prepareTree(child, query, records);
    return branch ? [branch] : [];
  });
  const marriage = node.interMarriage
    ? records.get(`${node.name}|${node.interMarriage.partnerName}`)
    : undefined;
  const match = Boolean(query) && [
    node.name, node.role, node.company, marriage?.label,
    ...(node.spouses?.map(person => person.name) ?? []),
  ].some(value => value?.toLowerCase().includes(query));
  if (query && !match && !children?.length) return;
  return { ...node, match, children, marriage };
}

interface GenealogyTreeProps {
  families: Family[];
  persons: Person[];
  corporateGroups: CorporateGroup[];
  relations: Relation[];
  sources: Source[];
  selectedFamilyId: string;
  selectedPersonId?: string;
  onSelectFamily: (id: string) => void;
}

function showRecord(id: string) {
  const record = document.getElementById(id);
  record?.focus({ preventScroll: true });
  record?.scrollIntoView({ block: "start" });
}

const VisualTreeNodeComponent: React.FC<{
  node: TreeNode;
  depth?: number;
}> = ({ node, depth = 0 }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className={depth ? "relative border-l border-[#d4d7e7] pl-3 sm:pl-6" : ""}>
      {depth > 0 && <span aria-hidden className="absolute left-0 top-6 w-3 border-t border-[#d4d7e7] sm:w-6" />}
      <div className={`rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 ${
        node.match ? "border-[#5947db] bg-[#f3f1ff]" :
        depth === 0 ? "border-[#ded9ff] bg-[#f7f6ff]" : "border-[#e3e6ef] bg-white"
      }`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <strong className="text-base">{node.name}</strong>
          {node.orderLabel && <span className="text-[13px] font-medium text-[#5947db]">{node.orderLabel}</span>}
          {node.birthDeath && <span className="text-[13px] tabular-nums text-slate-600">{node.birthDeath}</span>}
          {hasChildren && (
            <button onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded}
              aria-label={`${node.name} 자녀 ${node.children!.length}명 ${isExpanded ? "접기" : "펼치기"}`}
              className="ml-auto flex min-h-9 items-center gap-1 rounded-lg px-1 text-[13px] font-semibold text-[#5947db] hover:bg-[#efecff]">
              {isExpanded ? <ChevronDown aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}
              자녀 {node.children!.length}명 {isExpanded ? "접기" : "펼치기"}
            </button>
          )}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">
          {node.role}
          {node.company && !node.role?.includes(node.company) && <span> · {node.company}</span>}
        </p>
        {node.spouses?.map((sp, index) => (
          <p key={index} className="mt-1 text-[13px] leading-relaxed text-slate-600">
            배우자 기록 · <strong className="font-semibold text-[#191d34]">{sp.name}</strong>
            {sp.birthDeath && ` (${sp.birthDeath})`}{sp.familyOrigin && ` · ${sp.familyOrigin}`}
          </p>
        ))}
        {node.marriage && (
          <button onClick={() => showRecord(node.marriage!.id)}
            className="mt-2 block w-full border-t border-[#e3e6ef] pt-2 text-left text-[13px] leading-relaxed text-slate-700">
            <span className="flex items-center gap-1 font-semibold text-[#5947db]">
              {isPastMarriage(node.marriage) ? "과거 혼인" : "종료 기록 없음"} · 기록과 출처 보기
              <ArrowRight aria-hidden className="size-3.5" />
            </span>
            {node.marriage.label}
          </button>
        )}
      </div>
      {hasChildren && isExpanded && (
        <div className="ml-1 mt-2 space-y-2 sm:ml-3">
          {node.children!.map(child => (
            <VisualTreeNodeComponent key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export const GenealogyTree: React.FC<GenealogyTreeProps> = ({
  families,
  persons,
  relations,
  sources,
  selectedFamilyId,
  selectedPersonId,
  onSelectFamily,
}) => {
  const currentFamily = families.find(f => f.id === selectedFamilyId) || families[0];
  const familyPersons = useMemo(
    () => persons.filter(p => p.family_id === currentFamily.id),
    [persons, currentFamily.id],
  );
  const selectedPerson = familyPersons.find(p => p.id === selectedPersonId);

  // Only curated trees establish a parent/child link. Generation alone is insufficient.
  const trees = structuredData as unknown as Record<string, { root?: TreeNode }>;
  const treeRoot = trees[currentFamily.id]?.root;
  const [viewMode, setViewMode] = useState<"tree" | "cards">(
    treeRoot && !selectedPerson ? "tree" : "cards",
  );
  const [searchQuery, setSearchQuery] = useState(selectedPerson?.name ?? "");
  const [exactPerson, setExactPerson] = useState(selectedPerson);

  // Filter persons by search query for Cards View
  const filteredFamilyPersons = useMemo(() => {
    if (exactPerson) return [exactPerson];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return familyPersons;
    return familyPersons.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        (p.company && p.company.toLowerCase().includes(q)) ||
        (p.main_title && p.main_title.toLowerCase().includes(q))
    );
  }, [familyPersons, searchQuery, exactPerson]);

  const generations = [...new Set(filteredFamilyPersons.map(p => p.gen))]
    .sort((a, b) => a - b)
    .map(gen => ({
      gen,
      label: gen ? `${gen}세대` : "세대 미상",
      list: filteredFamilyPersons.filter(p => p.gen === gen),
    }));

  const interMarriages = useMemo(() => relations.filter(
    r => matchesMarriage(r) && (r.fam_from === currentFamily.id || r.fam_to === currentFamily.id),
  ), [relations, currentFamily.id]);

  const visibleTree = useMemo(() => {
    if (!treeRoot || viewMode !== "tree") return;
    // Only show a marriage callout when this family and both names match
    // a published record. Unlinked tree notes never create additional edges.
    const names = new Map(persons.map(p => [p.id, p.name]));
    const records = new Map<string, Relation>();
    for (const m of interMarriages) {
      const from = names.get(m.from_id);
      const to = names.get(m.to_id);
      if (from && to) records.set(m.fam_from === currentFamily.id ? `${from}|${to}` : `${to}|${from}`, m);
    }
    return prepareTree(treeRoot, searchQuery.trim().toLowerCase(), records);
  }, [treeRoot, viewMode, searchQuery, interMarriages, persons, currentFamily.id]);

  const resetQuery = () => {
    setSearchQuery("");
    setExactPerson(undefined);
  };

  return (
    <div className="space-y-4 text-[#191d34] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#5947db]">
      <section className="rounded-2xl border border-[#e3e6ef] bg-white p-4 sm:px-6 sm:py-5">
        <div className="flex flex-col-reverse justify-between gap-3 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-live="polite">
            <h2 className="text-2xl font-bold tracking-tight">{currentFamily.name}</h2>
            <span className="text-sm text-slate-600">
              기준 인물 · {currentFamily.founder}{currentFamily.founding_year ? ` (${currentFamily.founding_year}년)` : ""}
            </span>
            {interMarriages.length > 0 && (
              <button className="flex min-h-9 items-center gap-1 text-sm font-semibold text-[#5947db] hover:underline"
                onClick={() => showRecord("family-marriages")}>
                가문 간 혼인 {interMarriages.length}건 <ArrowRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
          <label className="relative flex h-11 min-w-0 shrink-0 items-center gap-3 rounded-xl border border-[#d5d9e7] px-3 md:w-80">
            <span className="shrink-0 text-sm text-slate-600">가문 선택</span>
            <select id="tree-family" value={currentFamily.id} onChange={event => onSelectFamily(event.target.value)}
              className="h-full min-w-0 grow appearance-none truncate bg-transparent pr-6 text-base font-semibold md:text-sm">
              {families.map(f => <option key={f.id} value={f.id}>{f.name} ({f.founder})</option>)}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4 text-slate-600" />
          </label>
        </div>
        {currentFamily.history_summary && <p className="mt-2 text-sm leading-relaxed text-slate-600">{currentFamily.history_summary}</p>}
        <SourceList sourceIds={currentFamily.source_ids} sources={sources} />
      </section>

      <div className={interMarriages.length ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(20rem,1fr)]" : ""}>
        <section className="min-w-0 space-y-4 rounded-2xl border border-[#e3e6ef] bg-white p-4 sm:p-5">
          {!treeRoot && familyPersons.length === 0 ? (
            <div role="status" className="text-center py-8 space-y-2">
              <h3 className="text-base font-bold text-slate-800">등록된 가문 구성원이 없습니다.</h3>
              <p className="text-sm text-slate-600">다른 가문을 선택해 인물과 혼인 기록을 찾아보세요.</p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3e6ef] pb-4">
              {treeRoot ? (
                <div role="group" aria-label="가계도 표시 방식" className="flex w-full rounded-xl bg-[#f6f7fb] p-1 text-sm font-semibold text-slate-600 sm:w-auto">
                  <button
                    onClick={() => { setExactPerson(undefined); setViewMode("tree"); }}
                    aria-pressed={viewMode === "tree"}
                    className="min-h-10 grow px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 aria-pressed:bg-white aria-pressed:text-[#5947db] aria-pressed:shadow-sm"
                  >
                    <GitBranch aria-hidden className="size-4 shrink-0" /> 가계도
                  </button>
                  <button
                    onClick={() => setViewMode("cards")}
                    aria-pressed={viewMode === "cards"}
                    className="min-h-10 grow px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 aria-pressed:bg-white aria-pressed:text-[#5947db] aria-pressed:shadow-sm"
                  >
                    <LayoutGrid aria-hidden className="size-4 shrink-0" /> 세대별 인물 {familyPersons.length}명
                  </button>
                </div>
              ) : (
                <p className="text-sm text-slate-600">부모·자녀 계통이 등록되지 않아 세대별로 표시합니다.</p>
              )}
              <div className="relative w-full sm:w-60">
                <Search aria-hidden className="pointer-events-none absolute left-3 top-3.5 size-4 text-slate-500" />
                <input
                  type="search"
                  aria-label={`${currentFamily.name} 인물 검색`}
                  placeholder={viewMode === "tree" ? "가계도에서 인물·배우자 검색" : "이름, 직책, 기업 검색"}
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setExactPerson(undefined);
                  }}
                  className="h-11 w-full rounded-xl border border-[#d5d9e7] bg-white pl-9 pr-3 text-base md:text-sm"
                />
              </div>
            </div>
          )}

          {viewMode === "tree" && treeRoot && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[13px] text-slate-600">
                <p role="status">
                  {searchQuery.trim() ? "일치하는 인물과 그 선대를 표시합니다." : "자녀 수를 눌러 하위 가계도를 접거나 펼치세요."}
                </p>
                {searchQuery && <button className="min-h-9 font-semibold text-[#5947db] hover:underline" onClick={resetQuery}>
                  전체 가계도 보기
                </button>}
              </div>
              {visibleTree ? <VisualTreeNodeComponent key={searchQuery} node={visibleTree} /> : (
                <div role="status" className="py-6 text-center text-sm text-slate-600">
                  <p>가계도에 일치하는 인물이 없습니다.</p>
                  <button className="mt-2 min-h-10 font-semibold text-[#5947db] hover:underline" onClick={() => setViewMode("cards")}>
                    세대별 인물에서 검색하기
                  </button>
                </div>
              )}
            </div>
          )}

          {viewMode === "cards" && familyPersons.length > 0 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 aria-live="polite" className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Users className="size-4 text-[#5947db]" aria-hidden />
                  {searchQuery.trim()
                    ? `검색 결과 ${filteredFamilyPersons.length}명`
                    : `세대별 인물 ${familyPersons.length}명`}
                </h3>
                {searchQuery && (
                  <button onClick={resetQuery}
                    className="min-h-9 text-sm font-semibold text-[#5947db] hover:underline">
                    전체 인물 보기
                  </button>
                )}
              </div>
              {!filteredFamilyPersons.length && <p className="text-sm text-slate-600">검색어와 일치하는 인물이 없습니다.</p>}
              {generations.length > 1 && (
                <nav aria-label="세대별 이동" className="flex flex-wrap gap-2">
                  {generations.map(section => (
                    <button key={section.gen} onClick={() => showRecord(`generation-${section.gen}`)}
                      className="min-h-10 rounded-lg bg-[#f6f7fb] px-3 text-sm font-medium hover:bg-[#efecff] hover:text-[#5947db]">
                      {section.label} · {section.list.length}명
                    </button>
                  ))}
                </nav>
              )}
              {generations.map(gSection => (
                <section key={gSection.gen}>
                  <h4 tabIndex={-1} id={`generation-${gSection.gen}`} className="scroll-mt-44 border-b border-[#e3e6ef] pb-2 text-base font-bold">
                    {gSection.label} <span className="ml-1 text-sm font-medium text-[#5947db]">{gSection.list.length}명</span>
                  </h4>
                  <ul className="grid gap-x-6 sm:grid-cols-2">
                    {gSection.list.map(p => (
                      <li key={p.id} className="border-b border-[#e3e6ef] py-3">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <strong>{p.name}</strong>
                          {p.is_founder && <span className="text-xs font-semibold text-[#5947db]">창업주</span>}
                          <span className="text-xs text-slate-600">
                            {p.birth ? `${p.birth}년 출생` : "출생 연도 미상"}{p.death ? ` · ${p.death}년 사망` : ""}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">{[p.company, p.role].filter(value => value && value !== "-").join(" · ")}</p>
                        {p.main_title && p.main_title !== p.role && <p className="text-sm text-slate-600">{p.main_title}</p>}
                        {p.bio && <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{p.bio}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </section>
        {interMarriages.length > 0 && (
          <aside className="min-w-0 rounded-2xl border border-[#e3e6ef] bg-white px-4 sm:px-5">
            <h3 tabIndex={-1} id="family-marriages" className="flex scroll-mt-44 items-center gap-2 border-b border-[#e3e6ef] py-4 text-lg font-bold tracking-tight">
              <HeartHandshake className="size-5 shrink-0 text-[#5947db]" aria-hidden />
              가문 간 혼인 기록 {interMarriages.length}건
            </h3>
            <div className="divide-y divide-[#e3e6ef]">
              {interMarriages.map((m) => {
                const otherFamId = m.fam_from === currentFamily.id ? m.fam_to : m.fam_from;
                const otherFam = families.find((f) => f.id === otherFamId);
                return (
                  <div
                    key={m.id}
                    id={m.id}
                    tabIndex={-1}
                    className="scroll-mt-44 py-4 text-sm focus:bg-[#f7f6ff]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap-reverse items-center justify-between gap-x-2">
                        <span className="text-[13px] text-slate-600">
                          {isPastMarriage(m) ? "과거 혼인" : "종료 기록 없음"}
                          {m.start_year ? ` · ${m.start_year}년 혼인` : ""}
                          {m.end_year ? ` · ${m.end_year}년 종료` : ""}
                        </span>
                        {otherFam && (
                          <button onClick={() => onSelectFamily(otherFam.id)}
                            className="flex min-h-10 items-center gap-1 font-semibold text-[#5947db] hover:underline">
                            {otherFam.name} 가계도 <ArrowRight className="size-4 shrink-0" aria-hidden />
                          </button>
                        )}
                      </div>
                      <p className="font-bold text-sm text-slate-900">{m.label}</p>
                      {m.desc && <p className="text-slate-700 text-sm leading-relaxed">{m.desc}</p>}
                    </div>
                    <RelationSources relation={m} sources={sources} />
                  </div>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
