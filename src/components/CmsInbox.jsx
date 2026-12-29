import React,{useState,useEffect} from 'react';
import {api} from '../shop/api';
import {parseDetails} from '../../shared/content';

const statuses=['new','contacted','scheduled','closed','spam'];
const kinds={contact:'Contact',shop:'Shop visit',home:'Home pickup'};
const input='rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';
function Ticket({row,refresh}){
  const [status,setStatus]=useState(row.status);
  const [note,setNote]=useState(row.note||'');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function save(){
    setBusy(true);
    try{await api('/admin/inquiries/'+row.id,{method:'PATCH',body:JSON.stringify({status,note})});refresh();}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <details className="bg-white border border-gray-200 p-5 rounded-xl break-words">
    <summary className="cursor-pointer">
      <span className="font-bold">{row.name}</span> ? {kinds[row.kind]} ? <span className="capitalize text-amber-800">{row.status}</span>
      <span className="block text-sm text-gray-500 mt-1">{row.reference} ? {new Date(row.created_at).toLocaleString()}</span>
    </summary>
    <div className="mt-4 space-y-3">
      <p><a className="underline" href={'tel:'+row.phone}>{row.phone}</a> {row.email && <a className="underline ml-3" href={'mailto:'+encodeURIComponent(row.email)}>{row.email}</a>}</p>
      {Object.entries(parseDetails(row.details)).filter(([,v])=>v).map(([k,v])=><p key={k} className="text-sm"><b className="capitalize">{k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())}</b> ? {v}</p>)}
      <p className="whitespace-pre-wrap">{row.message}</p>
      <label className="block text-sm font-semibold">Private follow-up notes<textarea rows={3} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)} className={input+' w-full mt-2'} /></label>
      <select aria-label="Request status" className={input} value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
      <button disabled={busy} onClick={save} className="ml-3 rounded-lg px-4 py-2 bg-black text-white">Save changes</button>
      {error && <p role="alert">{error}</p>}
    </div>
  </details>;
}
export default function CmsInbox({activity,changed}){
  const [filter,setFilter]=useState({kind:'',status:'',q:'',offset:0});
  const [version,reload]=useState(0);
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    setData(null);setError('');
    const t=setTimeout(()=>api(activity?'/admin/activity':'/admin/inquiries?'+new URLSearchParams(filter))
      .then(r=>{if(active)setData(r);}).catch(e=>{if(active)setError(e.message);}),200);
    return ()=>{active=false;clearTimeout(t);};
  },[activity,filter,version]);
  const change=(key,value)=>setFilter({...filter,offset:0,[key]:value});
  return <section className="space-y-3 mt-6">
    <div className="flex flex-wrap gap-3 items-center">
      <h2 className="font-serif font-bold text-2xl">{activity?'Activity log':'Customer requests'}</h2>
      {!activity && <>
        <input className={input} aria-label="Search requests" placeholder="Name, phone, email or reference" value={filter.q} onChange={e=>change('q',e.target.value)} />
        <select className={input} aria-label="Request type" value={filter.kind} onChange={e=>change('kind',e.target.value)}><option value="">All requests</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <select className={input} aria-label="Filter status" value={filter.status} onChange={e=>change('status',e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>
      </>}
      <button className={input} onClick={()=>reload(n=>n+1)}>Reload</button>
    </div>
    {error?<p role="alert">{error}</p>:!data?<p>Loading?</p>:!data.rows.length?<p>No records found.</p>:
      activity?<div className="overflow-auto"><table className="w-full text-sm text-left bg-white">
        <thead><tr>{['Time','Account','Activity','HTTP status'].map(label=><th className="p-3" key={label}>{label}</th>)}</tr></thead>
        <tbody>{data.rows.map(r=><tr key={r.id} className="border-t">{[new Date(r.created_at).toLocaleString(),r.actor||'Unauthenticated',r.event,r.result].map((v,i)=><td key={i} className="p-3">{v}</td>)}</tr>)}</tbody>
      </table></div>:data.rows.map(row=><Ticket row={row} key={row.id} refresh={()=>{reload(n=>n+1);changed();}} />)}
    {!activity && <div className="flex gap-4">
      {!!filter.offset && <button onClick={()=>change('offset',filter.offset-25)}>Previous</button>}
      {data?.more && <button onClick={()=>change('offset',filter.offset+25)}>Next</button>}
    </div>}
  </section>;
}
