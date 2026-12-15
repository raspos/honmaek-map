import React, { useState, useMemo } from "react";
import { ArrowUp, ChevronRight, ExternalLink, GitBranch, Search } from "lucide-react";
import type { CorporateGroup, Relation, Source } from "../types";
import { FTC_URL, isPastMarriage, matchesMarriage } from "../relations";
import { RelationSources } from "./RelationSources";

interface SpinoffGroup {
  id: string;
  name: string;
  subName?: string;
  founderOrLeader: string;
  lineageRelation: string;
  separationYear?: number;
  keySubsidiaries: string[];
  description: string;
  marriageIds?: string[];
  color: string;
}

interface PanChaebolData {
  id: string;
  name: string;
  badge: string;
  founder: string;
  foundingYear: number;
  originCompany: string;
  summary: string;
  accentColor: string;
  sources: { title: string; url: string; publisher: string }[];
  groups: SpinoffGroup[];
}

const PAN_CHAEBOLS: PanChaebolData[] = [
  {
    id: "FAM_HYUNDAI",
    name: "범현대가 (汎現代家)",
    badge: "현대·현대차·HD현대·HDC·KCC·HL·현대백화점",
    founder: "아산(峨山) 정주영 (1915~2001)",
    foundingYear: 1946,
    originCompany: "현대자동차공업사 (1946) · 현대건설 (1947)",
    summary:
      "정주영이 세운 현대그룹에서 자동차, 조선, 유통 부문 등이 나뉘었습니다. 정주영의 형제들이 세운 기업도 함께 소개합니다.",
    accentColor: "from-blue-600 to-cyan-700",
    sources: [
      {
        title: "범현대가 가계도 및 계열분리사",
        url: "https://namu.wiki/w/%EB%B2%94%ED%98%84%EB%8C%80%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_HYUNDAI_MOTOR",
        name: "현대자동차그룹",
        subName: "차남 정몽구 계열 (정의선 회장 체제)",
        founderOrLeader: "정몽구 명예회장 → 정의선 회장",
        lineageRelation: "정주영 창업주의 차남 계열 (3세 경영)",
        separationYear: 2000,
        keySubsidiaries: ["현대자동차", "기아", "현대모비스", "현대제철", "현대건설", "현대글로비스", "현대오토에버"],
        description:
          "2000년 현대그룹에서 계열 분리된 뒤 현대자동차와 기아 등을 중심으로 자동차 사업을 이어 왔습니다.",
        color: "bg-blue-900 text-white",
        marriageIds: ["M_SP_HYUNDAI", "M_HYUNDAI_DW"],
      },
      {
        id: "GRP_HD_HYUNDAI",
        name: "HD현대 (옛 현대중공업그룹)",
        subName: "6남 정몽준 계열 (정기선 수석부회장)",
        founderOrLeader: "정몽준 아산재단 이사장 → 정기선 수석부회장",
        lineageRelation: "정주영 창업주의 6남 계열 (3세 경영)",
        separationYear: 2002,
        keySubsidiaries: ["HD한국조선해양", "HD현대중공업", "HD현대오일뱅크", "HD현대일렉트릭", "HD현대사이트솔루션"],
        description:
          "2002년 현대그룹에서 계열 분리됐습니다. 조선, 정유, 전력기기, 건설기계 사업을 운영합니다.",
        color: "bg-teal-800 text-white",
      },
      {
        id: "GRP_HDC",
        name: "HDC그룹 (아이파크)",
        subName: "넷째동생 '포니 정' 정세영 계열 (정몽규 회장)",
        founderOrLeader: "정세영 전 현대차 회장 → 정몽규 회장",
        lineageRelation: "정주영 창업주의 넷째동생(포니 정) 직계",
        separationYear: 1999,
        keySubsidiaries: ["HDC현대산업개발", "HDC아이파크몰", "HDC현대EP", "HDC랩스", "통영에코파워"],
        description:
          "한국 자동차 산업의 선구자였던 포니 정(정세영)이 1999년 현대자동차 경영권을 조카 정몽구에게 넘겨주고 대신 현대산업개발을 맡아 독립했습니다. 대표 주거 브랜드 '아이파크(IPARK)'와 유통 복합쇼핑몰을 운영합니다.",
        color: "bg-red-800 text-white",
      },
      {
        id: "GRP_KCC",
        name: "KCC그룹",
        subName: "막내동생 정상영 계열 (정몽진·정몽익·정몽열)",
        founderOrLeader: "정상영 명예회장 → 정몽진 회장, 정몽익 KCC글라스 회장",
        lineageRelation: "정주영 창업주의 막내동생 직계",
        separationYear: 1958,
        keySubsidiaries: ["KCC", "KCC글라스", "KCC건설", "모멘티브(실리콘)"],
        description:
          "1958년 금강스레트공업으로 출발해 건축자재, 실리콘, 도료 사업으로 확장했습니다.",
        color: "bg-indigo-900 text-white",
      },
      {
        id: "GRP_HL",
        name: "HL그룹 (옛 한라그룹)",
        subName: "첫째동생 정인영 계열 (정몽원 회장)",
        founderOrLeader: "정인영 명예회장 → 정몽원 회장",
        lineageRelation: "정주영 창업주의 첫째동생 직계",
        separationYear: 1962,
        keySubsidiaries: ["HL만도", "HL디앤아이한라", "HL클레무브", "HL홀딩스"],
        description:
          "1962년 현대양행으로 출범했습니다. HL만도와 HL클레무브 등에서 자동차 부품과 자율주행 관련 사업을 진행합니다.",
        color: "bg-sky-800 text-white",
      },
      {
        id: "GRP_HYUNDAI_DEPT",
        name: "현대백화점그룹",
        subName: "3남 정몽근 계열 (정지선 회장 체제)",
        founderOrLeader: "정몽근 명예회장 → 정지선 회장, 정교선 부회장",
        lineageRelation: "정주영 창업주의 3남 계열 (3세 경영)",
        separationYear: 1999,
        keySubsidiaries: ["현대백화점", "현대홈쇼핑", "현대그린푸드", "한섬", "현대리바트", "지누스"],
        description:
          "1999년 현대그룹에서 유통 부문을 분가하여 현대백화점, 패션(한섬), 가구(리바트, 지누스), 식품(현대그린푸드)을 아우르는 종합 라이프스타일 지주회사 체제를 완성했습니다.",
        color: "bg-emerald-900 text-white",
      },
      {
        id: "GRP_HYUNDAI",
        name: "현대그룹 (모태)",
        subName: "5남 정몽헌 계열 (현정은 회장 체제)",
        founderOrLeader: "정몽헌 회장 → 현정은 회장",
        lineageRelation: "정주영 창업주의 5남 계열",
        separationYear: 1947,
        keySubsidiaries: ["현대엘리베이터", "현대무벡스", "현대아산"],
        description:
          "정몽헌 회장 사후 현정은 회장이 경영을 이어받았습니다. 주요 기업으로 현대엘리베이터와 현대무벡스가 있습니다.",
        color: "bg-slate-800 text-white",
      },
    ],
  },
  {
    id: "FAM_SAMSUNG",
    name: "범삼성가 (汎三星家)",
    badge: "삼성·CJ·신세계·한솔",
    founder: "호암(湖巖) 이병철 (1910~1987)",
    foundingYear: 1938,
    originCompany: "삼성상회 (1938, 대구 수동)",
    summary:
      "이병철이 세운 삼성상회가 모태입니다. 장남 이맹희는 CJ, 장녀 이인희는 한솔, 막내딸 이명희는 신세계로 이어집니다.",
    accentColor: "from-blue-700 to-indigo-900",
    sources: [
      {
        title: "범삼성가 가계도",
        url: "https://namu.wiki/w/%EB%B2%94%EC%82%BC%EC%84%B1%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
      {
        title: "이병철 장남 이맹희와 CJ · 2015.08.20",
        url: "https://www.hankyung.com/article/2015082065261",
        publisher: "한국경제",
      },
    ],
    groups: [
      {
        id: "GRP_SAMSUNG",
        name: "삼성그룹",
        subName: "3남 이건희 계열 (이재용 회장 체제)",
        founderOrLeader: "이건희 선대회장 → 이재용 회장",
        lineageRelation: "이병철 창업주의 3남 이건희 회장 직계",
        separationYear: 1938,
        keySubsidiaries: ["삼성전자", "삼성물산", "삼성생명", "삼성바이오로직스", "삼성SDI", "삼성SDS", "삼성중공업"],
        description:
          "삼성전자와 삼성물산을 비롯해 전자, 건설, 금융, 바이오 분야에 계열사를 두고 있습니다.",
        color: "bg-blue-900 text-white",
        marriageIds: ["M_SAM_DS", "M_SAM_DONGA"],
      },
      {
        id: "GRP_CJ",
        name: "CJ그룹",
        subName: "장남 이맹희 계열 (이재현 회장 체제)",
        founderOrLeader: "이맹희 명예회장 · 손복남 고문 → 이재현 회장, 이미경 부회장",
        lineageRelation: "이병철 창업주의 장남 계열 (맏손자)",
        separationYear: 1993,
        keySubsidiaries: ["CJ제일제당", "CJ대한통운", "CJ ENM", "CJ올리브영", "CJ CGV"],
        description:
          "1993년 모태기업인 제일제당이 삼성그룹에서 계열분리되어 식품, 물류, 바이오, 엔터테인먼트/미디어의 글로벌 문화콘텐츠 그룹으로 성장했습니다.",
        color: "bg-amber-800 text-white",
      },
      {
        id: "GRP_SHINSEGAE",
        name: "신세계그룹",
        subName: "5녀 이명희 계열 (정용진 회장 · 정유경 회장)",
        founderOrLeader: "이명희 총괄회장 → 정용진 회장, 정유경 총괄사장",
        lineageRelation: "이병철 창업주의 막내딸(5녀) 직계",
        separationYear: 1997,
        keySubsidiaries: ["신세계백화점", "이마트", "SCK컴퍼니(스타벅스코리아)", "신세계인터내셔날", "조선호텔앤리조트", "SSG닷컴"],
        description:
          "1997년 삼성그룹에서 계열 분리됐습니다. 신세계백화점과 이마트 등을 중심으로 유통 사업을 운영합니다.",
        color: "bg-rose-900 text-white",
      },
      {
        id: "GRP_HANSOL",
        name: "한솔그룹",
        subName: "장녀 이인희 계열 (조동길 회장 체제)",
        founderOrLeader: "이인희 고문 → 조동길 회장",
        lineageRelation: "이병철 창업주의 장녀 직계 (외손)",
        separationYear: 1991,
        keySubsidiaries: ["한솔제지", "한솔케미칼", "한솔테크닉스", "한솔PNS", "한솔로지스틱스"],
        description:
          "1991년 삼성그룹의 전주제지가 분가하여 제지, 제지특수원료, 반도체 전자재료(한솔케미칼)를 아우르는 친환경 소재 전문 그룹으로 자리잡았습니다.",
        color: "bg-emerald-900 text-white",
      },
      
    ],
  },
  {
    id: "FAM_LG",
    name: "범LG가 (汎LG家)",
    badge: "LG·GS·LS·LX·LIG·LF·아워홈·희성",
    founder: "연암(蓮庵) 구인회 (1907~1969)",
    foundingYear: 1947,
    originCompany: "락희화학공업사 (1947, 럭키) · 금성사 (1958)",
    summary:
      "구인회와 허만정의 동업에서 출발한 LG그룹에서 GS, LS, LX, LIG, LF, 아워홈 등이 각기 다른 시기에 분리됐습니다.",
    accentColor: "from-rose-700 to-red-900",
    sources: [
      {
        title: "범LG가 가계도 및 분가 역사",
        url: "https://namu.wiki/w/%EB%B2%94LG%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_LG",
        name: "LG그룹",
        subName: "구자경 → 구본무 → 구광모 회장 (장자승계 원칙)",
        founderOrLeader: "구인회 창업주 → 구자경 명예회장 → 구본무 선대회장 → 구광모 회장",
        lineageRelation: "구인회 창업주의 장남 계열 (적통 장자)",
        separationYear: 1947,
        keySubsidiaries: ["LG전자", "LG화학", "LG에너지솔루션", "LG생활건강", "LG디스플레이", "LG유플러스", "LG CNS"],
        description:
          "LG전자, LG화학, LG에너지솔루션 등을 중심으로 전자, 화학, 배터리 사업을 운영합니다.",
        color: "bg-rose-900 text-white",
      },
      {
        id: "GRP_GS",
        name: "GS그룹 (허씨 일가 분가)",
        subName: "허만정 후손 (허창수 명예회장 → 허태수 회장)",
        founderOrLeader: "허준구 LG 부회장 아들 허창수 → 허태수 회장",
        lineageRelation: "LG 공동창업주 허만정 일가의 독립 (동업 57년 만에 분리)",
        separationYear: 2004,
        keySubsidiaries: ["GS칼텍스", "GS리테일", "GS건설", "GS에너지", "GS EPS", "GS글로벌"],
        description:
          "LG그룹에서 분리된 후 정유, 유통, 건설 사업을 운영합니다.",
        color: "bg-orange-800 text-white",
      },
      {
        id: "GRP_LS",
        name: "LS그룹",
        subName: "구태회·구평회·구두회 3태 형제 계열 (구자은 회장)",
        founderOrLeader: "구태회·구평회·구두회 → 구자홍 → 구자열 → 구자은 회장",
        lineageRelation: "구인회 창업주의 셋째·넷째·다섯째 동생 3태 연합 분가",
        separationYear: 2003,
        keySubsidiaries: ["LS전선", "LS일렉트릭", "LS MnM(구 제련)", "LS엠트론", "E1", "예스코홀딩스"],
        description:
          "2003년 LG전선, LG-니꼬동제련, LG산전이 계열 분리됐습니다. 전선, 전력기기, 금속 소재 사업을 운영합니다.",
        color: "bg-blue-800 text-white",
        marriageIds: ["M_SP_LS", "M_LS_DOOSAN"],
      },
      {
        id: "GRP_LX",
        name: "LX그룹",
        subName: "구본무 동생 구본준 회장 분가",
        founderOrLeader: "구본준 회장",
        lineageRelation: "구자경 명예회장의 3남 (구본무의 동생)",
        separationYear: 2021,
        keySubsidiaries: ["LX세미콘", "LX인터내셔널", "LX하우시스", "LX판토스", "LX MMA"],
        description:
          "구광모 회장의 LG그룹 승계에 따라 숙부 구본준 회장이 상사, 반도체(LX세미콘), 건축자재(LX하우시스), 물류(LX판토스)를 이끌고 2021년 신설 분가했습니다.",
        color: "bg-red-950 text-white",
      },
      {
        id: "GRP_LIG",
        name: "LIG그룹",
        subName: "구인회 첫째동생 구철회 계열 (구본상 회장)",
        founderOrLeader: "구철회 창업고문 → 구자원 회장 → 구본상 회장",
        lineageRelation: "구인회 창업주의 첫째동생 직계",
        separationYear: 1999,
        keySubsidiaries: ["LIG넥스원", "LIG정밀기술", "이노와이어리스", "LIG시스템"],
        description:
          "1999년 LG화재가 계열분리된 후 금융 부문(현 KB손해보험)을 매각하고 대한민국 대표 유도무기·방산 체계업체인 LIG넥스원을 주축으로 방산 그룹으로 재편되었습니다.",
        color: "bg-slate-800 text-white",
      },
      {
        id: "GRP_LF",
        name: "LF그룹",
        subName: "구자경 차남 구본걸 회장 분가",
        founderOrLeader: "구본걸 회장",
        lineageRelation: "구자경 명예회장의 차남 직계",
        separationYear: 2006,
        keySubsidiaries: ["LF(옛 LG패션)", "LF푸드", "트라이씨클", "코람코자산신탁"],
        description:
          "2006년 LG패션으로 계열분리한 후 닥스, 헤지스 등 대표 패션 브랜드뿐만 아니라 식품(LF푸드)과 부동산금융(코람코자산신탁)으로 사업을 다각화했습니다.",
        color: "bg-zinc-800 text-white",
      },
      {
        id: "GRP_OURHOME",
        name: "아워홈 (2025년 한화 계열 편입)",
        subName: "구자학 창업 · 한화 계열 편입",
        founderOrLeader: "구자학 창업회장 일가 → 한화그룹(김동선 부사장)에 매각",
        lineageRelation: "구인회 3남 구자학 창업 가문 (최근 한화그룹에 피인수 편입)",
        separationYear: 2000,
        keySubsidiaries: ["아워홈", "캘리스코 (한화그룹 계열사)"],
        description:
          "LG유통의 급식 부문에서 출발해 2000년 독립했습니다. 2025년 한화 측이 경영권을 인수했습니다.",
        color: "bg-orange-950 text-white",
        marriageIds: ["M_CHA_LG"],
      },
    ],
  },
  {
    id: "FAM_GS",
    name: "범GS가 (汎GS家)",
    badge: "GS·삼양통상·승산·알토·코스모·센트럴모터스",
    founder: "효주(曉州) 허만정 (1897~1952)",
    foundingYear: 2004,
    originCompany: "백산상회 (1919 독립운동자금) · 락희화학 동업 (1947)",
    summary:
      "허만정 일가의 기업에는 GS그룹 외에 삼양통상, 승산, 알토, 코스모 등이 있습니다.",
    accentColor: "from-amber-600 to-yellow-800",
    sources: [
      {
        title: "범GS가 가계도 및 하위 가문",
        url: "https://namu.wiki/w/%EB%B2%94GS%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_GS",
        name: "GS그룹 (본가)",
        subName: "허만정 3남 허준구 직계 (허창수 명예회장 → 허태수 회장)",
        founderOrLeader: "허창수 명예회장 · 허태수 회장",
        lineageRelation: "허만정 3남 허준구(전 LG 부회장) 계열",
        separationYear: 2004,
        keySubsidiaries: ["GS칼텍스", "GS에너지", "GS리테일", "GS건설", "GS EPS"],
        description: "에너지, 편의점, 슈퍼마켓, 홈쇼핑, 건설 사업을 운영합니다.",
        color: "bg-amber-900 text-white",
        marriageIds: ["M_ASEA_GS", "M_SP_GS"],
      },
      {
        id: "GRP_SAMYANG_TONGSANG",
        name: "삼양통상",
        subName: "허만정 장남 허정구 계열 (허남각 회장)",
        founderOrLeader: "허정구 초대회장 → 허남각 회장, 허동수 GS칼텍스 명예회장, 허광수 회장",
        lineageRelation: "허만정 창업주의 장남(허정구 전 삼양통상 회장) 일가",
        separationYear: 1957,
        keySubsidiaries: ["삼양통상", "삼양인터내셔날"],
        description: "나이키 피혁 원자재 공급 및 수입차 유통(삼양인터내셔날)을 주도하는 범GS가의 장손 가문 기업입니다.",
        color: "bg-yellow-950 text-white",
      },
      {
        id: "GRP_SEUNGSAN",
        name: "승산그룹",
        subName: "허만정 5남 허완구 계열 (허용수 GS에너지 사장)",
        founderOrLeader: "허완구 회장 → 허용수 사장",
        lineageRelation: "허만정 창업주의 5남 일가",
        separationYear: 1969,
        keySubsidiaries: ["승산", "승산레저"],
        description: "물류, 리조트(강릉 씨마크호텔 운영), 레저 사업을 전문으로 영위하는 독립 그룹입니다.",
        color: "bg-stone-800 text-white",
      },
      {
        id: "GRP_ALTO",
        name: "알토그룹",
        subName: "허만정 7남 허승효 계열 (허윤수 부사장)",
        founderOrLeader: "허승효 회장 → 허윤수 부사장",
        lineageRelation: "허만정 창업주의 7남 일가",
        separationYear: 1984,
        keySubsidiaries: ["알토", "알토조명"],
        description: "건축 조명과 인테리어 엔지니어링 분야의 기업입니다.",
        color: "bg-slate-800 text-white",
        marriageIds: ["M_GS_SEAH"],
      },
      {
        id: "GRP_COSMO",
        name: "코스모그룹",
        subName: "허신구(허만정 4남) 장남 허경수 계열",
        founderOrLeader: "허경수 회장",
        lineageRelation: "허만정 창업주의 4남 허신구(전 GS리테일 명예회장) 장남 일가",
        separationYear: 1987,
        keySubsidiaries: ["코스모화학", "코스모신소재", "코스모촉매"],
        description: "2차전지 양극재와 이산화티타늄 등 첨단 기초 화학소재를 생산하는 독립 중견그룹입니다.",
        color: "bg-cyan-950 text-white",
      },
    ],
  },
  {
    id: "FAM_HANWHA",
    name: "범한화가 (汎韓火家)",
    badge: "한화·빙그레·천경해운·한익스프레스",
    founder: "현암(玄岩) 김종희 (1922~1981)",
    foundingYear: 1952,
    originCompany: "한국화약 (1952, 인천공장)",
    summary:
      "김종희가 세운 한국화약에서 출발했습니다. 장남 김승연이 한화그룹을, 차남 김호연이 빙그레를 맡았습니다.",
    accentColor: "from-orange-600 to-red-800",
    sources: [
      {
        title: "범한화가 가계도 및 분가",
        url: "https://namu.wiki/w/%EB%B2%94%ED%95%9C%ED%99%94%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_HANWHA",
        name: "한화그룹 (본가)",
        subName: "장남 김승연 회장 계열 (김동관·김동원·김동선)",
        founderOrLeader: "김승연 회장 → 김동관 부회장, 김동원 사장, 김동선 부사장",
        lineageRelation: "김종희 창업주의 장남 직계",
        separationYear: 1952,
        keySubsidiaries: ["한화에어로스페이스", "한화오션(구 대우조선해양)", "아워홈", "한화솔루션", "한화생명", "한화갤러리아"],
        description:
          "한화그룹은 방산, 항공우주, 태양광, 석유화학, 금융 분야에서 사업을 운영하며 한화오션과 아워홈을 계열사로 편입했습니다.",
        color: "bg-orange-900 text-white",
        marriageIds: ["M_HW_SJH", "M_HW_LHR"],
      },
      {
        id: "GRP_BINGGRAE",
        name: "빙그레",
        subName: "차남 김호연 회장 계열 (백범 김구 손녀사위)",
        founderOrLeader: "김호연 회장 (김구 선생 손녀 김미의 남편)",
        lineageRelation: "김종희 창업주의 차남 직계",
        separationYear: 1998,
        keySubsidiaries: ["빙그레", "해태아이스크림"],
        description:
          "바나나맛우유, 요플레, 투게더, 메로나 등 유제품 및 빙과류를 생산하는 전문 식음료 기업입니다. 1998년 한화그룹에서 완전 독립했습니다.",
        color: "bg-yellow-800 text-white",
      },
      {
        id: "GRP_HANEXPRESS",
        name: "한익스프레스",
        subName: "김종희 장녀 김영혜 차남 이석환 대표",
        founderOrLeader: "이석환 대표이사",
        lineageRelation: "김종희 창업주의 외손자 (이후락 전 중정부장 친손자)",
        separationYear: 1997,
        keySubsidiaries: ["한익스프레스"],
        description: "화물운송 및 특수화물 물류 전문 상장사로 김승연 회장의 외조카 이석환 대표가 이끌고 있습니다.",
        color: "bg-stone-800 text-white",
      },
    ],
  },
  {
    id: "FAM_LOTTE",
    name: "범롯데가 (汎롯데家)",
    badge: "롯데·농심·푸르밀·산사스·롯데관광",
    founder: "총괄회장 신격호 (1921~2020)",
    foundingYear: 1948,
    originCompany: "일본 롯데 (1948) · 롯데제과 (1967, 한국)",
    summary:
      "신격호 총괄회장이 한·일 양국에 걸쳐 세운 롯데그룹에서 출발하여 셋째동생 신춘호 회장의 농심, 넷째동생 신준호 회장의 푸르밀(옛 롯데우유), 둘째동생 신선호 회장의 산사스 등으로 분화했습니다.",
    accentColor: "from-red-600 to-rose-800",
    sources: [
      {
        title: "범롯데가 가계도",
        url: "https://namu.wiki/w/%EB%B2%94%EB%A1%AF%EB%8D%B0%EA%B0%80#s-2",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_LOTTE",
        name: "롯데그룹 (본가)",
        subName: "차남 신동빈 회장 체제 (식품·유통·화학·호텔)",
        founderOrLeader: "신격호 총괄회장 → 신동빈 회장",
        lineageRelation: "신격호 창업주의 차남 직계",
        separationYear: 1967,
        keySubsidiaries: ["롯데지주", "롯데쇼핑", "롯데케미칼", "롯데웰푸드", "롯데칠성음료", "호텔롯데", "롯데건설", "롯데물산"],
        description:
          "백화점, 마트, 석유화학, 호텔 등의 사업을 운영합니다.",
        color: "bg-red-900 text-white",
        marriageIds: ["M_TK_LOTTE"],
      },
      {
        id: "GRP_NONGSHIM",
        name: "농심그룹",
        subName: "신격호 셋째동생 신춘호 계열 (신동원 회장)",
        founderOrLeader: "신춘호 회장 → 신동원 회장",
        lineageRelation: "신격호 총괄회장의 셋째동생 직계",
        separationYear: 1965,
        keySubsidiaries: ["농심", "율촌화학", "메가마트", "농심홀딩스"],
        description:
          "1965년 롯데공업으로 출발했습니다. 주요 제품은 신라면, 안성탕면, 짜파게티, 새우깡 등입니다.",
        color: "bg-amber-900 text-white",
        marriageIds: ["M_LOTTE_AMORE"],
      },
      {
        id: "GRP_PURMIL",
        name: "푸르밀 (옛 롯데우유)",
        subName: "신격호 넷째동생 신준호 계열",
        founderOrLeader: "신준호 회장",
        lineageRelation: "신격호 총괄회장의 넷째동생 직계",
        separationYear: 2007,
        keySubsidiaries: ["푸르밀"],
        description: "1978년 롯데유업으로 설립된 후 2007년 롯데그룹에서 완전 계열분리된 유가공 전문 기업입니다.",
        color: "bg-sky-950 text-white",
      },
      {
        id: "GRP_LOTTE_TOUR",
        name: "롯데관광개발 / 동화면세점",
        subName: "신격호 여동생 신정희 대표 · 남편 김기병 회장",
        founderOrLeader: "김기병 롯데관광개발 회장 · 신정희 대표",
        lineageRelation: "신격호 총괄회장의 여동생 부부 직계",
        separationYear: 1972,
        keySubsidiaries: ["롯데관광개발", "동화면세점", "제주 드림타워 복합리조트"],
        description:
          "롯데 브랜드를 공유하는 독자 여행·카지노 복합리조트 개발 기업입니다. 삼천리그룹 이만득 3녀 이은희와 차남 김한준이 혼인했습니다.",
        color: "bg-teal-950 text-white",
        marriageIds: ["M_LOTTE_SCL"],
      },
    ],
  },
  {
    id: "FAM_HYOSUNG",
    name: "범효성가 (汎曉星家)",
    badge: "효성·HS효성·한국앤컴퍼니(한국타이어)·동성",
    founder: "만우(晩愚) 조홍제 (1906~1984)",
    foundingYear: 1962,
    originCompany: "삼성물산공동창업 (1948) · 효성물산 (1962)",
    summary:
      "이병철과 함께 삼성물산을 공동 창업했다가 결별한 조홍제 창업주가 세운 기업군으로 장남(효성), 차남(한국타이어), 삼남(동성/삼동원)으로 분가했습니다. 2024년 장남 효성에서 HS효성이 추가 분가했습니다.",
    accentColor: "from-blue-800 to-indigo-950",
    sources: [
      {
        title: "범효성가 가계도 및 분할",
        url: "https://namu.wiki/w/%EB%B2%94%ED%9A%A8%EC%84%B1%EA%B0%80",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_HYOSUNG",
        name: "효성그룹 (장남 계열)",
        subName: "조석래 명예회장 → 장남 조현준 회장",
        founderOrLeader: "조석래 명예회장 → 조현준 회장",
        lineageRelation: "조홍제 창업주의 장남 직계",
        separationYear: 1962,
        keySubsidiaries: ["효성", "효성중공업", "효성화학", "효성T&C", "효성ITX"],
        description: "전력설비(효성중공업), 스판덱스(효성티앤씨), 화학을 주력으로 하는 중공업·섬유 첨단소재 그룹입니다.",
        color: "bg-blue-950 text-white",
        marriageIds: ["M_HYOSUNG_DAW"],
      },
      {
        id: "GRP_HS_HYOSUNG",
        name: "HS효성그룹 (3남 계열 신설)",
        subName: "조석래 명예회장 3남 조현상 부회장 분가",
        founderOrLeader: "조현상 부회장",
        lineageRelation: "조석래 명예회장의 3남 독자 분가 (2024년 분할)",
        separationYear: 2024,
        keySubsidiaries: ["HS효성", "HS효성첨단소재", "HS효성인포메이션시스템", "HS효성토요타"],
        description: "2024년 신설 지주사로 출범해 첨단소재, IT, 모빌리티 사업을 운영합니다.",
        color: "bg-teal-950 text-white",
      },
      {
        id: "GRP_HANKOOK_TIRE",
        name: "한국앤컴퍼니그룹 (차남 계열)",
        subName: "조홍제 차남 조양래 명예회장 → 조현범 회장",
        founderOrLeader: "조양래 명예회장 → 조현범 회장",
        lineageRelation: "조홍제 창업주의 차남 직계",
        separationYear: 1985,
        keySubsidiaries: ["한국앤컴퍼니", "한국타이어앤테크놀로지", "한온시스템(인수추진)"],
        description: "한국타이어앤테크놀로지와 한온시스템 등을 통해 타이어와 차량용 공조 사업을 운영합니다.",
        color: "bg-stone-900 text-white",
      },
    ],
  },
  {
    id: "FAM_DOOSAN",
    name: "범두산가 (汎斗山家)",
    badge: "두산·네오플럭스·이생그룹",
    founder: "매헌(梅軒) 박승직 (1864~1950) · 연강 박두병",
    foundingYear: 1896,
    originCompany: "박승직상점 (1896, 배오개) - 한국 최장수 기업",
    summary:
      "1896년 박승직상점에서 출발해 소비재에서 에너지, 건설기계 분야로 사업을 확장했습니다.",
    accentColor: "from-blue-900 to-sky-950",
    sources: [
      {
        title: "범두산가 가계도",
        url: "https://namu.wiki/w/%EB%B2%94%EB%91%90%EC%82%B0%EA%B0%80",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_DOOSAN",
        name: "두산그룹",
        subName: "박용곤 → 박용오 → 박용성 → 박용현 → 박용만 → 박정원 회장",
        founderOrLeader: "박두병 초대회장 → 박정원 회장 (4세 경영)",
        lineageRelation: "박승직-박두병으로 이어지는 두산 본가 (형제공동경영 후 사촌경영)",
        separationYear: 1896,
        keySubsidiaries: ["(주)두산", "두산에너빌리티", "두산밥캣", "두산퓨얼셀", "두산로보틱스", "두산테스나"],
        description:
          "SMR(소형원전), 가스터빈, 수소연료전지, 협동로봇, 반도체 테스트를 미래 핵심 포트폴리오로 구축한 에너지 테크놀로지 그룹입니다.",
        color: "bg-blue-950 text-white",
        marriageIds: ["M_LS_DOOSAN", "M_SPC_DS"],
      },
      {
        id: "GRP_ESAENG",
        name: "이생그룹",
        subName: "박두병 5남 박용욱 회장 분가",
        founderOrLeader: "박용욱 회장",
        lineageRelation: "박두병 회장의 5남 일가",
        separationYear: 1990,
        keySubsidiaries: ["이생네오텍", "이생테크"],
        description: "패키징, 인쇄 및 엔지니어링 소재를 주력으로 하는 박용욱 회장의 독자 기업집단입니다.",
        color: "bg-slate-800 text-white",
      },
    ],
  },
  {
    id: "FAM_YOUNGPOONG",
    name: "범영풍가 (汎永豊家)",
    badge: "영풍(장씨) · 고려아연(최씨) · 코리아써키트",
    founder: "장병희(1914~2000) · 최기호(1908~1980) 공동창업",
    foundingYear: 1949,
    originCompany: "영풍기업사 (1949)",
    summary:
      "황해도 동향 출신의 장병희와 최기호가 1949년 공동 창업하여 영풍문고·전자부품(장씨)과 고려아연 비철금속제련(최씨)으로 70여 년간 양문가 동업체제를 이어왔습니다.",
    accentColor: "from-emerald-800 to-teal-950",
    sources: [
      {
        title: "한국의 기업 가문 영풍·고려아연",
        url: "https://namu.wiki/w/%ED%95%9C%EA%B5%AD%EC%9D%98%20%EA%B8%B0%EC%97%85%20%EA%B0%80%EB%AC%B8",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_YOUNGPOONG",
        name: "영풍그룹 / 전자계열 (장씨 일가)",
        subName: "장병희 창업주 일가 (장형진 고문 · 장세준 부회장)",
        founderOrLeader: "장병희 공동창업주 → 장형진 고문, 장세준 코리아써키트 부회장",
        lineageRelation: "장병희 창업주 직계",
        separationYear: 1949,
        keySubsidiaries: ["(주)영풍", "코리아써키트", "인터플렉스", "시그네틱스", "영풍문고"],
        description: "영풍 석포제련소와 PCB 전자부품 전문 코리아써키트, 인터플렉스, 대형서점 영풍문고를 운영합니다.",
        color: "bg-emerald-950 text-white",
        marriageIds: ["M_YP_IJ"],
      },
      {
        id: "GRP_KOREA_ZINC",
        name: "고려아연그룹 (최씨 일가)",
        subName: "최기호 창업주 일가 (최창걸 명예회장 · 최윤범 회장)",
        founderOrLeader: "최기호 공동창업주 → 최창걸 → 최윤범 회장",
        lineageRelation: "최기호 창업주 직계",
        separationYear: 1974,
        keySubsidiaries: ["고려아연", "영풍정밀", "케이잼(동박)", "아크에너지"],
        description: "아연, 연, 은 등 비철금속 제련을 중심으로 이차전지 소재 사업에도 진출했습니다.",
        color: "bg-teal-900 text-white",
        marriageIds: ["M_YP_CHOSUN"],
      },
    ],
  },
  {
    id: "FAM_DONGKUK",
    name: "범동국제강가 (汎東國製鋼家)",
    badge: "동국제강·한국철강(KISCO)·동국산업",
    founder: "대원(大源) 장경호 (1899~1975)",
    foundingYear: 1954,
    originCompany: "대선발효공업 (1949) · 동국제강 (1954)",
    summary:
      "장경호가 세운 동국제강에서 출발해 동국제강, 한국철강그룹, 동국산업 등으로 나뉘었습니다.",
    accentColor: "from-slate-700 to-zinc-900",
    sources: [
      {
        title: "한국의 기업 가문 동국제강",
        url: "https://namu.wiki/w/%ED%95%9C%EA%B5%AD%EC%9D%98%20%EA%B8%B0%EC%97%85%20%EA%B0%80%EB%AC%B8",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_DONGKUK_STEEL",
        name: "동국제강그룹",
        subName: "3남 장상태 계열 (장세주 회장 · 장세욱 부회장)",
        founderOrLeader: "장상태 회장 → 장세주 회장, 장세욱 부회장",
        lineageRelation: "장경호 창업주의 3남 직계 (3세 경영)",
        separationYear: 1954,
        keySubsidiaries: ["동국홀딩스", "동국제강", "동국씨엠", "인터지스"],
        description: "후판과 컬러강판 등을 생산하는 철강 기업집단입니다.",
        color: "bg-slate-900 text-white",
      },
      {
        id: "GRP_KISCO",
        name: "한국철강그룹 (KISCO홀딩스)",
        subName: "6남 장상돈 회장 계열 (장세홍 사장)",
        founderOrLeader: "장상돈 회장 → 장세홍 사장",
        lineageRelation: "장경호 창업주의 6남 일가",
        separationYear: 2001,
        keySubsidiaries: ["KISCO홀딩스", "한국철강", "환영철강공업", "대동배관"],
        description: "2001년 동국제강에서 독립하여 철근과 특수강 분야 국내 유력 철강 지주회사로 자리잡았습니다.",
        color: "bg-zinc-800 text-white",
      },
    ],
  },
  {
    id: "FAM_SEAH",
    name: "범세아가 (汎世亞家)",
    badge: "세아홀딩스(특수강) · 세아제강지주(강관)",
    founder: "해암(海巖) 이종덕 (1914~1995)",
    foundingYear: 1960,
    originCompany: "부산파이프 (1960)",
    summary:
      "부산파이프에서 출발해 세아홀딩스의 특수강 부문과 세아제강지주의 강관 부문으로 나뉘었습니다.",
    accentColor: "from-blue-700 to-indigo-900",
    sources: [
      {
        title: "한국의 기업 가문 세아그룹",
        url: "https://namu.wiki/w/%ED%95%9C%EA%B5%AD%EC%9D%98%20%EA%B8%B0%EC%97%85%20%EA%B0%80%EB%AC%B8",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_SEAH_HOLDINGS",
        name: "세아홀딩스 (특수강 부문)",
        subName: "장남 고 이운형 회장 일가 (이태성 사장)",
        founderOrLeader: "이운형 회장 → 이태성 세아홀딩스 사장",
        lineageRelation: "이종덕 창업주의 장남 직계",
        separationYear: 2001,
        keySubsidiaries: ["세아홀딩스", "세아베스틸지주", "세아베스틸", "세아창원특수강", "세아항공방산소재"],
        description: "자동차, 원전, 항공 등에 쓰이는 특수강과 단조 소재를 생산합니다.",
        color: "bg-blue-900 text-white",
        marriageIds: ["M_SEAH_AK"],
      },
      {
        id: "GRP_SEAH_STEEL",
        name: "세아제강지주 (강관·에너지강재 부문)",
        subName: "차남 이순형 세아그룹 회장 일가 (이주성 사장)",
        founderOrLeader: "이순형 회장 → 이주성 세아제강지주 사장",
        lineageRelation: "이종덕 창업주의 차남 직계",
        separationYear: 1960,
        keySubsidiaries: ["세아제강지주", "세아제강", "세아윈드(영국 해상풍력)", "세아씨엠"],
        description: "강관과 해상풍력용 하부 구조물 등을 생산합니다.",
        color: "bg-indigo-950 text-white",
      },
    ],
  },
  {
    id: "FAM_KUMHO",
    name: "범금호가 (汎錦湖家)",
    badge: "금호아시아나 · 금호석유화학",
    founder: "금호(錦湖) 박인천 (1901~1984)",
    foundingYear: 1946,
    originCompany: "광주택시 (1946) · 광주일고 옆 삼륜차 2대",
    summary:
      "박인천이 시작한 운수 사업에서 타이어, 화학, 항공 등으로 확장한 뒤 금호아시아나와 금호석유화학으로 분리됐습니다.",
    accentColor: "from-rose-800 to-red-950",
    sources: [
      {
        title: "한국의 기업 가문 금호그룹",
        url: "https://namu.wiki/w/%ED%95%9C%EA%B5%AD%EC%9D%98%20%EA%B8%B0%EC%97%85%20%EA%B0%80%EB%AC%B8",
        publisher: "나무위키 (참고)",
      },
    ],
    groups: [
      {
        id: "GRP_KUMHO",
        name: "금호석유화학그룹",
        subName: "4남 박찬구 회장 계열 (박준경 사장)",
        founderOrLeader: "박찬구 회장 → 박준경 사장",
        lineageRelation: "박인천 창업주의 4남 일가",
        separationYear: 2015,
        keySubsidiaries: ["금호석유화학", "금호피앤비화학", "금호미쓰이화학", "금호폴리켐", "금호개발상사"],
        description: "합성고무와 합성수지, 정밀화학 분야의 기업집단입니다.",
        color: "bg-red-950 text-white",
      },
      {
        id: "GRP_KUMHO_ASIANA",
        name: "금호아시아나그룹",
        subName: "3남 박삼구 회장 계열 (박세창 부회장)",
        founderOrLeader: "박삼구 전 회장 → 박세창 부회장",
        lineageRelation: "박인천 창업주의 3남 직계",
        separationYear: 1946,
        keySubsidiaries: ["금호고속", "금호건설"],
        description: "아시아나항공 등을 매각하고 금호고속과 금호건설 중심으로 재편됐습니다.",
        color: "bg-slate-900 text-white",
        marriageIds: ["M_KH_DS", "M_KH_IJ"],
      },
    ],
  },
];

// A group may also appear in an earlier family's history (for example, GS in LG).
export function LineageButton({ group, onSelect }: { group: CorporateGroup; onSelect: (id: string) => void }) {
  const lineage = PAN_CHAEBOLS.find(pan => pan.id === group.family_id)
    ?? PAN_CHAEBOLS.find(pan => pan.groups.some(branch => branch.id === group.id));
  if (!lineage) return null;
  return (
    <button
      onClick={() => onSelect(lineage.id)}
      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e3e6ef] bg-white px-3 py-2.5 text-sm font-semibold text-[#5947db] hover:bg-[#5947db]/5"
    >
      <GitBranch className="size-4" aria-hidden />
      <span>{lineage.name.split(" ")[0]} 분화 계보 보기</span>
    </button>
  );
}

export function GroupAssets({ group }: { group?: CorporateGroup }) {
  if (!group?.ftc_rank || group.assets_trillion == null) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <div className="flex flex-wrap gap-x-3 font-semibold tabular-nums text-[#191d34]">
        <span>공정자산 {group.assets_trillion.toLocaleString("ko-KR")}조 원</span>
        <span>{group.ftc_rank}위</span>
      </div>
      <a href={FTC_URL} target="_blank" rel="noreferrer"
        className="inline-flex items-center gap-1 py-1 text-[#5947db] underline-offset-4 hover:underline">
        공정위 2026년 5월 지정 현황
        <ExternalLink className="size-3 shrink-0" aria-hidden />
      </a>
    </div>
  );
}

interface PanChaebolLineageViewProps {
  corporateGroups: CorporateGroup[];
  relations: Relation[];
  sources: Source[];
  selectedFamilyId?: string;
  onFamilyChange?: (familyId: string) => void;
  onSelectFamily?: (familyId: string) => void;
}

export const PanChaebolLineageView: React.FC<PanChaebolLineageViewProps> = ({
  corporateGroups,
  relations,
  sources,
  selectedFamilyId,
  onFamilyChange,
  onSelectFamily,
}) => {
  const marriages = useMemo(() => new Map(
    relations.filter(relation => matchesMarriage(relation)).map(relation => [relation.id, relation])
  ), [relations]);
  const [localId, setLocalId] = useState(selectedFamilyId);
  const [searchQuery, setSearchQuery] = useState("");
  const familyId = onFamilyChange ? selectedFamilyId : localId;
  const currentPan = PAN_CHAEBOLS.find(pan => pan.id === familyId)
    ?? PAN_CHAEBOLS.find(pan => pan.groups.some(branch =>
      corporateGroups.some(group => group.id === branch.id && group.family_id === familyId)))
    ?? PAN_CHAEBOLS[0];

  const searchInput = React.useRef<HTMLInputElement>(null);
  const familyPicker = React.useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<{ family: string; group: string } | null>(null);
  const groups = useMemo(() => [...currentPan.groups].sort(
    (a, b) => (a.separationYear ?? Infinity) - (b.separationYear ?? Infinity)
  ), [currentPan]);

  function selectPan(id: string, group?: string) {
    setSearchQuery("");
    setTarget(group ? { family: id, group } : null);
    if (onFamilyChange) onFamilyChange(id);
    else setLocalId(id);
  }

  // A group may appear in multiple families. Wait for its family to render before moving focus.
  React.useEffect(() => {
    if (target?.family !== currentPan.id) return;
    const heading = document.getElementById("lineage-" + target.group);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }, [target, currentPan.id]);

  const searchResults = useMemo(() => {
    const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");
    const q = normalize(searchQuery);
    const hits: {
      pan: PanChaebolData;
      group?: SpinoffGroup;
      matchType: string;
      matchedText: string;
    }[] = [];
    if (!q) return hits;
    const matches = (value: string) => normalize(value).includes(q);
    for (const pan of PAN_CHAEBOLS) {
      const familyHit = matches(pan.name) || matches(pan.founder);
      if (familyHit) {
        hits.push({ pan, matchType: "모태 창업주", matchedText: pan.founder });
      }
      for (const group of pan.groups) {
        const subsidiary = group.keySubsidiaries.find(matches);
        if (matches(group.name)) {
          hits.push({ pan, group, matchType: "그룹명", matchedText: group.name });
        } else if (subsidiary) {
          hits.push({ pan, group, matchType: "계열사", matchedText: subsidiary });
        } else if (matches(group.founderOrLeader)) {
          hits.push({ pan, group, matchType: "경영자/인물", matchedText: group.founderOrLeader });
        } else if (group.subName && matches(group.subName)) {
          hits.push({ pan, group, matchType: "계열 설명", matchedText: group.subName });
        } else if (!familyHit && matches(group.lineageRelation)) {
          hits.push({ pan, group, matchType: "가계 계통", matchedText: group.lineageRelation });
        }
      }
    }
    // Searching for GS should find the GS family before the GS branch in the LG family.
    return hits.sort((a, b) => Number(!!a.group) - Number(!!b.group));
  }, [searchQuery]);

  return (
    <div className="min-w-0 space-y-4 break-keep text-[#191d34] [overflow-wrap:anywhere]">
      <header className="grid items-center gap-4 lg:grid-cols-[1fr_minmax(18rem,32%)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{PAN_CHAEBOLS.length}개 가문의 분화 계보</h2>
          <p className="mt-1.5 text-sm leading-6 text-[#555c74]">
            가문과 기업의 뿌리, 계열 분리 과정을 살펴보세요. 같은 가문에서 별도로 창업한 기업과 과거 계열사도 포함합니다.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[#656b82]" aria-hidden />
          <input
            ref={searchInput}
            type="text"
            aria-label="분화 계보에서 기업 또는 인물 검색"
            placeholder="기업·인물 검색"
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") setSearchQuery("");
              const first = searchResults[0];
              if (event.key === "Enter" && first) selectPan(first.pan.id, first.group?.id);
            }}
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            className="w-full rounded-xl border border-[#e3e6ef] bg-white py-3 pl-11 pr-20 text-base placeholder:text-[#656b82] focus:border-[#5947db] focus:outline-none focus:ring-2 focus:ring-[#5947db]/15"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(""); searchInput.current?.focus(); }}
              className="absolute right-1 top-1/2 -translate-y-1/2 px-3 py-2.5 text-sm font-semibold text-[#5947db]"
            >
              초기화
            </button>
          )}
        </div>
      </header>

      {searchQuery.trim() && (
        <div className="overflow-hidden rounded-xl border border-[#e3e6ef] bg-white">
          <p role="status" className="px-4 py-3 text-sm font-semibold text-[#555c74]">
            {searchResults.length ? `검색 결과 (${searchResults.length}건)` : "일치하는 기업이나 인물이 없습니다."}
          </p>
          <div className="max-h-64 overflow-y-auto">
            {searchResults.map(hit => (
              <button
                key={hit.pan.id + (hit.group?.id ?? "")}
                onClick={() => selectPan(hit.pan.id, hit.group?.id)}
                className="flex w-full items-center justify-between gap-3 border-t border-[#e3e6ef] px-4 py-3 text-left hover:bg-[#5947db]/5 focus-visible:outline-offset-[-2px]"
              >
                <span className="grid gap-1 text-sm">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-semibold text-[#5947db]">{hit.pan.name}</span>
                    {hit.group && <strong className="text-base">{hit.group.name}</strong>}
                  </span>
                  {hit.matchType !== "그룹명" && <span className="text-[#555c74]">{hit.matchType} · {hit.matchedText}</span>}
                </span>
                <ChevronRight className="size-4 shrink-0 text-[#656b82]" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={familyPicker} className="grid scroll-mt-44 items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)]">
        <label className="flex items-center gap-3 text-sm font-semibold md:hidden">
          <span className="shrink-0">가문 선택</span>
          <select className="min-w-0 grow rounded-xl border border-[#e3e6ef] bg-white p-3 text-base"
            value={currentPan.id} onChange={event => selectPan(event.target.value)}>
            {PAN_CHAEBOLS.map(pan => (
              <option key={pan.id} value={pan.id}>{pan.name.split(" ")[0]} · {pan.groups.length}개 그룹</option>
            ))}
          </select>
        </label>
        <nav aria-label="분화 계보 가문 목록" className="hidden rounded-2xl border border-[#e3e6ef] bg-white p-2 md:block">
          <div className="flex justify-between px-3 py-2 text-[13px] font-medium text-[#656b82]">
            <span>가문 선택</span><span>그룹 수</span>
          </div>
          {PAN_CHAEBOLS.map(pan => {
            const selected = currentPan.id === pan.id;
            return (
              <button
                key={pan.id}
                onClick={() => selectPan(pan.id)}
                aria-pressed={selected}
                className={`flex w-full items-center justify-between gap-1 rounded-xl px-3 py-3 text-sm ${selected
                  ? "bg-[#5947db]/10 font-bold text-[#5947db]"
                  : "font-medium hover:bg-[#f6f7fb]"}`}
              >
                <span>{pan.name.split(" ")[0]}<span className="sr-only"> {pan.name.split(" ")[1]}</span></span>
                <span className="tabular-nums">{pan.groups.length}<span className="sr-only">개 그룹</span></span>
              </button>
            );
          })}
        </nav>

        <article className="min-w-0 rounded-2xl border border-[#e3e6ef] bg-white px-4 text-sm leading-6 sm:px-6 lg:px-8">
          <header className="border-b border-[#e3e6ef] py-5 sm:py-6">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <h3 aria-live="polite" className="text-xl font-bold tracking-tight sm:text-2xl">{currentPan.name}</h3>
              {onSelectFamily && (
                <button
                  onClick={() => onSelectFamily(currentPan.id)}
                  className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-[#5947db] hover:underline"
                >
                  <GitBranch className="size-4" aria-hidden />
                  가계도 탭에서 인물 상세 보기
                </button>
              )}
            </div>
            <p className="mt-2 text-[15px] leading-7 text-[#444b63]">{currentPan.summary}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              <dt className="text-[#656b82]">모태 창업주</dt><dd className="font-semibold">{currentPan.founder}</dd>
              <dt className="text-[#656b82]">창업 연도</dt><dd>{currentPan.foundingYear}년</dd>
              <dt className="text-[#656b82]">모태 기업</dt><dd>{currentPan.originCompany}</dd>
              <dt className="text-[#656b82]">관련 기업</dt><dd>{currentPan.badge}</dd>
            </dl>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-[#656b82]">가문 참고 자료</span>
              {currentPan.sources.map(src => (
                <a key={src.url} href={src.url} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 py-1 text-[#5947db] underline-offset-4 hover:underline">
                  <span>{src.publisher} · {src.title}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
              ))}
            </div>
          </header>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-5">
            <div>
              <h4 className="text-base font-bold">관련 기업 및 그룹 {groups.length}곳</h4>
              <p className="text-[13px] text-[#656b82]">창업·계열 분리 연도순</p>
            </div>
            <select
              className="min-h-11 w-full max-w-full rounded-xl border border-[#e3e6ef] bg-white px-3 text-base sm:w-56 sm:text-sm"
              aria-label="기업 바로가기"
              value=""
              onChange={event => setTarget({ family: currentPan.id, group: event.target.value })}
            >
              <option value="" disabled>기업 바로가기</option>
              {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </div>
          <ol className="divide-y divide-[#e3e6ef]">
            {groups.map(group => (
              <li key={group.id} className="grid gap-1 py-6 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-3">
                <span className="font-semibold tabular-nums text-[#5947db] sm:pt-0.5">
                  {group.separationYear && `${group.separationYear}년`}
                </span>
                <div className="min-w-0 space-y-3">
                  <div>
                    <h5 id={"lineage-" + group.id} tabIndex={-1}
                      className="scroll-mt-44 text-lg font-bold tracking-tight focus:text-[#5947db] focus:outline-none">
                      {group.name}
                    </h5>
                    {group.subName && <p className="mt-1 font-medium text-[#555c74]">{group.subName}</p>}
                  </div>
                  <p className="text-[15px] leading-7 text-[#444b63]">{group.description}</p>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                    <dt className="text-[#656b82]">경영 주체</dt><dd className="font-medium">{group.founderOrLeader}</dd>
                    <dt className="text-[#656b82]">가계 계통</dt><dd>{group.lineageRelation}</dd>
                    <dt className="text-[#656b82]">핵심 계열사</dt>
                    <dd className="flex flex-wrap gap-x-1.5">
                      {group.keySubsidiaries.map((sub, i) => (
                        <span key={sub}>{sub}{i < group.keySubsidiaries.length - 1 ? "," : ""}</span>
                      ))}
                    </dd>
                  </dl>
                  <GroupAssets group={corporateGroups.find(item => item.id === group.id)} />
                  {group.marriageIds?.some(id => marriages.has(id)) && (
                    <section className="space-y-3 border-l-2 border-[#5947db]/30 pl-3">
                      <h6 className="font-semibold">가문 간 혼인 기록</h6>
                      {group.marriageIds.map(id => {
                        const relation = marriages.get(id);
                        if (!relation) return null;
                        return (
                          <div key={id}>
                            <p>{relation.label}</p>
                            <p className="text-[#555c74]">
                              {isPastMarriage(relation) ? "과거 혼인" : "혼인 기록"}
                              {relation.start_year ? ` · ${relation.start_year}년` : ""}
                              {relation.end_year ? ` ~ ${relation.end_year}년` : ""}
                            </p>
                            <RelationSources relation={relation} sources={sources} />
                          </div>
                        );
                      })}
                    </section>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <button
            onClick={() => {
              const picker = familyPicker.current;
              const mobile = picker?.querySelector("select");
              const active = mobile?.offsetWidth ? mobile : picker?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
              active?.focus({ preventScroll: true });
              picker?.scrollIntoView({ block: "start" });
            }}
            className="flex w-full items-center justify-center gap-2 border-t border-[#e3e6ef] py-4 font-semibold text-[#5947db]"
          >
            <ArrowUp className="size-4" aria-hidden /> 가문 선택으로 돌아가기
          </button>
        </article>
      </div>
    </div>
  );
};
