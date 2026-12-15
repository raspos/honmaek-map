import type { Family, Person, Relation, Source } from "./types/index.ts";

export const FTC_URL = "https://www.korea.kr/briefing/pressReleaseView.do?newsId=156759013";
export const UPDATED = "2026-12-15";
export type MarriageScope = "all" | "current" | "past";

export function isPastMarriage(r: Relation) {
  return r.type === "MARRIAGE" && (r.ended === true || r.end_year != null);
}

export function matchesMarriage(r: Relation, scope: MarriageScope = "all") {
  if (r.type !== "MARRIAGE" || !r.is_inter_family || !r.fam_from || !r.fam_to ||
      r.fam_from === r.fam_to || r.status === "DISPUTED" || r.status === "SEED") return false;
  return scope === "all" || isPastMarriage(r) === (scope === "past");
}

// Only links to specific records can stand as direct evidence.
export function isDirectSource(source: Source) {
  if (source.type === "SEED_NAMU" || !URL.canParse(source.url)) return false;
  const url = new URL(source.url);
  if (url.protocol !== "https:") return false;
  return url.pathname !== "/" || (
    url.searchParams.get("ac") === "article_view" && /^\d+$/.test(url.searchParams.get("entry_id") ?? "")
  );
}

export function withOriginals(relations: Relation[], sources: Source[], minimum = 1) {
  const publishers = new Map(sources.filter(isDirectSource).map(s => [s.id, s.publisher]));
  return relations.filter(r => {
    const outlets = (r.source_ids ?? []).map(id => publishers.get(id)).filter(Boolean);
    return new Set(outlets).size >= minimum;
  });
}

export function summarize(families: Family[], people: Person[], relations: Relation[], sources: Source[]) {
  const marriages = relations.filter(r => matchesMarriage(r));
  return {
    families: families.length,
    people: people.length,
    connected: new Set(marriages.flatMap(r => [r.fam_from, r.fam_to])).size,
    marriages: marriages.length,
    past: marriages.filter(isPastMarriage).length,
    withSources: withOriginals(marriages, sources).length,
    withTwoSources: withOriginals(marriages, sources, 2).length,
    withPeople: new Set(people.map(p => p.family_id)).size,
    blood: relations.filter(r => r.type === "BLOOD" && r.is_inter_family && r.status === "VERIFIED").length,
  };
}

export type Summary = ReturnType<typeof summarize>;
