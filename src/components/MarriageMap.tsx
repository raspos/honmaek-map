import { useEffect, useMemo, useRef, useState } from "react";
import { select, zoom, zoomIdentity, type ZoomBehavior } from "d3";
import { Plus, Minus, Scan, ArrowLeft, Maximize, Minimize, Download, RotateCcw } from "lucide-react";
import type { Family, Relation } from "../types";
import { isPastMarriage } from "../relations";
import { planMap } from "../mapLayout";

interface Props {
  families: Family[];
  records: Relation[];
  lines: boolean;
  selected?: string;
  hover?: string;
  pick: (id?:string)=>void;
  preview: (id?:string)=>void;
  reset: ()=>void;
}

const fills=["#b4bdce","#1ba79e","#5181df","#6049dc"];
const ink="#202640";
const familyFont="Pretendard, Apple SD Gothic Neo, Malgun Gothic, sans-serif";

async function exportPng(svg: SVGSVGElement) {
  const clone=svg.cloneNode(true) as SVGSVGElement;
  clone.querySelector(".world")?.removeAttribute("transform");
  clone.querySelectorAll("[opacity]").forEach(el=>el.removeAttribute("opacity"));
  const {width,height}=svg.viewBox.baseVal;
  const data=new XMLSerializer().serializeToString(clone);
  const url=URL.createObjectURL(new Blob([data],{type:"image/svg+xml;charset=utf-8"}));
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    const canvas=document.createElement("canvas");
    canvas.width=width*3; canvas.height=height*3;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const a=document.createElement("a");
    a.href=canvas.toDataURL("image/png"); a.download="혼맥의지도.png"; a.click();
  } finally { URL.revokeObjectURL(url); }
}

export function MarriageMap({families, records, lines, selected, hover, pick, preview, reset}:Props){
  const svgRef=useRef<SVGSVGElement>(null);
  const behavior=useRef<ZoomBehavior<SVGSVGElement,unknown> | null>(null);
  const [box,resize]=useState({width:940,height:470});
  const [large,expand]=useState(false);
  const [error,report]=useState("");
  const [factor,setFactor]=useState(1);
  const {width,height}=box;
  const graph=useMemo(()=>planMap(families,records,width,height,selected),[families,records,width,height,selected]);
  const {nodes,edges,focused,scale}=graph;
  const near=new Set([hover]);
  edges.forEach(({a,b,record})=>{if(a.id===hover || b.id===hover || record.id===hover) {near.add(a.id);near.add(b.id);near.add(record.id);}});
  const highlighted=hover && near.size>1;
  const fullView=()=>{if(svgRef.current && behavior.current)select(svgRef.current).call(behavior.current.transform,zoomIdentity);};
  const zoomBy=(k:number)=>{if(svgRef.current && behavior.current)select(svgRef.current).call(behavior.current.scaleBy,k);};
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width:w,height:h}=entry.contentRect;
      if(w>0 && h>0)resize({width:Math.round(w),height:Math.round(h)});
    });
    observer.observe(svgRef.current!.parentElement!);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const svg=select(svgRef.current!);
    const z=zoom<SVGSVGElement,unknown>().scaleExtent([.65,5])
      .filter(e=>e.type==="wheel" ? (e.ctrlKey || e.metaKey || large) : !e.button)
      .translateExtent([[-width*.65,-height*.65],[width*1.65,height*1.65]])
      .on("zoom",e=>{svg.select(".world").attr("transform",e.transform.toString());setFactor(e.transform.k);});
    behavior.current=z;
    svg.call(z).on("dblclick.zoom",null).call(z.transform,zoomIdentity);
    return ()=>{ svg.on(".zoom",null); behavior.current=null; };
  },[width,height,selected,large,records,families]);
  useEffect(()=>{
    if (!large) return;
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape")expand(false);};
    const saved=document.body.style.overflow;
    document.body.style.overflow="hidden";
    document.addEventListener("keydown",close);
    return ()=>{document.removeEventListener("keydown",close);document.body.style.overflow=saved;};
  },[large]);

  function hit(id:string){preview();pick(id); if(large)expand(false);}
  const action=(id:string)=>({
    onMouseEnter:()=>preview(id),onMouseLeave:()=>preview(),
    onClick:(e:React.MouseEvent)=>{e.stopPropagation();hit(id);},
    onKeyDown:(e:React.KeyboardEvent)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();hit(id);}},
    onFocus:()=>preview(id),onBlur:()=>preview(),
  });
  const stroke=Math.max(1.35,scale*1.75);
  const compact=Math.min(width,height)<410 && width<650 && factor<1.22 && !focused;
  return <div className={"diagram"+(large?" expanded":"")+(width<=680?" narrow-map":"")}>
    <div className="map-stage">
      <svg ref={svgRef} width={width} height={height} viewBox={"0 0 "+width+" "+height}
        aria-label={"혼맥 지도, 가문 "+nodes.length+"개, 혼인 "+edges.length+"건"} role="group"
        onClick={()=>{if(selected)pick();}} style={{display:"block",touchAction:"none",userSelect:"none"}}>
        <g className="world">
        {lines && edges.map(({a,b,record})=>{
          const past=isPastMarriage(record), active=hover===record.id || record.id===selected;
          const strong=active || hover===a.id || hover===b.id;
          return <g key={record.id} {...action(record.id)} role="button" tabIndex={-1} aria-label={record.label}
            opacity={highlighted && !near.has(record.id) ? .18 : 1}>
            <title>{record.label}</title>
            <line x1={a.x} x2={b.x} y1={a.y} y2={b.y} stroke="transparent" strokeWidth={14}/>
            <line x1={a.x} x2={b.x} y1={a.y} y2={b.y}
              stroke={strong ? "#5947db" : past?"#99a3b9":"#aebbe1"} strokeWidth={strong ? 2.8 : stroke}
              strokeDasharray={past ? "5 5": undefined} strokeLinecap="round" pointerEvents="none"/>
          </g>;
        })}
        {[...nodes].sort((a,b)=>Number(hover===a.id)-Number(hover===b.id)).map(n=>{
          const {x,y,r,tier,count}=n, accent=fills[tier];
          const current=n.id===hover, main=n.id===selected;
          const inside=(tier===3 && !focused || main) && n.label.length<5;
          const labelSize=focused?(width<440 ? 11.5 : 14):Math.max(10.6,Math.min(15,14*scale))+(inside?2:0);
          const showLabel=focused || (!compact && (count>0 || nodes.length<=60 || factor>1.4)) || count>1 || current || near.has(n.id);
          return <g key={n.id} role="button" tabIndex={-1} aria-label={n.family.name+" 혼인 "+count+"건"}
            {...action(n.id)} transform={"translate("+x+" "+y+")"} opacity={highlighted && !near.has(n.id) ? .28 : 1}>
            <title>{n.family.name+" · 혼인 "+count+"건"}</title>
            <circle r={Math.max(16,r+5)} fill="transparent"/>
            {(tier===3 || main || current) && <circle r={r+5.5} fill={accent} fillOpacity={current ? .23 : .12}/>}
            <circle r={r+1.7} fill="white" stroke={accent} strokeWidth={current?2:0}/>
            <circle r={r} fill={accent}/>
            {showLabel && <text y={inside ? 0 : r+labelSize*.5+5}
              fontFamily={familyFont} fontWeight={inside||main||current ? 800 : tier>1?720:600} fontSize={labelSize}
              letterSpacing={-.35} textAnchor="middle" dominantBaseline="central"
              paintOrder="stroke" stroke={inside ? "none":"white"} strokeWidth={4} strokeLinejoin="round"
              fill={inside?"white":current?"#4732bd":ink}>{n.label}</text>}
          </g>;
        })}
        </g>
      </svg>
    </div>
    {focused && <button className="back-overview" onClick={()=>pick()}><ArrowLeft size={15}/>전체 보기</button>}
    <div className="diagram-tools">
      <button aria-label={large?"확대 화면 닫기":"지도 크게 보기"} title={large?"확대 화면 닫기":"지도 크게 보기"} onClick={()=>expand(!large)}>{large?<Minimize/>:<Maximize/>}</button>
      <button aria-label="PNG 이미지 저장" title="PNG 이미지 저장" onClick={()=>{report("");exportPng(svgRef.current!).catch(()=>report("이미지를 저장할 수 없습니다."));}}><Download/></button>
    </div>
    <div className="diagram-zoom">
      <button title="확대" aria-label="확대" onClick={()=>zoomBy(1.28)} disabled={factor>=5}><Plus/></button>
      <button title="축소" aria-label="축소" onClick={()=>zoomBy(1/1.28)} disabled={factor<=.65}><Minus/></button>
      <button title="화면 맞춤" aria-label="화면 맞춤" onClick={fullView}><Scan/></button>
    </div>
    {error && <span role="alert" className="back-overview">{error}</span>}
    {!nodes.length && <button className="blank-view" onClick={reset}><RotateCcw size={16}/> 조건 초기화</button>}
    <div className="map-legend" aria-label="혼인 건수와 연결선 범례">
      <span className="legend-title">혼인 건수</span>
      <span><i className="dot tier-3"/>5건 이상</span><span><i className="dot tier-2"/>3~4건</span><span><i className="dot tier-1"/>1~2건</span>
      {nodes.some(n=>!n.count) && <span><i className="dot tier-0"/>0건</span>}
      <span className="legend-gap"><i className="line"/>종료 기록 없음</span><span><i className="line past"/>과거 혼인</span>
    </div>
  </div>;
}
