import { UsersRound, UserRound, Link2 } from "lucide-react";
import type { Summary } from "../relations";

export function KPICards({ stats }: { stats: Summary }) {
  const items = [
    ["수록 가문", stats.families, UsersRound],
    ["인물 기록", stats.people, UserRound],
    ["혼인 기록", stats.marriages, Link2],
  ] as const;
  return <dl className="summary-strip" aria-label="전체 수록 자료">
    {items.map(([label, count, Icon]) => <div key={label}>
      <dt><Icon size={16} strokeWidth={1.9} aria-hidden="true"/>{label}</dt>
      <dd>{count.toLocaleString("ko-KR")}</dd>
    </div>)}
  </dl>;
}
