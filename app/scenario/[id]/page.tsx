import { notFound } from "next/navigation";
import { ensureScenarioTable } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";
export default async function ScenarioPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 try {
  const sql=await ensureScenarioTable();
  const rows=await sql`SELECT id,name,created_at,payload FROM scenarios WHERE id=${id} LIMIT 1`;
  if(!rows.length) notFound();
  const s=rows[0] as any; const costs=s.payload?.costs||[];
  return <main style={{minHeight:"100vh",background:"#080d18",color:"#edf1fa",fontFamily:"Arial,sans-serif",padding:"40px 7%"}}>
   <Link href="/" style={{color:"#b8adff"}}>← Back to CloudWise</Link>
   <p style={{color:"#9b8cff",letterSpacing:2,fontSize:11,marginTop:40}}>SHARED CLOUD SCENARIO</p>
   <h1 style={{fontSize:34}}>{s.name}</h1>
   <p style={{color:"#98a6bc"}}>Saved {new Date(s.created_at).toLocaleString()}</p>
   <section style={{display:"flex",gap:20,flexWrap:"wrap",margin:"30px 0"}}>
    <div style={{background:"#111b2b",padding:22,borderRadius:12,minWidth:200}}>Service model<h2>{s.payload?.recommendation?.serviceModel}</h2></div>
    <div style={{background:"#111b2b",padding:22,borderRadius:12,minWidth:200}}>Deployment model<h2>{s.payload?.recommendation?.deploymentModel}</h2></div>
    <div style={{background:"#111b2b",padding:22,borderRadius:12,minWidth:200}}>Peak traffic<h2>{s.payload?.summary?.peakRequestsPerSecond} req/s</h2></div>
   </section>
   <h2>Monthly cost comparison</h2>
   <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%",maxWidth:900}}><thead><tr>{["Option","Compute","Storage","Transfer","Total"].map(x=><th style={{textAlign:"left",padding:13,borderBottom:"1px solid #334"}} key={x}>{x}</th>)}</tr></thead><tbody>{costs.map((c:any)=><tr key={c.id}>{[c.name,c.compute,c.storage,c.transfer,c.total].map((v:any,i:number)=><td style={{padding:13,borderBottom:"1px solid #223",color:i===4?"#b8adff":"#c5cfdd"}} key={i}>{i===0?v:"₹"+Number(v).toLocaleString("en-IN")}</td>)}</tr>)}</tbody></table></div>
   <h2 style={{marginTop:35}}>Recommendation reasons</h2><ul>{(s.payload?.recommendation?.reasons||[]).map((r:string)=><li style={{margin:"12px 0",color:"#aab7ca"}} key={r}>{r}</li>)}</ul>
   <p style={{color:"#75849b",fontSize:12,marginTop:40}}>ABES Cloud fictional rate card · Simulated estimates only · No real charges</p>
  </main>;
 } catch { notFound(); }
}