import type { Family, Person, CorporateGroup } from "./types/index.ts";

export interface Selection { family?: string; person?: string; group?: string }
interface Catalog { families: Family[]; persons: Person[]; corporateGroups: CorporateGroup[] }
const tabs = ["network", "corporate-match", "chaebol-spinoff", "network-analysis", "genealogy", "methodology"];
const aliases = new Map([["FAM_DAEWOO_PAST", "FAM_DAEWOO"], ["FAM_CHAHOSPITAL", "FAM_CHABIO"]]);

export function canonicalFamily(id: string) { return aliases.get(id) ?? id; }

export function readRoute(search: string, catalog: Catalog) {
  const params = new URLSearchParams(search);
  const tab = params.get("tab") || "network";
  const person = catalog.persons.find(p => p.id === params.get("person"));
  const id = params.get("family") || "";
  const family = catalog.families.find(f => f.id === canonicalFamily(id));
  const group = catalog.corporateGroups.find(g => g.id === params.get("group"));
  return {
    tab: tabs.includes(tab) ? tab : "network",
    family: person?.family_id ?? family?.id,
    person: person?.id,
    group: group?.id,
  };
}

export function pageUrl(href: string, tab: string, selection: Selection) {
  const url = new URL(href);
  for (const key of ["tab", "person", "family", "group", "from", "to", "angle", "blood", "scope", "edge", "isolated", "lines", "metric", "showPast", "original"]) {
    url.searchParams.delete(key);
  }
  if (tab !== "network" || selection.family) url.searchParams.set("tab", tab);
  for (const [key, id] of Object.entries(selection)) {
    if (id) url.searchParams.set(key, id);
  }
  return url;
}

// Local, single-file previews may only change the fragment with the History API.
export function currentPage() {
  const url = new URL(window.location.href);
  if (url.protocol === "file:" && url.hash.startsWith("#?")) {
    url.search = url.hash.slice(1);
    url.hash = "";
  }
  return url;
}

export function savePage(url: URL, replace = true) {
  if (url.protocol === "file:") {
    url.hash = "#" + (url.search || "?tab=network");
    url.search = window.location.search;
  }
  if (url.href !== window.location.href) {
    if (replace) window.history.replaceState(window.history.state, "", url);
    else window.history.pushState(null, "", url);
  }
}
