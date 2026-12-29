import React from 'react';
import {metadata,parseDetails} from '../../shared/content';

const common=[['metaTitle','SEO title',90],['metaDescription','Meta description',200],['canonical','Canonical path override',500],['focus','Focus phrase (editorial)',120],['alt','Cover image alt text',200],['socialTitle','Social title',100],['socialDescription','Social description',250]];
const product=[['brand','Brand',100],['material','Fabric or material',150],['color','Colour',100],['fit','Fit and sizing',200],['mpn','Manufacturer part number',100],['care','Care instructions',600],['delivery','Delivery details',600],['returns','Returns and exchanges',600]];
const blog=[['tags','Tags, separated by commas',300],['bio','Author biography',600],['authorUrl','Author profile URL',500],['takeaways','Key takeaways, one per line',1500]];
export default function CmsFields({form,setForm,article=false,slug}) {
  const d=parseDetails(form.details);
  const update=(key,value)=>setForm({...form,details:{...d,[key]:value}});
  const preview=metadata({...form,slug:form.slug||slug},article);
  function field([key,label,max]){
    const Input=max>=200 && key!=='canonical' && key!=='authorUrl'?'textarea':'input';
    return <label key={key} className="block text-sm font-semibold">{label}
      <Input className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal" maxLength={max} value={d[key]||''}
        placeholder={key==='canonical'?new URL(preview.url).pathname:undefined}
        onChange={e=>update(key,e.target.value)} />
      {key.startsWith('meta') && <span className="text-xs text-gray-500">{(d[key]||'').length} / {max}</span>}
    </label>;
  }
  return <>
    <details className="rounded-xl border border-gray-200 p-4">
      <summary className="cursor-pointer font-bold">{article?'Author, tags and takeaways':'Specifications, care and delivery'}</summary>
      <div className="space-y-3 mt-4">{(article?blog:product).map(field)}</div>
    </details>
    <details className="rounded-xl border border-gray-200 p-4">
      <summary className="cursor-pointer font-bold">Search, sharing and structured data</summary>
      <div className="space-y-3 mt-4">
        <div className="p-3 rounded-lg bg-slate-50 break-words">
          <p className="text-xs text-green-800">{preview.url}</p>
          <p className="text-lg text-blue-800">{preview.title}</p>
          <p className="text-sm">{preview.tags.description}</p>
        </div>
        {common.map(field)}
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={!!d.noindex} onChange={e=>update('noindex',e.target.checked)} />Exclude from search results and sitemap</label>
        <p className="text-xs text-gray-600">Leave overrides blank to use the page content. Prices, availability and publication dates come from saved records.</p>
        <details><summary className="cursor-pointer text-sm font-bold">{preview.schema['@type']} JSON-LD preview</summary>
          <pre className="text-xs overflow-auto max-h-72 bg-gray-900 text-white p-3 rounded-lg">{JSON.stringify(preview.schema,null,2)}</pre>
        </details>
      </div>
    </details>
  </>;
}
