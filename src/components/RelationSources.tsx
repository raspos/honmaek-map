import type { Relation, Source } from "../types";
import { isDirectSource } from "../relations";

type Props = { sources: Source[]; sourceIds?: string[] };

export function SourceList({ sourceIds = [], sources }: Props) {
  const links = sources.filter(s => sourceIds.includes(s.id));
  const direct = links.filter(isDirectSource);
  const hints = links.filter(s => s.type === "SEED_NAMU");
  return (
    <div className="mt-2 space-y-1 text-xs leading-relaxed text-slate-600 font-normal">
      {direct.length ? (
        <ul className="space-y-1">
          {direct.map(s => (
            <li key={s.id}>
              <a href={s.url} className="text-blue-800 underline underline-offset-2 hover:text-blue-950"
                 target="_blank" rel="noreferrer">{s.publisher} · {s.title}</a>
              {s.date && <time className="ml-1 whitespace-nowrap">{s.date}</time>}
            </li>
          ))}
        </ul>
      ) : <span className="text-amber-800">원문 확인 필요</span>}
      {!direct.length && hints.length > 0 && (
        <div className="flex flex-wrap gap-x-2">
          {hints.map(s => (
            <a key={s.id} href={s.url} target="_blank" rel="noreferrer" title={s.title}
               className="underline underline-offset-2">참고 · {s.publisher}</a>
          ))}
        </div>
      )}
    </div>
  );
}

export function RelationSources({ relation, sources }: { relation: Relation; sources: Source[] }) {
  return <SourceList sourceIds={relation.source_ids} sources={sources} />;
}
