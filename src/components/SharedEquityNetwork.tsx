import React, { useState, useEffect, useRef, useMemo } from "react";
import cytoscape, { Core, EventObject } from "cytoscape";
import { ChevronRight, ExternalLink, Maximize2, Minus, Plus, Search } from "lucide-react";
import sharedEquityData from "../data/shared_equity.json";
import { CorporateGroup } from "../types";

export interface SharedEquityItem {
  id: string;
  source_group_id: string;
  target_group_id: string;
  source_group_name: string;
  target_group_name: string;
  type: "JOINT_VENTURE" | "SHARE_SWAP" | "EQUITY_STAKE";
  type_label: string;
  joint_entity_name: string;
  equity_ratio: string;
  investment_amount: string;
  established_year: number;
  status: "ACTIVE" | "HISTORICAL";
  purpose: string;
  key_assets: string;
  dart_url: string;
  description: string;
}

function receiptNumber(url: string) {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  const receipt = parsed?.searchParams.get("rcpNo");
  return parsed?.origin === "https://dart.fss.or.kr" && receipt && /^\d{14}$/.test(receipt)
    ? receipt : null;
}

export function EquitySource({ url }: { url: string }) {
  const receipt = receiptNumber(url);
  const release = url.startsWith("https://www.hanwha.co.kr/newsroom/");
  return (
    <div className="text-xs flex flex-wrap items-center gap-x-2">
      <a href={receipt || release ? url : "https://dart.fss.or.kr/"} target="_blank" rel="noreferrer"
        className="inline-flex items-center gap-1 py-2 font-bold min-h-10 text-[#5947db] underline underline-offset-2">
        {receipt ? `DART 접수번호 ${receipt}` : release ? "한화 공식 보도자료" : "DART에서 검색"}
        <ExternalLink className="size-3 shrink-0" aria-hidden />
      </a>
      {!receipt && !release && <span className="text-[#60657a]">개별 공시 미등록</span>}
    </div>
  );
}

interface SharedEquityNetworkProps {
  corporateGroups: CorporateGroup[];
}

export const SharedEquityNetwork: React.FC<SharedEquityNetworkProps> = ({
  corporateGroups,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeId, setActiveId] = useState<string>();
  const detailRef = useRef<HTMLDivElement>(null);

  const equityList = sharedEquityData as SharedEquityItem[];

  // Filtered Items
  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return equityList.filter(item =>
      (selectedType === "ALL" || item.type === selectedType) &&
      [item.joint_entity_name, item.source_group_name, item.target_group_name, item.purpose]
        .some(value => value.toLowerCase().includes(query))
    );
  }, [selectedType, searchQuery, equityList]);

  const activeItem = filteredItems.find(item => item.id === activeId) ?? filteredItems[0];

  function showDetails(id: string) {
    setActiveId(id);
    const panel = detailRef.current;
    if (panel) {
      panel.scrollTop = 0;
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "nearest" });
    }
  }

  // Cytoscape Interactive Graph Rendering
  useEffect(() => {
    if (!containerRef.current || !filteredItems.length) return;

    // Some transactions involve businesses with no separate group profile.
    const names = new Map<string, string>();
    filteredItems.forEach(item => {
      names.set(item.source_group_id, item.source_group_name);
      names.set(item.target_group_id, item.target_group_name);
    });
    const elements: cytoscape.ElementDefinition[] = [];
    names.forEach((name, id) => {
      const group = corporateGroups.find(candidate => candidate.id === id);
      elements.push({ data: {
        id, label: group?.name || name, color: "#191d34", size: 78,
      }});
    });

    // Edges
    filteredItems.forEach((item) => {
      const isJV = item.type === "JOINT_VENTURE";
      elements.push({
        data: {
          id: item.id,
          source: item.source_group_id,
          target: item.target_group_id,
          label: item.type_label,
          edgeType: item.type,
          color: "#a7acc0",
          width: isJV ? 4 : 3,
          style: item.status === "HISTORICAL" ? "dashed" : "solid",
          rawItem: item,
        },
      });
    });

    const cy = cytoscape({
      container: containerRef.current,
      elements: elements,
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            "text-valign": "center",
            "text-halign": "center",
            "text-wrap": "wrap",
            "text-max-width": "90px",
            color: "#ffffff",
            "font-size": "13px",
            "font-weight": 700,
            "background-color": "data(color)",
            width: "data(size)",
            height: "data(size)",
            "border-width": 3,
            "border-color": "#ffffff",
            "text-outline-color": "data(color)",
            "text-outline-width": 2,
          },
        },
        {
          selector: "edge",
          style: {
            width: "data(width)",
            "line-color": "data(color)",
            "line-style": "data(style)" as any,
            "curve-style": "bezier",
            label: "data(label)",
            "font-size": "12px",
            "font-weight": 600,
            color: "#191d34",
            "text-background-color": "#ffffff",
            "text-background-opacity": 0.9,
            "text-background-padding": "3px",
            "text-background-shape": "roundrectangle",
            "text-border-color": "data(color)",
            "text-border-width": 1,
            "text-border-opacity": 0.5,
          } as any,
        },
        {
          selector: "node.selected",
          style: { "background-color": "#5947db", "text-outline-color": "#5947db" },
        },
        {
          selector: "edge.selected",
          style: {
            "line-color": "#5947db",
            "text-border-color": "#5947db",
            color: "#5947db",
            width: 5,
          },
        },
      ],
      layout: {
        name: "cose",
        animate: false,
        idealEdgeLength: 170,
        nodeOverlap: 40,
        componentSpacing: 100,
        nodeRepulsion: 500000,
        edgeElasticity: 100,
        gravity: 80,
      } as any,
    });

    cy.on("tap", "edge", (evt: EventObject) => {
      const edge = evt.target;
      const raw = edge.data("rawItem");
      if (raw) {
        showDetails(raw.id);
      }
    });

    cy.on("tap", "node", (evt: EventObject) => {
      const node = evt.target;
      const nid = node.id();
      const connected = filteredItems.find(
        (it) => it.source_group_id === nid || it.target_group_id === nid
      );
      if (connected) {
        showDetails(connected.id);
      }
    });

    cyRef.current = cy;
    const resize = new ResizeObserver(() => {
      if (!cy.destroyed()) {
        cy.resize();
        cy.fit(undefined, 32);
      }
    });
    resize.observe(containerRef.current);
    return () => {
      resize.disconnect();
      cyRef.current = null;
      cy.destroy();
    };
  }, [filteredItems, corporateGroups]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !activeItem) return;
    cy.elements().removeClass("selected");
    const edge = cy.getElementById(activeItem.id);
    edge.addClass("selected");
    edge.connectedNodes().addClass("selected");
  }, [activeItem, filteredItems, corporateGroups]);

  function zoomBy(factor: number) {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({
      level: cy.zoom() * factor,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  }

  const types = [
    ["ALL", `전체 보기 (${equityList.length})`],
    ["JOINT_VENTURE", "합작법인"],
    ["SHARE_SWAP", "자사주 맞교환"],
    ["EQUITY_STAKE", "지분 출자"],
  ];
  const listRef = useRef<HTMLHeadingElement>(null);

  return (
    <section aria-label="기업 간 지분 거래와 합작 투자" className="min-w-0 px-4 py-5 sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold tracking-tight">기업 간 지분 거래와 합작 투자</h3>
        <p className="text-[13px] font-medium text-[#555a70]">
          수록 {equityList.length}건 · 공시 접수번호 등록 {equityList.filter(item => receiptNumber(item.dart_url)).length}건
        </p>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[#60657a]">
        거래 당시 지분율과 투자 규모를 표시합니다. 이후 지분 변동이나 사업 종료로 현재 상황과 다를 수 있습니다.
      </p>

      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-[#f6f7fb] p-1 sm:flex sm:w-auto" role="group" aria-label="거래 유형">
          {types.map(([type, label]) => (
            <button key={type} onClick={() => setSelectedType(type)} aria-pressed={selectedType === type}
              className="min-h-10 rounded-lg px-3 text-[13px] font-semibold text-[#555a70] hover:text-[#5947db] aria-pressed:bg-white aria-pressed:text-[#5947db] aria-pressed:shadow-sm sm:text-sm">
              {label}
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#60657a]" aria-hidden="true" />
          <input type="search" aria-label="합작사, 그룹명, 사업 목적 검색" placeholder="합작사·그룹명·사업 목적"
            value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
            className="min-h-11 w-full rounded-xl border border-[#d5d8e4] bg-white py-2 pr-3 pl-9 text-base placeholder:text-[#60657a] sm:text-sm" />
        </label>
      </div>

      {!activeItem ? (
        <div role="status" className="rounded-xl bg-[#f6f7fb] p-5 text-center text-sm">
          일치하는 거래 기록이 없습니다.
          <button onClick={() => { setSearchQuery(""); setSelectedType("ALL"); }}
            className="mx-auto block min-h-11 font-semibold text-[#5947db] hover:underline">검색 및 필터 초기화</button>
        </div>
      ) : (
        <>
          <div className="grid min-w-0 grid-cols-1 border-y border-[#e3e6ef] lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
            <div className="flex min-w-0 flex-col py-3 lg:border-r lg:border-[#e3e6ef] lg:pr-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 role="status" className="text-sm font-bold">거래 관계망 {filteredItems.length}건</h4>
                <div role="group" aria-label="관계망 크기 조절"
                  className="flex divide-x divide-[#e3e6ef] rounded-xl border border-[#e3e6ef] [&_button]:grid [&_button]:size-11 [&_button]:place-items-center [&_button:hover]:text-[#5947db]">
                  <button aria-label="거래 관계망 축소" title="축소" onClick={() => zoomBy(0.8)}><Minus className="size-4" /></button>
                  <button aria-label="거래 관계망 확대" title="확대" onClick={() => zoomBy(1.25)}><Plus className="size-4" /></button>
                  <button aria-label="거래 관계망 전체 보기" title="전체 보기" onClick={() => cyRef.current?.fit(undefined, 32)}><Maximize2 className="size-4" /></button>
                </div>
              </div>
              <div ref={containerRef} aria-hidden="true" className="relative my-2 h-[280px] w-full rounded-xl bg-[#f6f7fb] sm:h-[400px] lg:h-[430px]" />
              <p className="text-[13px] leading-relaxed text-[#60657a]">
                보라색은 선택한 거래, 점선은 종료된 거래입니다. 연결선을 누르거나
                <button className="mx-1 min-h-10 font-semibold text-[#5947db] underline underline-offset-2"
                  onClick={() => { listRef.current?.focus({ preventScroll: true }); listRef.current?.scrollIntoView({ block: "start" }); }}>
                  거래 목록
                </button>
                에서 선택하세요.
              </p>
            </div>

            <section id="equity-detail" aria-labelledby="equity-name" ref={detailRef} tabIndex={-1} aria-live="polite"
              className="min-w-0 scroll-mt-44 border-t border-[#e3e6ef] py-5 lg:border-t-0 lg:pl-6">
              <p className="text-[13px] font-semibold text-[#5947db]">
                {activeItem.established_year}년 · {activeItem.type_label}
                {activeItem.status === "HISTORICAL" && " · 종료"}
              </p>
              <h4 id="equity-name" className="mt-1 text-xl font-bold tracking-tight">{activeItem.joint_entity_name}</h4>
              <p className="mt-1 text-sm text-[#555a70]">{activeItem.source_group_name} · {activeItem.target_group_name}</p>
              <dl className="my-4 divide-y divide-[#e3e6ef] border-y border-[#e3e6ef] text-sm leading-relaxed">
                {[
                  ["지분율", activeItem.equity_ratio],
                  ["투자 규모", activeItem.investment_amount],
                  ["사업 목적", activeItem.purpose],
                  ["핵심 자산", activeItem.key_assets],
                ].map(([name, value]) => (
                  <div key={name} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2 py-3">
                    <dt className="text-[#60657a]">{name}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <EquitySource url={activeItem.dart_url} />
            </section>
          </div>

          <h4 ref={listRef} tabIndex={-1} className="mt-5 scroll-mt-44 text-base font-bold">거래 목록 ({filteredItems.length}건)</h4>
          <p className="mt-1 mb-3 text-[13px] text-[#60657a]">항목을 선택하면 상세 정보로 이동합니다. 개별 공시가 없는 거래는 근거를 확인하고 있습니다.</p>
          <ul className="divide-y divide-[#e3e6ef] border-t border-[#e3e6ef]">
            {filteredItems.map(item => {
              const isSelected = activeItem.id === item.id;
              return (
                <li key={item.id}
                  className={`grid min-w-0 items-center gap-x-3 px-3 py-2 lg:grid-cols-[minmax(0,1fr)_14rem] ${isSelected ? "bg-[#f6f7fb]" : ""}`}>
                  <button type="button" aria-pressed={isSelected} aria-controls="equity-detail"
                    aria-label={item.joint_entity_name} onClick={() => showDetails(item.id)}
                    className="group grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2 text-left sm:grid-cols-[5.5rem_minmax(0,1fr)_minmax(6rem,10rem)_auto]">
                    <span className="text-[13px] leading-relaxed text-[#60657a]">
                      {item.established_year}년 <span className="sm:block">{item.type_label}</span>
                    </span>
                    <span className="col-start-1 sm:col-start-2">
                      <strong className="text-sm font-bold group-hover:underline group-aria-pressed:text-[#5947db]">{item.joint_entity_name}</strong>
                      <span className="mt-0.5 block text-[13px] text-[#60657a]">{item.equity_ratio}</span>
                    </span>
                    <span className="col-start-1 text-[13px] font-semibold sm:col-start-3 sm:text-right">{item.investment_amount}</span>
                    <ChevronRight aria-hidden="true" className="col-start-2 row-span-3 row-start-1 size-4 text-[#60657a] group-aria-pressed:text-[#5947db] sm:col-start-4 sm:row-span-1" />
                  </button>
                  <EquitySource url={item.dart_url} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};
