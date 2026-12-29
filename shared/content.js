export const productOptions = {custom:'Customise',rtw:'Ready to wear',rts:'Ready to ship'};
export function parseDetails(value) {
  if (typeof value !== 'string') return value || {};
  try { return JSON.parse(value) || {}; } catch {return {};}
}
export const origin='https://sastadarzi.com';
export function metadata(item, article) {
  const d=parseDetails(item.details);
  const name=article?item.title:item.name;
  const path=d.canonical || (article?'/blog/':'/shop/')+item.slug;
  const url=origin+path;
  const title=d.metaTitle || (name || 'Untitled')+' | SastaDarzi';
  const description=d.metaDescription || (item.excerpt || item.description || '').slice(0,160);
  const images=article?[item.imageUrl]:parseDetails(item.images);
  const image=(Array.isArray(images)?images:[]).filter(src=>typeof src==='string'&&src).map(src=>new URL(src,origin).href);
  const date=value=>value?new Date(value).toISOString():undefined;
  const schema={
    '@context':'https://schema.org',url,description:article?item.excerpt:item.description,
    image:image.length?image:undefined,
    ...(article?{
      '@type':'BlogPosting',headline:name,mainEntityOfPage:url,
      author:{'@type':item.author==='SastaDarzi'?'Organization':'Person',name:item.author,url:d.authorUrl || undefined},
      publisher:{'@type':'Organization',name:'SastaDarzi',url:origin},
      articleSection:item.category,keywords:d.tags,datePublished:date(item.publishedAt),dateModified:date(item.updatedAt)
    }:{
      '@type':'Product',name,sku:item.sku,mpn:d.mpn,category:item.categoryName || undefined,
      brand:d.brand?{'@type':'Brand',name:d.brand}:undefined,material:d.material,color:d.color,
      offers:{'@type':'Offer',url,priceCurrency:'PKR',price:Number(item.price),availability:'https://schema.org/'+(Number(item.stock)>0?'InStock':'OutOfStock')}
    })
  };
  const socialTitle=d.socialTitle || title, socialDescription=d.socialDescription || description;
  const tags={description,robots:d.noindex?'noindex,follow':'index,follow',
    'og:type':article?'article':'product','og:title':socialTitle,'og:description':socialDescription,'og:url':url,
    'og:image':image[0] || origin+'/logo.png','twitter:card':'summary_large_image',
    'twitter:title':socialTitle,'twitter:description':socialDescription,'twitter:image':image[0] || origin+'/logo.png'};
  return {title,url,tags,schema};
}
export const schemaText=schema=>JSON.stringify(schema).replaceAll('<','\\u003c');
