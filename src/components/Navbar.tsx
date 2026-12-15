import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Building2, Check, CornerDownLeft, Menu, Search, Share2, UserRound, UsersRound, X } from "lucide-react";
import type { Family, Person, CorporateGroup } from "../types";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  families: Family[];
  persons: Person[];
  corporateGroups: CorporateGroup[];
  onSelectItem: (type: "family" | "person" | "group", id: string) => void;
}

const pages = [
  ["network", "연결망"], ["corporate-match", "기업별 혼맥"], ["chaebol-spinoff", "분화 계보"],
  ["network-analysis", "경로·순위"], ["genealogy", "가계도"], ["methodology", "출처·방법론"],
];

const kind = {
  family: { Icon: UsersRound, name: "가문" }, person: { Icon: UserRound, name: "인물" },
  group: { Icon: Building2, name: "기업" },
};
type Hit = { id: string; type: keyof typeof kind; title: string; description: string; score: number };
const clean = (v: string = "") => v.toLowerCase().replace(/[\s·]/g, "");

function lookup(q: string, { families, persons, corporateGroups }: NavbarProps): Hit[] {
  const term = clean(q);
  if (!term) return [];
  const results: Hit[] = [];
  function add(type: Hit["type"], id: string, title: string, description: string, other: string[]) {
    const value = clean(title);
    const score = value === term ? 0 : value.startsWith(term) ? 1 : value.includes(term) ? 2 :
      other.some(item => clean(item).includes(term)) ? 3 : -1;
    if (score >= 0) results.push({id, type, title, description, score});
  }
  families.forEach(f => add("family", f.id, f.name, f.founder, [f.founder, ...f.key_figures]));
  corporateGroups.forEach(g => add("group", g.id, g.name, g.industry || g.leader || "", g.key_companies));
  persons.forEach(p => add("person", p.id, p.name, [families.find(f => f.id === p.family_id)?.name, p.role].filter(Boolean).join(" · "), [p.company]));
  return results.sort((a,b) => a.score - b.score).slice(0, 14);
}

export function Navbar(props: NavbarProps) {
  const { activeTab, setActiveTab, onSelectItem } = props;
  const [term, changeTerm] = useState("");
  const [mode, setMode] = useState<"menu" | "search" | null>(null);
  const [cursor, setCursor] = useState(0);
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const header = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = lookup(term, props);
  const expanded = mode === "search" && Boolean(term.trim());

  function close() { setMode(null); changeTerm(""); setCursor(0); }
  function openSearch() {
    setMode("search");
    requestAnimationFrame(() => input.current?.focus());
  }
  function choose(hit: Hit) {
    close();
    input.current?.blur();
    onSelectItem(hit.type, hit.id);
  }
  useEffect(() => {
    const onPress = (e: KeyboardEvent) => {
      const editing = e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches("input, textarea, select"));
      if (e.key === "/" && !editing && !e.altKey && !e.metaKey && !e.ctrlKey) {
        e.preventDefault(); openSearch();
      }
      if (e.key === "Escape" && mode) { e.preventDefault(); close(); input.current?.blur(); }
    };
    const away = (e: Event) => { if (!header.current?.contains(e.target as Node)) setMode(null); };
    document.addEventListener("keydown", onPress);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("keydown", onPress);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [mode]);

  useEffect(() => {
    if (expanded) list.current?.children[cursor]?.scrollIntoView({block:"nearest"});
  }, [cursor, expanded]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2500);
    return () => clearTimeout(timer);
  }, [message]);
  const share = async () => {
    close();
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage(window.location.protocol === "file:" ? "이 기기의 파일 주소를 복사했습니다" : "현재 화면 링크를 복사했습니다");
    } catch { setMessage("주소창에서 링크를 복사하세요"); }
  };

  return <header ref={header} className="masthead">
    <div className="page-width mast-content">
      <a className="brand" href="?" aria-label="혼맥의 지도 처음으로">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M7 23 14 8l13 7-6 13L7 23Zm7-15 7 20M7 23l20-8" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/>
          <g fill="currentColor"><circle cx="14" cy="8" r="5"/><circle cx="27" cy="15" r="5.6"/><circle cx="7" cy="23" r="5.6"/><circle cx="21" cy="28" r="4.5"/></g>
        </svg>혼맥의 지도
      </a>
      <nav aria-label="주 메뉴" id="main-menu" className={mode === "menu" ? "is-open" : ""}>
        {pages.map(([id,label]) => <button key={id} aria-current={activeTab === id ? "page" : undefined}
          onClick={() => { close(); if (id !== activeTab) setActiveTab(id); }}>{label}</button>)}
      </nav>
      <div className="mast-tools">
        <button className="icon-action compact-only" aria-label="검색 열기" onClick={openSearch}><Search/></button>
        <div className={"quick-search" + (mode === "search" ? " is-open" : "")}>
          <Search size={17} aria-hidden="true"/>
          <input ref={input} role="combobox" aria-label="인물, 가문, 기업 검색" autoComplete="off"
            aria-autocomplete="list" aria-expanded={expanded} aria-controls="quick-results"
            aria-activedescendant={expanded && results[cursor] ? "hit-" + cursor : undefined}
            placeholder="가문, 인물, 기업 검색" value={term}
            onChange={e => {changeTerm(e.target.value);setCursor(0);setMode("search");}}
            onFocus={() => setMode("search")} onClick={() => setMode("search")}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Tab") { setMode(null); return; }
              if (!results.length) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setCursor(i => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
              }
              if (e.key === "Enter" && results[cursor]) { e.preventDefault(); choose(results[cursor]); }
            }}/>
          {mode === "search" || term ? <button className="icon-action" aria-label="검색 닫기" onClick={() => {close();input.current?.blur();}}><X/></button> : <kbd>/</kbd>}
          {expanded && <div className="search-results" role="listbox" id="quick-results" aria-label="통합 검색 결과" ref={list}>
            {!results.length && <p role="status">검색 결과가 없습니다. 이름을 확인해 주세요.</p>}
            {results.map((hit,i) => {
              const {Icon,name} = kind[hit.type];
              return <button type="button" id={"hit-"+i} key={hit.type+hit.id} role="option" tabIndex={-1}
                aria-selected={i===cursor} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(hit)}>
                <Icon size={17}/><span><b>{hit.title}</b> <small>{name}</small><em>{hit.description}</em></span>
                {i===cursor ? <CornerDownLeft size={16}/> : <ArrowUpRight size={15}/>}
              </button>;
            })}
          </div>}
        </div>
        <button className="share-link" onClick={share} aria-label="현재 화면 링크 복사" title="현재 화면 링크 복사">
          {message.includes("복사했") ? <Check/> : <Share2/>}<span>공유</span>
        </button>
        <span role="status" className="share-result">{message}</span>
        <button className="icon-action compact-only" aria-expanded={mode === "menu"} aria-controls="main-menu"
          aria-label={mode === "menu" ? "메뉴 닫기" : "메뉴 열기"} onClick={() => setMode(mode === "menu" ? null : "menu")}>
          {mode === "menu" ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
  </header>;
}
