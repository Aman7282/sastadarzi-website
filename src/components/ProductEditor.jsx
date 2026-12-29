import React, {useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowUp, Images, Upload, X} from 'lucide-react';
import {parseDetails, productOptions} from '../../shared/content';
import {api} from '../shop/api';

function Preview({file}) {
  const imageRef=useRef(null);
  useEffect(()=>{
    const image=imageRef.current;
    if(!image)return;
    const local=typeof file!=='string';
    const src=local?URL.createObjectURL(file):file;
    image.src=src;
    return ()=>{if(local)URL.revokeObjectURL(src);};
  },[file]);
  return <img ref={imageRef} className="h-20 w-16 rounded-lg object-cover" alt="" />;
}

function move(list,from,to){
  const next=[...list];
  next.splice(to,0,...next.splice(from,1));
  return next;
}

const action='rounded-lg border bg-white px-3 py-2 text-xs font-semibold hover:border-amber-600 disabled:opacity-40';
const control='p-2 rounded-lg hover:bg-stone-100 disabled:opacity-25';
const input='w-full rounded-lg border px-3 py-2 text-sm';

export default function ProductEditor({form,setForm,busy}) {
  const [library,setLibrary]=useState(null);
  const [source,setSource]=useState('');
  const [search,setSearch]=useState('');
  const [error,setError]=useState('');
  const d=parseDetails(form.details);
  const options=d.options||[], faqs=d.faqs||[], images=form.images;
  const update=patch=>setForm({...form,details:{...d,...patch}});
  const photos=next=>setForm({...form,images:next});
  function add(files){
    setError('');
    const next=[...new Set([...images,...files])];
    if(next.length>8) return setError('Choose up to eight photos in total.');
    if(files.some(f=>typeof f!=='string' && (f.size>5242880 || !['image/jpeg','image/png','image/webp','image/avif'].includes(f.type))))
      return setError('Choose JPEG, PNG, WebP or AVIF files up to 5 MB each.');
    photos(next);
  }
  async function browse(){
    if(source){setSource('');return;}
    setSource('website');setSearch('');setError('');setLibrary(null);
    try{setLibrary(await api('/admin/media'));}catch(e){setError(e.message);}
  }
  const matches=(library?.[source]||[]).filter(path=>path.toLowerCase().includes(search.toLowerCase()));
  return <fieldset disabled={busy} className="space-y-5 min-w-0">
    <section className="space-y-3">
      <h3 className="text-sm font-bold">Product options</h3>
      <div className="flex flex-wrap gap-2">{Object.entries(productOptions).map(([key,label])=>
        <label key={key} className={action+(options.includes(key)?' bg-amber-50 border-amber-600':'')}>
          <input type="checkbox" className="mr-2 accent-amber-700" checked={options.includes(key)}
            onChange={e=>update({options:e.target.checked?[...options,key]:options.filter(v=>v!==key)})}/>
          {label}{key==='rtw'?' (RTW)':key==='rts'?' (RTS)':''}
        </label>)}</div>
      {options.includes('custom') && <p className="text-xs text-stone-600">Customers can ask about customisation on WhatsApp.</p>}
    </section>
    <section className="space-y-3">
      <h3 className="text-sm font-bold">Product gallery <span className="font-normal text-stone-500">{images.length} / 8</span></h3>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} onClick={browse} aria-expanded={!!source}><Images className="inline w-4 h-4 mr-1"/>{source?'Close library':'Website gallery'}</button>
        <label className={action+' cursor-pointer focus-within:ring-2'}><Upload className="inline w-4 h-4 mr-1"/>Upload files
          <input type="file" multiple className="sr-only" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{add(Array.from(e.target.files));e.target.value='';}}/>
        </label>
      </div>
      <p className="text-xs text-stone-500">The first photo is the cover. New files upload when you save. Maximum 5 MB each.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {source && <div className="space-y-2 rounded-xl border p-3 bg-stone-50">
        <div className="flex gap-2">{['website','uploads'].map(v=><button type="button" key={v} aria-pressed={source===v} className={action+(source===v?' border-amber-600':'')} onClick={()=>{setSource(v);setSearch('');}}>{v==='website'?'Website images':'Previous uploads'}</button>)}</div>
        <input className={input} aria-label="Search image library" placeholder="Search filenames" value={search} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}} onChange={e=>setSearch(e.target.value)}/>
        {!library?!error&&<p>Loading images...</p>:!matches.length?<p className="text-sm">No images found.</p>:
          <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto p-1">{matches.map(src=>{
            const chosen=images.includes(src);
            return <button type="button" key={src} className={'relative rounded-lg overflow-hidden border-2 '+(chosen?'border-amber-600':'border-transparent')} title={src} aria-pressed={chosen}
              onClick={()=>chosen?photos(images.filter(v=>v!==src)):add([src])}>
              <img loading="lazy" src={src} alt={src.split('/').pop()} className="w-full aspect-square object-cover"/>
              {chosen && <span className="absolute top-1 left-1 rounded-full bg-black text-white text-xs px-2 py-1">{images.indexOf(src)+1}</span>}
            </button>;
          })}</div>}
      </div>}
      {images.map((file,i)=><div key={i} className="flex items-center gap-2 rounded-xl border p-2">
        <Preview file={file}/>
        <button type="button" className="text-xs font-semibold underline disabled:no-underline flex-1" disabled={!i} onClick={()=>photos(move(images,i,0))}>{i?'Set cover':'Cover'}</button>
        <button type="button" aria-label={'Move photo '+(i+1)+' up'} className={control} disabled={!i} onClick={()=>photos(move(images,i,i-1))}><ArrowUp size={16}/></button>
        <button type="button" aria-label={'Move photo '+(i+1)+' down'} className={control} disabled={i===images.length-1} onClick={()=>photos(move(images,i,i+1))}><ArrowDown size={16}/></button>
        <button type="button" aria-label={'Remove photo '+(i+1)} className={control} onClick={()=>photos(images.filter((_,n)=>n!==i))}><X size={16}/></button>
      </div>)}
    </section>
    <section className="space-y-3">
      <h3 className="text-sm font-bold">Product FAQs</h3>
      {faqs.map((pair,i)=><div className="space-y-2 rounded-xl bg-stone-50 border p-3" key={i}>
        <div className="flex items-center justify-between"><b className="text-sm">FAQ {i+1}</b>
          <button type="button" className={control+' ml-auto'} aria-label="Move FAQ up" disabled={!i} onClick={()=>update({faqs:move(faqs,i,i-1)})}><ArrowUp size={16}/></button>
          <button type="button" className={control} aria-label="Move FAQ down" disabled={i===faqs.length-1} onClick={()=>update({faqs:move(faqs,i,i+1)})}><ArrowDown size={16}/></button>
          <button type="button" className="text-xs text-red-700" onClick={()=>update({faqs:faqs.filter((_,n)=>n!==i)})}>Remove</button>
        </div>
        {['question','answer'].map(key=>{
          const Field=key==='question'?'input':'textarea';
          return <label key={key} className="block text-sm capitalize">{key}
            <Field className={input+' block mt-1'} required maxLength={key==='question'?240:2000} value={pair[key]}
              onChange={e=>update({faqs:faqs.map((v,n)=>n===i?{...v,[key]:e.target.value}:v)})}/>
          </label>;
        })}
      </div>)}
      <button type="button" className={action} disabled={faqs.length>=20} onClick={()=>update({faqs:[...faqs,{question:'',answer:''}]})}>+ Add FAQ</button>
    </section>
  </fieldset>;
}
