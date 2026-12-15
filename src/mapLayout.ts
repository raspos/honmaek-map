import type {Family, Relation} from "./types/index.ts";

type XY = [number,number];
// Editorial coordinates for the first edition. All links, counts, and visible nodes
// always come from the filtered records. New families are placed in free space.
const anchors: Record<string, XY> = {
  SUH_JUNG_HWA:[124,36], KIM_GU:[33,130], HANWHA:[111,105], LEE_HU_RAK:[206,173],
  PRESIDENT_NOH:[288,38], SK:[216,77], SON_MIRYANG:[166,276], KIM_BONG_HWAN:[95,305],
  DONGA_ILBO:[220,387], SAMSUNG:[294,295], LG:[119,392], HANJIN:[45,358],
  KIM_TAE_DONG:[52,448], CHABIO:[202,455], DB:[297,414], NONGSHIM:[374,456],
  AMORE:[387,365], JOONGANG_HONG:[397,262], DAESANG:[319,179],
  KUMHO:[413,125], ILJIN:[459,44], YOUNGPOONG:[547,32], CHOSUN_ILBO:[585,81],
  DONGKUK:[465,200], TAEKWANG:[537,147], LOTTE:[674,47], SAMCHULLY:[762,51],
  GS:[620,215], LHO_SHINYONG:[499,328], POONGSAN:[478,422], PRESIDENT_PARK:[570,454],
  BYUKSAN:[603,354], KIM_DONGJO:[680,302], SEAH:[702,169],
  SAMPYO:[779,356], PARK_TAE_JOON:[727,450], LS:[867,306], BONGMYUNG_ASEA:[671,397],
  OCI:[831,439], HYUNDAI:[780,236], DAEWOO:[745,118], ISU:[838,58],
  CHONBANG:[845,150], AEKYUNG:[927,109], SPC:[952,230], DOOSAN:[937,354], KOLON:[881,232],
  HYOSUNG:[34,223], SONG_INSANG:[34,277], DONGAWON:[129,219], PRESIDENT_CHUN:[110,162],
  PRESIDENT_LEE:[31,173],
};

// Keep one unambiguous label per marker. The inspector shows the full catalog name.
const short: Record<string,string> = {
  HANWHA:"한화·빙그레", SON_MIRYANG:"밀양손씨", JOONGANG_HONG:"중앙일보", DONGA_ILBO:"동아일보",
  CHONBANG:"전방", LS:"LS", CHABIO:"차병원", PRESIDENT_NOH:"노태우", PRESIDENT_LEE:"이명박",
  PRESIDENT_CHUN:"전두환", PRESIDENT_PARK:"박정희", BONGMYUNG_ASEA:"아세아", CHOSUN_ILBO:"조선일보",
  KIM_GU:"김구", YOUNGPOONG:"영풍", PARK_TAE_JOON:"박태준", KIM_TAE_DONG:"김태동",
};
export function shortName(f: Family) {
  return short[f.id.slice(4)] || f.name.replace(/\(.+?\)/g,"").replace(/^범/,"").replace(/(가문|일가|가)$/,"").trim();
}
export function tally(records: Relation[]) {
  const counts = new Map<string,number>();
  for (const m of records) for (const id of [m.fam_from,m.fam_to]) if (id) counts.set(id,(counts.get(id) ?? 0)+1);
  return counts;
}
export function level(n: number) { return n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0; }

export function planMap(families: Family[], records: Relation[], width: number, height: number, active?: string) {
  const counts = tally(records);
  const focus = records.find(m=>m.id===active);
  const family = families.find(f=>f.id===active);
  const near = new Set([active]);
  for (const m of records) if (m===focus || m.fam_from===active || m.fam_to===active) {
    near.add(m.fam_from); near.add(m.fam_to);
  }
  const focused = Boolean(family || focus);
  const shown = focused ? families.filter(f=>near.has(f.id)) : families;
  const narrow = width < height * 1.03;
  const small = Math.min(width,height) < 370;
  const positions = new Map<string,XY>();
  const used: XY[]=[];
  function place(f:Family, p:XY) {positions.set(f.id,p);used.push(p);}
  const w = width- (small ? 66 : 78), h = height - (small ? 62 : 80);
  if (focus) {
    const first = shown.find(f=>f.id===focus.fam_from), second = shown.find(f=>f.id===focus.fam_to);
    if (first && second) {
      place(first,narrow?[.5,.24]:[.25,.5]);
      place(second,narrow?[.5,.76]:[.75,.5]);
    }
  } else if (family) {
    place(family,[.5,.5]);
    const around=shown.filter(f=>f!==family);
    around.forEach((f,i)=>{
      const angle=2*Math.PI*i/around.length+(narrow ? -Math.PI/2 : 0);
      place(f,[.5+Math.min(.44, .45*h/w+.13)*Math.cos(angle),.5+Math.min(.44,.5*w/h+.1)*Math.sin(angle)]);
    });
  } else {
    for(const f of shown) {
      const xy=anchors[f.id.slice(4)];
      if (!xy) continue;
      const u=(xy[0]-26)/950, v=(xy[1]-30)/438;
      place(f,narrow ? [1-v,u] : [u,v]);
    }
    // Deterministic fallback for new entries and optional unconnected families.
    for(const f of shown) if(!positions.has(f.id)){
      let best:XY=[.5,.5], distance=-1;
      for(let i=0;i<32;i++) for(let j=0;j<22;j++){
        const score=used.reduce((d,p)=>Math.min(d,((i/31-p[0])*w)**2+((j/21-p[1])*h)**2),Infinity);
        if(score>distance){best=[i/31,j/21];distance=score;}
      }
      place(f,best);
    }
  }
  const scale=Math.min(1.12,Math.max(.60,Math.min((narrow ? height : width)/946,(narrow ? width : height)/486)));
  const nodes = shown.map(f=>{
    const [u,v]=positions.get(f.id) ?? [.5,.5];
    const count=counts.get(f.id)??0;
    const r=focused? (f===family ? (small ? 24 : 34) : (small ? 13 : 19)) : (count === 0 ? 5 : count===1 ? 8 : count===2 ? 11 : count<=4 ? count*4.6 : 21+count*1.8)*scale;
    return { id:f.id, family:f, label:shortName(f), count, tier:level(count), r, x:(width-w)/2+w*u, y:(height-h)/2+h*v-7 };
  });
  const lookup=new Map(nodes.map(n=>[n.id,n]));
  const edges=records.flatMap(r=>{
    if (focused && r!==focus && r.fam_from!==active && r.fam_to!==active) return [];
    const a=lookup.get(r.fam_from!),b=lookup.get(r.fam_to!);
    return a && b ? [{a,b,record:r}] : [];
  });
  return {nodes,edges,focused,scale};
}
