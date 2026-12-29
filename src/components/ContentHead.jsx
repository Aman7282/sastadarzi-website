import {useEffect} from 'react';
import {metadata,schemaText} from '../../shared/content';

export default function ContentHead({item,article=false}) {
  useEffect(()=>{
    const {title,url,tags,schema}=metadata(item,article);
    const previous=document.title;
    document.title=title;
    const changed=[];
    for(const [key,value] of Object.entries({...tags,canonical:url})){
      const link=key==='canonical';
      const attr=link?'rel':key.startsWith('og:')?'property':'name';
      const selector=link?'link':'meta';
      const old=document.head.querySelector(selector+'['+attr+'="'+key+'"]') ||
        document.head.querySelector('meta[property="'+key+'"]');
      const node=document.createElement(selector);
      node.setAttribute(attr,key);
      node.setAttribute(link?'href':'content',value);
      if(old)old.replaceWith(node);else document.head.append(node);
      changed.push(()=>old?node.replaceWith(old):node.remove());
    }
    const script=document.getElementById('cms-schema') || document.createElement('script');
    script.id='cms-schema';script.type='application/ld+json';script.textContent=schemaText(schema);
    document.head.append(script);
    return ()=>{document.title=previous;script.remove();changed.forEach(restore=>restore());};
  },[item,article]);
  return null;
}
