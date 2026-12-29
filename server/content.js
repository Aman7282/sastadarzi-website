import {readFile} from 'node:fs/promises';
import {pool} from './db.js';
import {metadata,origin,parseDetails,schemaText} from '../shared/content.js';

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function publicContent(app) {
  app.get('/sitemap.xml',async(req,res)=>{
    const base=await readFile('dist/sitemap.xml','utf8');
    const [rows]=await pool.query("SELECT 'shop' AS kind,slug,details,updated_at FROM shop_products WHERE active=1 UNION ALL SELECT 'blog',slug,details,updated_at FROM shop_blog_posts WHERE status='published'");
    const entries=rows.map(r=>{
      const d=parseDetails(r.details);
      const path='/'+r.kind+'/'+r.slug;
      if (d.noindex || (d.canonical && d.canonical!==path)) return '';
      return '<url><loc>'+escape(origin+path)+'</loc><lastmod>'+new Date(r.updated_at).toISOString()+'</lastmod></url>';
    }).join('\n');
    res.type('xml').send(base.replace('</urlset>','<url><loc>'+origin+'/contact</loc></url>\n'+entries+'\n</urlset>'));
  });
  app.get(['/shop/:slug','/blog/:slug'],async(req,res)=>{
    const article=req.path.startsWith('/blog/');
    const [[item]]=await pool.execute(article?
      "SELECT *,image_url imageUrl,published_at publishedAt,updated_at updatedAt FROM shop_blog_posts WHERE slug=? AND status='published'":
      'SELECT p.*,c.name categoryName FROM shop_products p LEFT JOIN shop_categories c ON c.id=p.category_id WHERE p.slug=? AND p.active=1',[req.params.slug]);
    const html=await readFile('dist/index.html','utf8');
    if (!item) return res.status(404).set('X-Robots-Tag','noindex').type('html').send(html);
    const {title,url,tags,schema}=metadata(item,article);
    const head=['<title>'+escape(title)+'</title>','<link rel="canonical" href="'+escape(url)+'">',
      ...Object.entries(tags).map(([key,value])=>'<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+escape(value)+'">'),
      '<script id="cms-schema" type="application/ld+json">'+schemaText(schema)+'</script>'].join('\n');
    res.type('html').send(html.replace(/<title>[^]*?<\/title>|<link rel="canonical"[^>]*>|<meta (?:name|property)="(?:description|robots|keywords|og:[^"]+|twitter:[^"]+)"[^>]*>/gi,'').replace('</head>',()=>head+'\n</head>'));
  });
}
