import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, ArrowDownUp, ChevronRight, CircleHelp, List, Network, SlidersHorizontal, X } from "lucide-react";
import type { Family, Person, Relation, Source } from "../types";
import { isPastMarriage, matchesMarriage, withOriginals, type MarriageScope, type Summary } from "../relations";
import { currentPage, savePage } from "../navigation";
import { level, tally } from "../mapLayout";
import { SourceList, RelationSources } from "./RelationSources";
import { MarriageMap } from "./MarriageMap";
import { KPICards } from "./KPICards";

interface Props {
  families: Family[];
  persons: Person[];
  relations: Relation[];
  sources: Source[];
  stats: Summary;
  selectedFamily?: string;
  openFamily: (id:string)=>void;
}

export function NetworkView({families, persons, relations, sources, stats, selectedFamily, openFamily}: Props) {
  const [initial] = useState(() => {
    const params = currentPage().searchParams;
    const requested = params.get("scope");
    const scope: MarriageScope = requested === "current" || requested === "past" ? requested : "all";
    const eligible = params.get("original") === "1" ? withOriginals(relations,sources,2) : relations;
    const isolated = selectedFamily && !eligible.some(r=>matchesMarriage(r,scope) && [r.fam_from,r.fam_to].includes(selectedFamily));
    return {scope, original:params.get("original")==="1", allFamilies:params.get("isolated")==="1" || Boolean(isolated),
      lines:params.get("lines")!=="0", selection:selectedFamily || params.get("edge") || undefined};
  });
  const [scope,setScope] = useState<MarriageScope>(initial.scope);
  const [original,setOriginal] = useState(initial.original);
  const [allFamilies,setAllFamilies] = useState(initial.allFamilies);
  const [lines,setLines] = useState(initial.lines);
  const [selection,setSelection] = useState(initial.selection);
  const [hover,preview] = useState<string>();
  const [showRecords,setShowRecords] = useState(false);
  const [alpha,setAlpha] = useState(false);
  const [mobileList,setMobileList] = useState(false);
  const [popup,setPopup] = useState<"filters"|"info"|null>(null);
  const panel=useRef<HTMLElement>(null);
  const [parents,setParents]=useState<string[]>([]);
  const listScroll=useRef(0);
  const names=useMemo(()=>new Map(persons.map(p=>[p.id,p.name])),[persons]);
  const all=useMemo(()=> (original?withOriginals(relations,sources,2):relations).filter(r=>matchesMarriage(r)),[original,relations,sources]);
  const records=useMemo(()=>all.filter(r=>matchesMarriage(r,scope)),[all,scope]);
  const counts=useMemo(()=>tally(records),[records]);
  const visible=useMemo(()=>families.filter(f=>allFamilies||counts.has(f.id)),[allFamilies,families,counts]);
  const sorted=useMemo(()=>[...visible].sort((a,b)=>
    (alpha ? 0 : (counts.get(b.id)??0)-(counts.get(a.id)??0)) || a.name.localeCompare(b.name,"ko")),[visible,counts,alpha]);
  const maxCount=Math.max(1,...counts.values());
  const family=visible.find(f=>f.id===selection);
  const edge=records.find(r=>r.id===selection);
  const active=family?.id??edge?.id;
  const partners=family ? records.filter(r=>[r.fam_from,r.fam_to].includes(family.id)) : [];
  const past=all.filter(isPastMarriage).length;
  const scopes=[["all","전체 혼인",all.length],["current","종료 기록 없음",all.length-past],["past","과거 혼인",past]] as const;
  const filterCount=Number(original)+Number(allFamilies)+Number(!lines);

  function pick(id?: string) {
    if(active && id && active!==id)setParents(previous=>[...previous,active]);
    if(!active && id)listScroll.current=panel.current?.scrollTop??0;
    if(!id) setParents([]);
    preview(undefined);setSelection(id);setPopup(null);
  }
  function overview(){ pick();setMobileList(false); }
  function reset(){ overview();setScope("all");setOriginal(false);setAllFamilies(false);setLines(true); }
  useEffect(()=>{
    if(panel.current)panel.current.scrollTop=active?0:listScroll.current;
  },[active]);
  useEffect(()=>{
    const dismiss=(e:PointerEvent)=>{ if(!(e.target as HTMLElement).closest("[data-popup]"))setPopup(null); };
    const key=(e:KeyboardEvent)=>{
      if(e.key!=="Escape"||e.defaultPrevented||document.querySelector(".diagram.expanded") || (e.target as HTMLElement).matches("input"))return;
      if(popup)setPopup(null);
      else if(active){setParents([]);setSelection(undefined);preview(undefined);}
    };
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",key);
    return ()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",key);};
  },[popup,active]);
  useEffect(()=>{
    const url=currentPage();
    const params=url.searchParams;
    if(params.has("tab") && params.get("tab")!=="network")return;
    for(const name of ["family","edge","scope","isolated","lines","original"])params.delete(name);
    if(active || original || allFamilies || scope!=="all" || !lines){
      params.set("tab","network");
      if(family)params.set("family",family.id);
      if(edge)params.set("edge",edge.id);
      if(original)params.set("original","1");
      if(allFamilies)params.set("isolated","1");
      if(!lines)params.set("lines","0");
      if(scope!=="all")params.set("scope",scope);
    }
    savePage(url);
  },[scope,original,allFamilies,lines,active,family,edge]);

  function pair(m:Relation){return names.get(m.from_id)+" · "+names.get(m.to_id);}
  function timing(m:Relation){
    return [m.start_year && m.start_year+"년 혼인", m.end_year ? m.end_year+"년 종료" : isPastMarriage(m)?"과거 혼인":"종료 기록 없음"].filter(Boolean).join(" · ");
  }
  function marriageRow(m:Relation) {
    const reverse=m.fam_to===family?.id;
    const a=visible.find(f=>f.id===m.fam_from), b=visible.find(f=>f.id===m.fam_to);
    return <button key={m.id} className="record-row" onClick={()=>pick(m.id)}
      onMouseEnter={()=>preview(m.id)} onMouseLeave={()=>preview(undefined)}>
      <span><small>{family ? (reverse ? a : b)?.name : a?.name+" · "+b?.name}</small>
        <b>{pair(m)}</b><em>{timing(m)}</em></span><ChevronRight size={16}/>
    </button>;
  }
  return <div className="atlas">
    <div className="atlas-title">
      <div className="title-block" data-popup>
        <h1>가문 연결망</h1>
        <button className="icon-action" aria-label="지도 읽는 법" aria-expanded={popup==="info"}
          onClick={()=>setPopup(popup==="info"?null:"info")}><CircleHelp/></button>
        {popup==="info" && <div className="flyout guide">
          <b>지도 읽는 법</b>
          <p>원은 가문, 선은 두 가문 사이의 혼인입니다. 원이 클수록 선택한 범위의 혼인 기록이 많습니다.</p>
          <p>가문을 누르면 직접 연결된 상대를, 선을 누르면 당사자와 근거 자료를 볼 수 있습니다.</p>
          <p>종료 기록이 없어도 현재 혼인이 유지된다는 뜻은 아닙니다. 인물 수는 가계별 중복을 포함합니다.</p>
          <p>전체 혼인 {stats.marriages}건 중 {stats.withSources}건에 원문이 있고, {stats.withTwoSources}건은 출처가 2곳 이상입니다.</p>
        </div>}
      </div>
      <KPICards stats={stats}/>
      <button className="mobile-switch" onClick={()=>{if(active)pick();setMobileList(!mobileList);}}>
        {mobileList ? <><Network/>지도</>:<><List/>목록</>}
      </button>
    </div>
    <div className={"map-workbench"+(mobileList?" is-list":"")+(active?" has-selection":"")}>
      <section className="map-card" aria-label="가문 간 혼인 지도">
        <div className="map-toolbar">
          <div role="group" aria-label="혼인 범위" className="segments">
            {scopes.map(([id,label,n])=><button key={id} aria-pressed={scope===id} onClick={()=>{setScope(id);pick();listScroll.current=0;if(panel.current)panel.current.scrollTop=0;}}>
              {label} <span>{n}</span>
            </button>)}
          </div>
          <div className="filters" data-popup>
            <button className="filter-button" aria-label="지도 필터" aria-expanded={popup==="filters"}
              onClick={()=>setPopup(popup==="filters"?null:"filters")}><SlidersHorizontal/><span>필터</span>{filterCount>0 && <b>{filterCount}</b>}</button>
            {popup==="filters" && <div className="flyout filter-popup">
              <div><b>지도 필터</b><button onClick={reset}>초기화</button></div>
              <label>출처 2곳 이상<input type="checkbox" checked={original} onChange={e=>{pick();setOriginal(e.target.checked);setPopup("filters");}}/></label>
              <label>연결 없는 가문 포함<input type="checkbox" checked={allFamilies} onChange={e=>{pick();setAllFamilies(e.target.checked);setPopup("filters");}}/></label>
              <label>혼맥선 표시<input type="checkbox" checked={lines} onChange={e=>setLines(e.target.checked)}/></label>
              <button className="filter-done" onClick={()=>setPopup(null)}>가문 {visible.length}개 · 혼인 {records.length}건 보기</button>
            </div>}
          </div>
        </div>
        <MarriageMap families={visible} records={records} lines={lines} selected={active} hover={hover} pick={pick} preview={preview} reset={reset}/>
      </section>
      <aside className="inspector" aria-label="가문과 혼인 상세 정보" ref={panel} onMouseLeave={()=>preview(undefined)}>
        {!active ? <>
          <div className="inspector-head">
            <div className="side-tabs" role="group" aria-label="목록 구분">
              <button aria-pressed={!showRecords} onClick={()=>{setShowRecords(false);panel.current!.scrollTop=0;}}>가문 <span>{visible.length}</span></button>
              <button aria-pressed={showRecords} onClick={()=>{setShowRecords(true);panel.current!.scrollTop=0;}}>혼인 <span>{records.length}</span></button>
            </div>
            <div className="list-caption"><span>{showRecords?"혼인 당사자":"가문별 혼인 건수"}</span>
              {!showRecords && <button aria-label="가문 정렬 순서 변경" onClick={()=>{setAlpha(!alpha);panel.current!.scrollTop=0;}}>{alpha?"가나다순":"혼인 많은 순"}<ArrowDownUp size={13}/></button>}
            </div>
          </div>
          {!showRecords ? sorted.map(f=>{
            const n=counts.get(f.id)??0;
            return <button key={f.id} className={"family-row"+(hover===f.id?" hovered":"")} onClick={()=>pick(f.id)}
              onMouseEnter={()=>preview(f.id)} onMouseLeave={()=>preview(undefined)} onFocus={()=>preview(f.id)} onBlur={()=>preview(undefined)}>
              <i className={"dot tier-"+level(n)}/><span>{f.name.split("(")[0]}</span>
              <span className="count-bar"><i className={"tier-"+level(n)} style={{width:100*n/maxCount+"%"}}/></span>
              <strong>{n}<small>건</small></strong><ChevronRight size={15}/>
            </button>;
          }) : records.map(marriageRow)}
        </> : <>
          <div className="inspector-head detail-head">
            <button onClick={()=>{preview(undefined);setSelection(parents.at(-1));setParents(parents.slice(0,-1));}}><ArrowLeft size={16}/>{parents.length?"이전 기록":"목록"}</button>
            <button className="icon-action" onClick={overview} aria-label="상세 정보 닫기"><X/></button>
          </div>
          {family && <>
            <div className="profile">
              <small>기준 인물 · {family.founder}</small><h2>{family.name}</h2>
              <p>{family.history_summary}</p>
              <details><summary>가문 정보와 출처</summary>
                {family.related_groups.length>0 && <p>관련 기업 · {family.related_groups.join(", ")}</p>}
                {family.major_spinoffs.length>0 && <p>계열 분리 · {family.major_spinoffs.join(", ")}</p>}
                <SourceList sourceIds={family.source_ids} sources={sources}/>
              </details>
              <button className="open-tree" onClick={()=>openFamily(family.id)}>가계도 보기 <ArrowUpRight size={16}/></button>
            </div>
            <h3 className="partner-title">연결된 혼인 {partners.length}건</h3>
            {partners.length?partners.map(marriageRow):<p className="empty-note">이 범위에 수록된 혼인이 없습니다.</p>}
          </>}
          {edge && <div className="profile">
            <small>{timing(edge)}</small><h2>{pair(edge)}</h2><p>{edge.desc||edge.label}</p>
            {[edge.fam_from,edge.fam_to].map(id=><button className="open-tree" key={id} onClick={()=>pick(id)}>
              {visible.find(f=>f.id===id)?.name}<ChevronRight size={16}/></button>)}
            <h3>혼인 기록 출처</h3><RelationSources relation={edge} sources={sources}/>
          </div>}
        </>}
      </aside>
    </div>
  </div>;
}
