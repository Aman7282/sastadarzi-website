import React,{useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Expand,ShoppingBag,X} from 'lucide-react';
import {parseDetails,productOptions} from '../../shared/content';

export function ProductTags({product}){
  const tags=parseDetails(product.details).options||[];
  if(!tags.length)return null;
  return <div className="flex flex-wrap gap-2 mt-3">
    {tags.map(key=><span key={key} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">{productOptions[key]}</span>)}
  </div>;
}

export default function ProductGallery({images,alt}){
  const [index,select]=useState(0);
  const dialog=useRef(null);
  const start=useRef(null);
  const count=images.length;
  if(!count)return <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-white"><ShoppingBag size={56}/></div>;
  const step=n=>select(i=>(i+n+count)%count);
  const handlers={
    onKeyDown:e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);},
    onTouchStart:e=>{start.current=e.touches[0].clientX;},
    onTouchEnd:e=>{
      if(start.current===null)return;
      const dx=e.changedTouches[0].clientX-start.current;
      if(Math.abs(dx)>50)step(dx<0?1:-1);
      start.current=null;
    }
  };
  const controls=count>1 && <>
    {[-1,1].map(n=><button type="button" key={n} aria-label={n<0?'Previous photo':'Next photo'} onClick={()=>step(n)}
      className={'absolute top-1/2 -translate-y-1/2 rounded-full shadow bg-white text-black p-2 '+(n<0?'left-3':'right-3')}>{n<0?<ChevronLeft/>:<ChevronRight/>}</button>)}
    <span aria-live="polite" className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{index+1} / {count}</span>
  </>;
  return <section aria-label="Product photos" className="min-w-0 space-y-3">
    <div {...handlers} className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-white border">
      <button type="button" aria-label="Enlarge photo" className="w-full h-full cursor-zoom-in" onClick={()=>dialog.current.showModal()}>
        <img src={images[index]} alt={alt+' - photo '+(index+1)} className="w-full h-full object-contain"/>
        <Expand className="absolute right-3 top-3 bg-white rounded-full p-2" size={38}/>
      </button>
      {controls}
    </div>
    {count>1 && <div className="flex gap-2 overflow-x-auto pb-2">{images.map((src,i)=>
      <button type="button" key={i} aria-label={'Show photo '+(i+1)} aria-pressed={i===index} onClick={()=>select(i)}
        className={'w-20 shrink-0 aspect-square rounded-xl overflow-hidden border-2 '+(index===i?'border-amber-600':'border-transparent')}>
        <img alt="" src={src} className="w-full h-full object-cover"/>
      </button>)}</div>}
    <dialog ref={dialog} {...handlers} className="m-auto relative bg-black backdrop:bg-black/90" aria-label="Enlarged product photo">
      <img src={images[index]} alt={alt} className="h-[90vh] w-[92vw] object-contain"/>
      <button type="button" className="absolute right-3 top-3 rounded-full bg-white p-2" aria-label="Close photo" onClick={()=>dialog.current.close()}><X/></button>
      {controls}
    </dialog>
  </section>;
}
