"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BarChart3, BookOpen, Check, ChevronDown, Cloud, CloudCog, Cpu, Database, Download, Gauge, GitCompareArrows, Layers3, Plus, Save, Server, ShieldCheck, Sparkles, Trash2, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TRAFFIC_TEMPLATES } from "@/lib/config";

type Result = any;
const initial = { name:"College ERP", users:800, traffic:[...TRAFFIC_TEMPLATES["College ERP"]], storageGb:100, dataOutGb:250, needsOsControl:false, dataOnCampus:false };
const inr=(v:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(v);
const nav=[["Overview","overview"],["Cost comparison","cost"],["Elasticity lab","elasticity"],["Saved scenarios","saved"],["How we decide","rules"]] as const;

export default function Home(){
 const [workload,setWorkload]=useState<any>(initial);
 const [result,setResult]=useState<Result|null>(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [scenarios,setScenarios]=useState<any[]>([]);
 const [selected,setSelected]=useState<string[]>([]);
 const [active,setActive]=useState("overview");
 const [manual,setManual]=useState(false);
 const update=(key:string,value:any)=>setWorkload((w:any)=>({...w,[key]:value}));
 async function calculate(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/estimate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(workload)});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||"Could not calculate");setResult(d);setActive("overview");}
  catch(e){setNotice(e instanceof Error?e.message:"Something went wrong");}finally{setBusy(false);}
 }
 async function loadScenarios(){
  try{const r=await fetch("/api/scenarios");const d=await r.json();if(d.success)setScenarios(d.scenarios||[]);}catch{}
 }
 async function save(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/scenarios",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(workload)});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||"Save failed");setNotice("Scenario saved. Share link: "+window.location.origin+d.url);await loadScenarios();}
  catch(e){setNotice(e instanceof Error?e.message:"Database unavailable. Add DATABASE_URL to enable cloud saves.");}finally{setBusy(false);}
 }
 useEffect(()=>{calculate();loadScenarios();},[]);
 const trafficRows=useMemo(()=>workload.traffic.map((requests:number,hour:number)=>({hour:String(hour).padStart(2,"0"),requests})),[workload.traffic]);
 const chart=result?.simulator?.hours||[];
 const toggleSelect=(id:string)=>setSelected(s=>s.includes(id)?s.filter(x=>x!==id):s.length<2?[...s,id]:[s[1],id]);
 const chosen=scenarios.filter(s=>selected.includes(s.id));
 return <main className="shell">
  <aside className="sidebar">
   <a className="brand" href="#"><span className="brand-mark"><CloudCog size={23}/></span><span>CLOUD<span className="brand-accent">WISE</span><small>SMART CLOUD PLANNING</small></span></a>
   <div className="workspace"><span className="workspace-icon">A</span><span>ABES Workspace<small>Student edition</small></span><ChevronDown size={15}/></div>
   <div className="nav-label">WORKSPACE</div>
   {nav.map(([label,id],i)=><button key={id} className={"nav-item "+(active===id?"active":"")} onClick={()=>{setActive(id);document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"});}}>{[Gauge,Wallet,Activity,Database,BookOpen].map((I,j)=>i===j?<I size={17} key={j}/>:null)}{label}</button>)}
   <div className="sidebar-bottom"><div className="online-dot"/> Simulation environment <small>ABES Cloud · fictional rate card</small></div>
  </aside>
  <section className="content">
   <header className="topbar"><div><div className="eyebrow">CLOUD ADVISORY / PROBLEM 02</div><h1>Cloud decision workspace</h1></div><div className="top-actions"><button className="secondary-btn print-btn" onClick={()=>window.print()}><Download size={14}/> Export PDF</button><span className="sim-badge"><span/> SIMULATION ONLY</span><div className="avatar">VS</div></div></header>
   <section className="hero" id="overview"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> CLOUD STRATEGY, MADE CLEAR</div><h2>Make smarter cloud<br/><em>decisions.</em></h2><p>Model your workload, compare deployment costs, and see how elastic scaling changes the equation.</p><div className="hero-meta"><span><ShieldCheck size={15}/> No real charges</span><span><Activity size={15}/> 24-hour simulation</span></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="cloud-core"><Cloud size={48}/><span>cloudwise</span></div><div className="float-card fc-one"><Cpu size={16}/> Compute <b>Elastic</b></div><div className="float-card fc-two"><Database size={16}/> Data <b>Protected</b></div><div className="float-card fc-three"><Gauge size={16}/> Efficiency <b>Optimised</b></div></div></section>
   <section className="section-head"><div><div className="eyebrow">01 / DEFINE YOUR WORKLOAD</div><h2>What are you building?</h2><p>Enter your workload details to generate a cloud recommendation.</p></div><span className="required-tag">ALL COSTS IN INR</span></section>
   <section className="workload-card">
    <div className="form-top"><div><span className="step-no">01</span><b>Workload profile</b></div><span className="muted">Configure your expected usage</span></div>
    <div className="form-grid">
     <label>Scenario name<input value={workload.name} onChange={e=>update("name",e.target.value)} placeholder="e.g. College ERP"/></label>
     <label>Number of users<input type="number" min="1" value={workload.users} onChange={e=>update("users",Number(e.target.value))}/></label>
     <label>Storage required (GB)<input type="number" min="0" value={workload.storageGb} onChange={e=>update("storageGb",Number(e.target.value))}/></label>
     <label>Monthly data out (GB)<input type="number" min="0" value={workload.dataOutGb} onChange={e=>update("dataOutGb",Number(e.target.value))}/></label>
    </div>
    <div className="traffic-head"><div><b>24-hour traffic curve</b><p>Requests per second · select a template or edit individual hours</p></div><select value={manual?"custom":Object.keys(TRAFFIC_TEMPLATES).find(k=>JSON.stringify(TRAFFIC_TEMPLATES[k])===JSON.stringify(workload.traffic))||"custom"} onChange={e=>{setManual(e.target.value==="custom");if(e.target.value!=="custom")update("traffic",[...TRAFFIC_TEMPLATES[e.target.value]]);}}><option value="custom">Custom curve</option>{Object.keys(TRAFFIC_TEMPLATES).map(t=><option key={t}>{t}</option>)}</select></div>
    <div className="traffic-grid">{workload.traffic.map((v:number,i:number)=><label key={i}><span>{String(i).padStart(2,"0")}</span><input aria-label={"Requests per second at hour "+i} type="number" min="0" max="100000" value={v} onChange={e=>{const a=[...workload.traffic];a[i]=Number(e.target.value);update("traffic",a);setManual(true);}}/></label>)}</div>
    <div className="toggle-row"><label className="toggle-label"><input type="checkbox" checked={workload.needsOsControl} onChange={e=>update("needsOsControl",e.target.checked)}/><span><b>OS-level control required</b><small>Need to manage operating system, runtime or low-level configuration.</small></span></label><label className="toggle-label"><input type="checkbox" checked={workload.dataOnCampus} onChange={e=>update("dataOnCampus",e.target.checked)}/><span><b>Data must stay on campus</b><small>Data residency or campus control is a strict requirement.</small></span></label></div>
    <div className="form-footer"><span className="muted"><ShieldCheck size={14}/> Uses the fixed ABES Cloud parameters</span><button className="primary-btn" onClick={calculate} disabled={busy}>{busy?"Calculating…":"Generate recommendation"} <ArrowRight size={16}/></button></div>
   </section>
   {notice&&<div className="notice">{notice}</div>}
   {result&&<><section className="recommend-grid"><div className="recommend-card"><div className="card-label"><Sparkles size={15}/> YOUR RECOMMENDATION</div><div className="recommend-main"><div><small>SERVICE MODEL</small><h3>{result.recommendation.serviceModel}</h3></div><div className="recommend-divider"/><div><small>DEPLOYMENT MODEL</small><h3>{result.recommendation.deploymentModel}</h3></div></div><ul>{result.recommendation.reasons.map((r:string)=><li key={r}><Check size={15}/>{r}</li>)}</ul></div><div className="metric-card"><div className="card-label">LOWEST ESTIMATED MONTHLY COST</div><div className="metric-value">{inr(result.summary.cheapestMonthlyCost)}</div><div className="metric-caption">{result.summary.cheapest} · simulated 30-day month</div><div className="metric-bottom"><span>Peak traffic</span><b>{result.summary.peakRequestsPerSecond} req/s</b></div></div></section>
   <section className="section-head" id="cost"><div><div className="eyebrow">02 / CLOUD ECONOMICS</div><h2>Cost, side by side.</h2><p>Every option uses the fictional ABES Cloud rate card.</p></div><span className="required-tag">30-DAY ESTIMATE</span></section>
   <section className="table-card"><div className="table-scroll"><table><thead><tr><th>Service option</th><th>Compute / month</th><th>Storage</th><th>Data transfer</th><th>Total / month</th></tr></thead><tbody>{result.costs.map((c:any)=><tr key={c.id}><td><b>{c.name}</b><small>{c.detail}</small></td><td>{inr(c.compute)}</td><td>{inr(c.storage)}</td><td>{inr(c.transfer)}</td><td className="cost-total">{inr(c.total)}</td></tr>)}</tbody></table></div><div className="table-note">Storage: ₹2/GB-month · Data transfer out: ₹5/GB · On-premise capital cost amortised over 36 months.</div></section>
   <section className="section-head" id="elasticity"><div><div className="eyebrow">03 / ELASTICITY LAB</div><h2>Scale with demand.</h2><p>See the capacity required each hour against fixed peak provisioning.</p></div><span className="required-tag">70% TARGET UTILISATION</span></section>
   <section className="elastic-grid"><div className="chart-card"><div className="chart-title"><div><b>Hourly instance requirement</b><small>PaaS · 150 requests/sec per instance</small></div><span className="chart-legend"><i/> Required <i className="fixed-dot"/> Fixed peak</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{top:10,right:8,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#26334a"/><XAxis dataKey="hour" tick={{fill:"#8290a8",fontSize:10}} interval={2}/><YAxis allowDecimals={false} tick={{fill:"#8290a8",fontSize:10}}/><Tooltip contentStyle={{background:"#111b2b",border:"1px solid #293951",borderRadius:10,color:"#fff"}}/><Bar dataKey="required" name="Required instances" fill="#9b8cff" radius={[4,4,0,0]}/><Bar dataKey="fixed" name="Fixed peak provisioning" fill="#f5a35c" fillOpacity={0.4} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div><div className="chart-foot">Scale-up delay: 1 hour. New capacity becomes active in the following hour.</div></div>
    <div className="elastic-stats"><div className="stat-box"><span>OVER-PROVISIONING WASTE</span><b>{result.simulator.overProvisioningWastePercent}%</b><small>Compared with fixed peak provisioning</small></div><div className="stat-box"><span>MONTHLY SAVINGS BY SCALING</span><b>{inr(result.simulator.monthlySavingsVsFixed)}</b><small>Versus provisioning for peak all day</small></div><div className="stat-box warning-stat"><span>SLA BREACH HOURS</span><b>{result.simulator.slaBreachHours.length}</b><small>{result.simulator.slaBreachHours.length?result.simulator.slaBreachHours.map((h:number)=>String(h).padStart(2,"0")+":00").join(", "):"No breach hours in this traffic curve"}</small></div></div></section>
   <section className="section-head" id="bonus"><div><div className="eyebrow">04 / COST OPTIMISATION</div><h2>Go beyond the estimate.</h2><p>Bonus analysis: reserved base capacity, on-demand peaks and long-term break-even.</p></div><span className="required-tag">BONUS FEATURES</span></section>
   <section className="bonus-grid"><div className="bonus-card"><div className="card-label"><Layers3 size={15}/> MIXED RESERVED + ON-DEMAND PLAN</div><div className="bonus-value">{inr(result.bonus.mixedPlan.total)}<small> / month</small></div><p>Reserve {result.bonus.mixedPlan.reservedInstances} medium VM instance(s) for base load and use on-demand capacity for peaks.</p><div className="bonus-line"><span>Reserved base</span><b>{inr(result.bonus.mixedPlan.reservedCost)}</b></div><div className="bonus-line"><span>On-demand peak usage</span><b>{inr(result.bonus.mixedPlan.onDemandCost)}</b></div></div><div className="bonus-card"><div className="card-label"><BarChart3 size={15}/> ON-PREMISE BREAK-EVEN</div><div className="bonus-value">{result.bonus.breakEven.month===null?"Not within 60 months":"Month "+result.bonus.breakEven.month}</div><p>Using the large VM reserved cloud baseline versus the on-premise capital and upkeep costs.</p><div className="bonus-line"><span>Cloud monthly baseline</span><b>{inr(result.bonus.breakEven.cloudMonthly)}</b></div><div className="bonus-line"><span>On-premise monthly equivalent</span><b>{inr(result.bonus.breakEven.onPremMonthly)}</b></div></div></section>
   <section className="section-head" id="saved"><div><div className="eyebrow">04 / SCENARIO LIBRARY</div><h2>Save the thinking.</h2><p>Store a scenario in Neon and share its unique URL.</p></div><button className="secondary-btn" onClick={save} disabled={busy}><Save size={15}/> Save current scenario</button></section>
   <section className="saved-card"><div className="saved-top"><div><b>Saved scenarios</b><small>Choose any two to compare side by side.</small></div><button className="text-btn" onClick={loadScenarios}>Refresh list ↻</button></div>{scenarios.length===0?<div className="empty-state"><Database size={22}/><b>No saved scenarios yet</b><span>Save a scenario to add it to your cloud library. Configure DATABASE_URL to enable persistence.</span></div>:<div className="scenario-list">{scenarios.map(s=><label className="scenario-row" key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={()=>toggleSelect(s.id)}/><span><b>{s.name}</b><small>{new Date(s.created_at).toLocaleString()}</small></span><a href={"/scenario/"+s.id}>Open share link ↗</a></label>)}</div>}
   {chosen.length===2&&<div className="compare-grid"><div><b>Side-by-side comparison</b><div className="compare-cols">{chosen.map(s=><div key={s.id}><b>{s.name}</b><p>Users: {s.payload?.input?.users??"—"}</p><p>Peak: {s.payload?.summary?.peakRequestsPerSecond??"—"} req/s</p><p>Cheapest: {s.payload?.summary?.cheapest??"—"}</p><strong>{inr(s.payload?.summary?.cheapestMonthlyCost??0)}</strong></div>)}</div></div></div>}</section>
   <section className="section-head" id="rules"><div><div className="eyebrow">06 / TRANSPARENT LOGIC</div><h2>How we decide.</h2><p>Every recommendation follows explicit, inspectable rules.</p></div></section>
   <section className="rules-grid"><div className="rule"><span>01</span><b>Service model</b><p>If OS-level control is required, recommend IaaS. Otherwise, recommend PaaS when peak demand exceeds one PaaS instance at 70% utilisation; SaaS for smaller workloads.</p></div><div className="rule"><span>02</span><b>Deployment model</b><p>If data must stay on campus, recommend private cloud for lower peak traffic or hybrid cloud for higher peak traffic. Otherwise recommend public cloud.</p></div><div className="rule"><span>03</span><b>Capacity planning</b><p>Instances = ceiling(requests per second ÷ (capacity × 0.70)), with at least one instance. New capacity is delayed by one hour.</p></div><div className="rule"><span>04</span><b>Cost comparison</b><p>Compute, storage and data transfer are calculated separately. Reserved IaaS receives 40% off and is billed for all 720 hours.</p></div></section>
   </>}
   <footer><span>© 2026 CLOUDWISE · ABES CLOUD SIMULATOR</span><span>Built for informed cloud decisions <Cloud size={14}/></span></footer>
  </section>
 </main>
}