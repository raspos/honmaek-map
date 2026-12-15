import { currentPage, savePage } from "../navigation";
import React, { useState, useMemo } from "react";
import {
  ArrowRight,
  ChevronDown,
  Network,
  Users,
  Search,
} from "lucide-react";
import type { Family, Person, CorporateGroup, Relation, Source } from "../types";
import { isPastMarriage, matchesMarriage } from "../relations";
import { RelationSources, SourceList } from "./RelationSources";
import { GroupAssets, LineageButton } from "./PanChaebolLineageView";
import { EquitySource } from "./SharedEquityNetwork";
import sharedEquityData from "../data/shared_equity.json";

interface CorporateMatcherProps {
  corporateGroups: CorporateGroup[];
  families: Family[];
  persons: Person[];
  relations: Relation[];
  sources: Source[];
  selectedGroupId?: string;
  onGroupChange?: (id: string) => void;
  onNavigateToFamily: (familyId: string) => void;
  onNavigateToSpinoff: (familyId: string) => void;
  onNavigateToNetwork: (familyId: string) => void;
}

const quickGroups = [
  { id: "GRP_SAMSUNG", name: "삼성전자" },
  { id: "GRP_HYUNDAI_MOTOR", name: "현대자동차" },
  { id: "GRP_SK", name: "SK하이닉스" },
  { id: "GRP_LG", name: "LG화학" },
  { id: "GRP_LS", name: "LS(LS전선·E1)" },
  { id: "GRP_HANWHA", name: "한화(아워홈)" },
  { id: "GRP_CJ", name: "CJ" },
  { id: "GRP_SHINSEGAE", name: "신세계(이마트)" },
  { id: "GRP_HANJIN", name: "대한항공" },
  { id: "GRP_GS", name: "GS칼텍스" },
  { id: "GRP_HD_HYUNDAI", name: "HD현대" },
  { id: "GRP_MERITZ", name: "메리츠금융" },
  { id: "GRP_SAMPYO", name: "삼표" },
  { id: "GRP_DAESANG", name: "대상" },
  { id: "GRP_YOUNGPOONG", name: "고려아연" },
];

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, "");

export const CorporateMatcher: React.FC<CorporateMatcherProps> = ({
  corporateGroups,
  families,
  sources,
  selectedGroupId,
  onGroupChange,
  relations,
  onNavigateToFamily,
  onNavigateToSpinoff,
  onNavigateToNetwork,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [localId, setLocalId] = useState(selectedGroupId ?? "GRP_SAMSUNG");
  const [includePast, setIncludePast] = useState(() => currentPage().searchParams.get("showPast") !== "0");
  const currentId = onGroupChange ? selectedGroupId : localId;
  function chooseGroup(id: string) {
    setSearchQuery("");
    setHighlight(0);
    if (onGroupChange) onGroupChange(id);
    else setLocalId(id);
    if (!includePast) {
      const url = currentPage();
      url.searchParams.set("showPast", "0");
      savePage(url);
    }
    requestAnimationFrame(() => document.getElementById("corporate-profile")?.focus({preventScroll: true}));
  }

  // Flatten all searchable companies (group names + key_companies)
  const allCompanyItems = useMemo(() => {
    const list: {
      companyName: string;
      group: CorporateGroup;
      isFlagship: boolean;
    }[] = [];

    corporateGroups.forEach((g) => {
      list.push({ companyName: g.name, group: g, isFlagship: true });
      (g.key_companies || []).forEach((c) => {
        if (c !== g.name) {
          list.push({ companyName: c, group: g, isFlagship: false });
        }
      });
    });
    return list;
  }, [corporateGroups]);

  // Filtered dropdown matches
  const searchMatches = useMemo(() => {
    const q = normalize(searchQuery);
    if (!q) return [];
    return allCompanyItems
      .filter(item => normalize(item.companyName).includes(q) ||
        (item.isFlagship && normalize(item.companyName + "그룹").includes(q)))
      .sort((a, b) => Number(normalize(b.companyName) === q) - Number(normalize(a.companyName) === q));
  }, [searchQuery, allCompanyItems]);

  const selectedGroup = useMemo(() => {
    return (
      corporateGroups.find((g) => g.id === currentId) || corporateGroups[0]
    );
  }, [corporateGroups, currentId]);

  const matchedFamily = useMemo(() => {
    if (!selectedGroup) return null;
    return families.find((f) => f.id === selectedGroup.family_id) || null;
  }, [families, selectedGroup]);

  const connectedCorporateInLaws = useMemo(() => {
    if (!matchedFamily) return [];
    return relations.flatMap(marriage => {
      if (!matchesMarriage(marriage, includePast ? "all" : "current")) return [];
      const partnerId = marriage.fam_from === matchedFamily.id
        ? marriage.fam_to
        : marriage.fam_to === matchedFamily.id ? marriage.fam_from : undefined;
      if (!partnerId) return [];
      const partnerFamily = families.find(f => f.id === partnerId);
      if (!partnerFamily) return [];
      const partnerGroups = corporateGroups.filter(g => g.family_id === partnerId);
      return [{ marriage, partnerFamily, partnerGroups }];
    });
  }, [relations, matchedFamily, families, corporateGroups, includePast]);

  // Find shared equity / JVs involving this corporate group
  const groupJVs = useMemo(() => {
    if (!selectedGroup) return [];
    return sharedEquityData.filter(jv =>
      jv.source_group_id === selectedGroup.id || jv.target_group_id === selectedGroup.id
    );
  }, [selectedGroup]);

  return (
    <div className="space-y-4 text-[#191d34] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#5947db]">
      <section aria-label="기업 선택" className="rounded-2xl border border-[#e3e6ef] bg-white p-4 md:px-6 md:py-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_minmax(18rem,25rem)_14rem] lg:items-center">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">기업으로 찾는 가문과 혼맥</h2>
          <div className="relative" onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSearchQuery("");
          }}>
            <Search aria-hidden className="absolute left-3 top-3.5 size-4 text-slate-500" />
            <input
              type="search"
              role="combobox"
              aria-label="그룹 또는 계열사 검색"
              aria-autocomplete="list"
              aria-expanded={searchMatches.length > 0}
              aria-controls={searchMatches.length ? "company-results" : undefined}
              aria-activedescendant={searchMatches[highlight] ? `company-result-${highlight}` : undefined}
              placeholder="기업명 또는 계열사 검색"
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") setSearchQuery("");
                if (!searchMatches.length) return;
                if (event.key === "Enter") chooseGroup(searchMatches[highlight].group.id);
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const step = event.key === "ArrowDown" ? 1 : -1;
                  const next = (highlight + step + searchMatches.length) % searchMatches.length;
                  setHighlight(next);
                  document.getElementById(`company-result-${next}`)?.scrollIntoView({block: "nearest"});
                }
              }}
              value={searchQuery}
              onChange={event => { setSearchQuery(event.target.value); setHighlight(0); }}
              className="h-11 w-full rounded-xl border border-[#d5d9e7] bg-[#f6f7fb] pl-10 pr-3 text-base md:text-sm"
            />
            {searchQuery.trim() && (
              <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-[#e3e6ef] bg-white shadow-lg">
                <p role="status" className="px-4 py-2 text-xs text-slate-600">
                  {searchMatches.length ? `검색 결과 ${searchMatches.length}건` : "일치하는 기업이 없습니다. 다른 이름으로 검색해 보세요."}
                </p>
                {!!searchMatches.length && (
                  <ul id="company-results" role="listbox" aria-label="기업 검색 결과" className="max-h-60 overflow-y-auto">
                    {searchMatches.map((item, index) => (
                      <li key={index} role="option" id={`company-result-${index}`} aria-selected={index === highlight}
                        onMouseDown={event => event.preventDefault()} onClick={() => chooseGroup(item.group.id)}
                        className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm hover:bg-[#f6f7fb] aria-selected:bg-[#efecff]">
                        <span className="font-semibold">{item.companyName}</span>
                        <span className="text-xs text-slate-600">{item.isFlagship ? "기업집단" : item.group.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <label className="relative flex h-11 min-w-0 items-center gap-3 rounded-xl border border-[#d5d9e7] px-3">
            <span className="shrink-0 text-sm text-slate-600">기업집단</span>
            <select className="h-full min-w-0 grow appearance-none truncate bg-transparent pr-6 text-base font-semibold md:text-sm"
              value={selectedGroup?.id} onChange={event => chooseGroup(event.target.value)}>
              {corporateGroups.map(group => <option value={group.id} key={group.id}>{group.name}</option>)}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4 text-slate-600" />
          </label>
        </div>
        <div role="group" aria-label="주요 기업 바로가기" className="mt-3 flex items-center gap-x-1 gap-y-0.5 overflow-x-auto border-t border-[#e3e6ef] pt-2 md:flex-wrap md:overflow-visible">
          {quickGroups.filter(item => corporateGroups.some(g => g.id === item.id)).map(item => (
            <button key={item.id} onClick={() => chooseGroup(item.id)} aria-pressed={selectedGroup?.id === item.id}
              className="min-h-10 shrink-0 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-[#f6f7fb] focus-visible:-outline-offset-2 aria-pressed:bg-[#efecff] aria-pressed:font-bold aria-pressed:text-[#5947db]">
              {item.name}
            </button>
          ))}
        </div>
      </section>

      {/* Main Selected Group Profile & Matching Results */}
      {selectedGroup && !matchedFamily && (
        <p role="status" className="text-sm text-slate-600">{selectedGroup.name}의 가문은 아직 등록되지 않았습니다.</p>
      )}
      {selectedGroup && matchedFamily && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(19rem,1fr)_2.2fr]">
          <aside className="min-w-0 rounded-2xl border border-[#e3e6ef] bg-white p-4 sm:p-5">
            <div aria-live="polite" className="mb-4">
              <h3 id="corporate-profile" tabIndex={-1} className="text-2xl font-bold tracking-tight">
                {selectedGroup.name}{!selectedGroup.name.includes("그룹") && "그룹"}
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#5947db]">{matchedFamily.name}</p>
            </div>
            <GroupAssets group={selectedGroup} />
            {selectedGroup.pan_family && (
              <p className="mt-3 text-sm text-slate-600">
                분가 전 가문 · {selectedGroup.pan_family} {selectedGroup.branch_origin}
              </p>
            )}
            <dl className="my-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm [&_dd]:text-right [&_dd]:font-medium [&_dt]:text-slate-600">
            <dt>가문 창업주</dt>
            <dd className="font-bold">{matchedFamily.founder}</dd>
            {selectedGroup.founding_year > 0 && (
              <><dt>기업 설립·분리 연도</dt><dd>{selectedGroup.founding_year}년</dd></>
            )}
            {selectedGroup.leader && (
              <><dt>경영인</dt><dd>{selectedGroup.leader}</dd></>
            )}
            {selectedGroup.industry && (
              <><dt>주력 업종</dt><dd>{selectedGroup.industry}</dd></>
            )}
            {matchedFamily.origin_region && (
              <><dt>가문 연고지</dt><dd>{matchedFamily.origin_region}</dd></>
            )}
            </dl>
            <div className="divide-y divide-[#e3e6ef] border-y border-[#e3e6ef] text-sm [&_summary]:cursor-pointer [&_summary]:py-3 [&_summary]:font-semibold">
              {selectedGroup.key_companies?.length > 0 && (
                <details>
                  <summary>수록 계열사 {selectedGroup.key_companies.length}곳</summary>
                  <p className="pb-3 leading-6 text-slate-600">{selectedGroup.key_companies.join(" · ")}</p>
                </details>
              )}
              <details className="open:pb-3">
                <summary>가문 참고 자료</summary>
                <SourceList sourceIds={matchedFamily.source_ids} sources={sources} />
              </details>
            </div>
            <div className="mt-4 grid gap-2">
              <button onClick={() => onNavigateToFamily(matchedFamily.id)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#5947db] px-3 py-2 text-sm font-semibold text-white hover:bg-[#4535b6]">
                <Users aria-hidden className="size-4 shrink-0" />
                {matchedFamily.name} 상세 가계도 보기
              </button>
              <LineageButton group={selectedGroup} onSelect={onNavigateToSpinoff} />
              <button onClick={() => onNavigateToNetwork(matchedFamily.id)}
                className="flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#5947db] hover:bg-[#f6f7fb]">
                <Network aria-hidden className="size-4" />
                혼맥 지도에서 보기
              </button>
            </div>
          </aside>
          <div className="min-w-0 space-y-4">
            <section className="rounded-2xl border border-[#e3e6ef] bg-white px-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-[#e3e6ef] py-3">
                <h3 aria-live="polite" className="text-lg font-bold tracking-tight">
                  가문 간 혼인 기록 <span className="text-[#5947db]">{connectedCorporateInLaws.length}건</span>
                </h3>
                <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={includePast} className="size-4 accent-[#5947db]"
                    onChange={event => {
                      const checked = event.target.checked;
                      setIncludePast(checked);
                      const url = currentPage();
                      url.searchParams.set("showPast", checked ? "1" : "0");
                      savePage(url);
                    }} />
                  과거 혼인 포함
                </label>
              </div>

              {connectedCorporateInLaws.length === 0 ? (
                <div className="text-center py-8 text-slate-600 text-sm">
                  {includePast ? "등록된 가문 간 혼인 기록이 없습니다." : "과거 혼인을 제외하면 표시할 기록이 없습니다."}
                </div>
              ) : (
                <ul className="divide-y divide-[#e3e6ef]">
                  {connectedCorporateInLaws.map(({marriage, partnerFamily, partnerGroups}) => (
                    <li key={marriage.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <button onClick={() => onNavigateToFamily(partnerFamily.id)}
                          aria-label={`${partnerFamily.name} 가계도 보기`}
                          className="flex min-h-9 items-center gap-1.5 text-base font-bold text-[#5947db] hover:underline">
                          {partnerFamily.name}
                          <ArrowRight aria-hidden className="size-4" />
                        </button>
                        <span className="text-[13px] text-slate-600">
                          {isPastMarriage(marriage) ? "과거 혼인" : "종료 기록 없음"}
                          {marriage.start_year ? ` · ${marriage.start_year}년 혼인` : ""}
                          {marriage.end_year ? ` · ${marriage.end_year}년 종료` : ""}
                        </span>
                      </div>
                      <h4 className="mt-1 text-[15px] font-semibold">{marriage.label}</h4>
                      {marriage.desc && <p className="mt-1 text-sm leading-relaxed text-slate-600">{marriage.desc}</p>}
                      <RelationSources relation={marriage} sources={sources} />
                      {partnerGroups.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px]">
                          <span className="text-slate-600">연결 그룹</span>
                          {partnerGroups.map(group => (
                            <button key={group.id} onClick={() => chooseGroup(group.id)}
                              className="min-h-9 font-semibold underline decoration-[#c3c5d5] underline-offset-4 hover:text-[#5947db]">
                              {group.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-2xl border border-[#e3e6ef] bg-white px-4 sm:px-6">
              <h3 className="border-b border-[#e3e6ef] py-4 text-lg font-bold tracking-tight">
                지분 거래와 합작 투자 <span className="text-[#5947db]">{groupJVs.length}건</span>
              </h3>

              {groupJVs.length === 0 ? (
                <div className="text-center py-6 text-slate-600 text-sm">
                  이 기업집단에 등록된 거래 기록이 없습니다.
                </div>
              ) : (
                <div className="divide-y divide-[#e3e6ef] [&>p]:py-3">
                  <p className="text-sm text-slate-600">거래 당시의 기록입니다. 현재 지분율과 다를 수 있습니다.</p>
                  {groupJVs.map((jv) => (
                    <div
                      key={jv.id}
                      className="space-y-1.5 py-4 text-sm"
                    >
                      <div className="text-[13px] text-slate-600">
                        {jv.established_year}년 · {jv.type_label}
                        {jv.status === "HISTORICAL" && " · 종료"}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{jv.joint_entity_name}</h4>
                      <p className="text-sm text-slate-700">{jv.source_group_name} · {jv.target_group_name}</p>
                      <p className="text-sm text-slate-700">{jv.equity_ratio}</p>
                      <EquitySource url={jv.dart_url} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
