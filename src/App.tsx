import { useEffect, useState } from "react";
import { Navbar } from "./components/Navbar";

import { NetworkView } from "./components/NetworkView";
import { CorporateMatcher } from "./components/CorporateMatcher";
import { PanChaebolLineageView } from "./components/PanChaebolLineageView";
import { MultiAngleNetworkView } from "./components/MultiAngleNetworkView";
import { GenealogyTree } from "./components/GenealogyTree";
import { MethodologyView } from "./components/MethodologyView";
import { summarize, UPDATED } from "./relations";
import { readRoute, pageUrl, currentPage, savePage, type Selection } from "./navigation";

import familiesData from "./data/families.json";
import personsData from "./data/persons.json";
import corporateGroupsData from "./data/corporate_groups.json";
import relationsData from "./data/relations.json";
import sourcesData from "./data/sources.json";
import type { Family, Person, CorporateGroup, Relation, Source } from "./types";

const families = familiesData as Family[];
const persons = personsData as Person[];
const corporateGroups = corporateGroupsData as CorporateGroup[];
const relations = relationsData as Relation[];
const sources = sourcesData as Source[];
const catalog = { families, persons, corporateGroups };
const content = { ...catalog, relations, sources };
const stats = summarize(families, persons, relations, sources);
const getRoute = () => readRoute(currentPage().search, catalog);

export function App() {
  const [route, setRoute] = useState(getRoute);
  const [visit, refreshMap] = useState(0);
  const { tab, family, person, group } = route;

  useEffect(() => {
    const restore = () => {setRoute(getRoute());refreshMap(i => i + 1);};
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const go = (next: string, selection: Selection = {}) => {
    const url = pageUrl(currentPage().href, next, selection);
    if (url.href !== window.location.href) {
      savePage(url, false);
      setRoute(getRoute());
    }
    window.scrollTo(0, 0);
  };
  const openFamily = (id: string) => go("genealogy", { family: id });
  const select = (type: "family" | "person" | "group", id: string) => {
    if (type === "group") go("corporate-match", { group: id });
    else if (type === "person") go("genealogy", { person: id });
    else if (tab === "network") { go("network", {family:id}); refreshMap(i => i + 1); }
    else openFamily(id);
  };

  return (
    <div className="app-shell">
      <Navbar {...catalog} activeTab={tab}
        setActiveTab={next => { if (next !== tab) go(next); }}
        onSelectItem={select} />
      <main id="main" className="page-width content-frame">
        {tab === "network" && <>
          <NetworkView key={family ? family+"-"+visit : "overview-"+visit} {...content} stats={stats} selectedFamily={family}
            openFamily={openFamily} />
          <section className="under-map">
            <h2 className="font-bold">경로 탐색</h2>

            <div className="explore-links">
              <a href="?tab=network-analysis&from=FAM_HYUNDAI&to=FAM_DAEWOO&blood=0">현대와 대우를 잇는 혼인</a>
              <a href="?tab=network-analysis&from=FAM_SAMSUNG&to=FAM_CJ&blood=1">삼성과 CJ의 혈연</a>
              <button onClick={() => go("methodology")}>출처와 집계 기준</button>
            </div>
          </section>
        </>}
        {tab === "corporate-match" && (
          <CorporateMatcher key={group} {...content} selectedGroupId={group || "GRP_SAMSUNG"}
            onGroupChange={id => go("corporate-match", { group: id })}
            onNavigateToFamily={openFamily}
            onNavigateToSpinoff={id => go("chaebol-spinoff", { family: id })}
            onNavigateToNetwork={id => go("network", { family: id })} />
        )}
        {tab === "chaebol-spinoff" && (
          <PanChaebolLineageView corporateGroups={corporateGroups} sources={sources} relations={relations}
            selectedFamilyId={family || "FAM_HYUNDAI"}
            onFamilyChange={id => go("chaebol-spinoff", { family: id })}
            onSelectFamily={openFamily} />
        )}
        {tab === "network-analysis" && <MultiAngleNetworkView {...content} />}
        {tab === "genealogy" && (
          <GenealogyTree {...content} key={person ?? family} selectedPersonId={person}
            selectedFamilyId={family || "FAM_HYUNDAI"} onSelectFamily={openFamily} />
        )}
        {tab === "methodology" && <MethodologyView sources={sources} stats={stats} />}
      </main>
      <footer className="end-notes">
        <div className="page-width flex flex-wrap justify-between gap-4">
          <span>혼맥의 지도 · 마지막 수정 {UPDATED}</span>
          <div className="flex gap-4">
            <button onClick={() => go("methodology")} className="hover:underline">출처와 집계 기준</button>
            <a href="https://databrew.co.kr/contact/" className="hover:underline">정정 문의</a>
            <a href="https://databrew.co.kr/privacy/" className="hover:underline">개인정보 처리방침</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
