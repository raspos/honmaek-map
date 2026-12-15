import { useState } from "react";
import { ChevronDown, ExternalLink, Search } from "lucide-react";
import type { Source } from "../types";
import { FTC_URL, UPDATED, isDirectSource, type Summary } from "../relations";

function SourceDirectory({ primary }: { primary: Source[] }) {
  const [query, setQuery] = useState("");
  const [publisher, setPublisher] = useState("");
  const publishers = [...new Set(primary.map(s => s.publisher).filter(Boolean))]
    .sort((a, b) => (a ?? "").localeCompare(b ?? "", "ko"));
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = primary.filter(source => {
    if (publisher && source.publisher !== publisher) return false;
    const text = [source.publisher, source.title, source.date].join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <details className="group mt-4 border-t border-[#e3e6ef]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 pt-4 font-semibold text-[#5947db] [&::-webkit-details-marker]:hidden">
        직접 연결한 원문 {primary.length}건 보기
        <ChevronDown className="size-5 shrink-0 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_11rem]">
        <label className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-[#656b82]" aria-hidden />
          <input
            type="search"
            aria-label="원문 제목, 발행처 또는 날짜 검색"
            placeholder="제목·발행처·날짜 검색"
            value={query}
            onChange={event => setQuery(event.target.value)}
            className="h-11 w-full rounded-xl border border-[#e3e6ef] bg-white pl-10 pr-3 text-base text-[#191d34] placeholder:text-[#656b82] focus:border-[#5947db] focus:outline-none focus:ring-2 focus:ring-[#5947db]/15"
          />
        </label>
        <select
          aria-label="발행처 선택"
          value={publisher}
          onChange={event => setPublisher(event.target.value)}
          className="h-11 w-full min-w-0 rounded-xl border border-[#e3e6ef] bg-white px-3 text-base text-[#191d34] sm:text-sm"
        >
          <option value="">모든 발행처</option>
          {publishers.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-[#555c74]">원문 {results.length}건</p>
        {(query || publisher) && (
          <button
            onClick={() => { setQuery(""); setPublisher(""); }}
            className="py-2 font-semibold text-[#5947db]"
          >
            검색 초기화
          </button>
        )}
      </div>
      {results.length ? (
        <ul aria-label="원문 목록" className="max-h-[min(60vh,32rem)] divide-y divide-[#e3e6ef] overflow-y-auto border-t border-[#e3e6ef]">
          {results.map(s => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 py-3 pr-2 hover:bg-[#f6f7fb] focus-visible:outline-offset-[-2px]"
              >
                <span className="min-w-0">
                  <span className="block text-[13px] leading-5 text-[#656b82]">
                    {s.publisher}{s.date && <span className="tabular-nums"> · {s.date}</span>}
                  </span>
                  <span className="mt-0.5 block font-medium text-[#191d34]">{s.title}</span>
                </span>
                <ExternalLink className="size-4 shrink-0 text-[#5947db]" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center">일치하는 원문이 없습니다. 검색어나 발행처를 바꿔 보세요.</p>
      )}
    </details>
  );
}

export function MethodologyView({ stats, sources }: { stats: Summary; sources: Source[] }) {
  const primary = sources.filter(isDirectSource);
  return (
    <article className="mx-auto max-w-4xl divide-y divide-[#e3e6ef] break-keep rounded-2xl border border-[#e3e6ef] bg-white px-4 text-[15px] leading-7 text-[#444b63] [overflow-wrap:anywhere] sm:px-8 [&>section]:py-6 [&_h3]:mb-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:tracking-tight [&_h3]:text-[#191d34]">
      <header className="py-6">
        <h2 className="text-xl font-bold tracking-tight text-[#191d34] sm:text-2xl">어떤 관계를 어떻게 세었나요?</h2>
        <p className="mt-2 text-sm tabular-nums text-[#656b82]">자료 기준 2026-10-25 · 일부 항목 수정 {UPDATED}</p>
        <p className="mt-4">기업인과 정·관계 인물의 가족 관계를 모은 탐색용 자료입니다. 관계가 표시되지 않는 경우에도 실제 관계가 없다고 단정할 수 없습니다.</p>
      </header>
      <section>
        <h3>원문 확인 범위</h3>
        <p>가문 간 혼인 <strong className="text-[#191d34]">{stats.marriages}건</strong> 중 <strong className="text-[#5947db]">{stats.withSources}건</strong>에 기사나 기관 자료를 연결했습니다. 지도와 경로·순위에서 ‘출처 2곳 이상’을 선택하면 발행처가 서로 다른 원문이 있는 기록 <strong className="text-[#5947db]">{stats.withTwoSources}건</strong>만 볼 수 있습니다.</p>
        <p className="mt-3 border-l-2 border-[#5947db]/40 pl-3 text-sm leading-6 text-[#555c74]">여러 매체가 같은 자료를 인용할 수 있습니다. 원문이 혼인 사실을 다루더라도 연도, 직함, 현재 혼인 상태 등은 별도의 확인이 필요합니다. 나무위키와 각주는 참고 자료로만 표시합니다.</p>
        <SourceDirectory primary={primary} />
      </section>
      <section>
        <h3>가문·인물·혼인 집계</h3>
        <dl className="space-y-4">
          <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-semibold text-[#191d34]">인물 기록</dt>
            <dd>가문 {stats.families}개 중 {stats.withPeople}개에 인물 기록이 있습니다. 이름 대신 출생 순서 등이 들어간 11건은 인물 목록과 집계에서 보류했습니다. 인물은 등록된 식별자로 세며 같은 사람이 서로 다른 가계에 중복 수록될 수 있습니다.</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-semibold text-[#191d34]">가문의 범위</dt>
            <dd>해체된 기업과 같은 창업주의 가문은 하나로 묶었습니다. 분가한 가문은 별도 항목으로 둘 수 있습니다. 하나의 가문에 여러 기업집단이 속할 수 있습니다.</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-semibold text-[#191d34]">혼인 건수</dt>
            <dd>서로 다른 가문의 두 사람이 맺은 혼인 하나를 1건으로 셉니다. 같은 두 가문에 여러 부부가 있으면 혼인 건수에는 각각, 중심성의 직접 이웃 수에는 한 번만 반영합니다.</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-semibold text-[#191d34]">과거 혼인</dt>
            <dd>이혼이나 사별 등으로 종료된 기록이 있는 혼인은 {stats.past}건입니다. 종료 기록이 없는 나머지 {stats.marriages - stats.past}건은 현재 혼인 유지 여부가 별도로 확인되지 않았을 수 있습니다.</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-semibold text-[#191d34]">지도와 경로</dt>
            <dd>지도는 혼인만 보여 줍니다. 경로와 순위 분석에서는 별도로 근거를 확인한 가문 간 혈연 {stats.blood}건을 추가할 수 있습니다. 계열분리, 사업 제휴만으로는 가족 관계를 추정하지 않습니다.</dd>
          </div>
        </dl>
      </section>
      <section>
        <h3>기업집단과 자산</h3>
        <p>순위와 공정자산은 <a className="text-[#5947db] underline underline-offset-4" href={FTC_URL} target="_blank" rel="noreferrer">공정거래위원회 2026년 공시대상기업집단 지정 결과</a>의 5월 지정 기준을 따릅니다. 단위는 조 원이며, 기업집단을 일대일로 대응하기 어려운 항목은 금액과 순위를 생략했습니다. 혼인이나 혈연 관계만으로 특정 거래의 동기나 특혜를 판단할 수 없습니다.</p>
      </section>
      <section>
        <h3>주요 수정 이력 · {UPDATED}</h3>
        <p>대우와 차병원의 중복 항목을 통합하고 박태준 일가와 김태동 일가를 각각 별도 가문으로 분류했습니다. 중복 혼인은 1건으로 합치고 보도와 상충하는 혼인 1건은 집계에서 제외했습니다. 배우자와 부모를 잘못 연결한 기록을 수정했습니다.</p>
      </section>
      <section>
        <h3>정정 요청</h3>
        <p><a className="text-[#5947db] underline underline-offset-4" href="https://databrew.co.kr/contact/">데이터브루 문의 안내</a>를 통해 화면 링크, 수정할 표현과 공개된 근거를 알려 주세요. GitHub 문의는 공개되므로 연락처나 비공개 자료를 올리지 마세요.</p>
      </section>
    </article>
  );
}
