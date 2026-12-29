import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ContentHead from '../components/ContentHead';
import {parseDetails} from '../../shared/content';
import { api } from '../shop/api';

export default function BlogPostPage() {
  const { slug } = useParams();
  const [postData, setPostData] = useState({ slug: '', post: null, error: '' });

  useEffect(() => {
    let active = true;
    api(`/blog/${encodeURIComponent(slug)}`)
      .then(({ post: result }) => {
        if (active) setPostData({ slug, post: result, error: '' });
      })
      .catch((requestError) => {
        if (active) setPostData({ slug, post: null, error: requestError.message });
      });
    return () => { active = false; };
  }, [slug]);

  const post = postData.slug === slug ? postData.post : null;
  const error = postData.slug === slug ? postData.error : '';
  const loading = postData.slug !== slug;

  if (loading) return <div className="min-h-[65vh] flex items-center justify-center text-gray-500">Loading article...</div>;
  if (error || !post) {
    return (
      <div className="min-h-[65vh] bg-[#1a1a1a] text-white flex flex-col items-center justify-center px-6 text-center">
        <p role="alert">{error || 'Article not found.'}</p>
        <Link to="/blog-ladies-tailoring-tips-lahore" className="mt-4 text-[#D4AF37] underline">Back to the blog</Link>
      </div>
    );
  }

  const d=parseDetails(post.details);
  return (
    <article className="min-h-screen bg-[#1a1a1a] text-white pt-32 pb-20">
      <ContentHead article item={post} />
      <div className="max-w-3xl mx-auto px-6">
        <Link to="/blog-ladies-tailoring-tips-lahore" className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-[#D4AF37]"><ArrowLeft className="w-4 h-4" /> All articles</Link>
        <p className="mt-8 text-xs uppercase tracking-[0.2em] text-[#D4AF37]">{post.category}</p>
        <h1 className="mt-3 text-3xl md:text-5xl font-bold font-serif leading-tight">{post.title}</h1>
        <p className="mt-4 text-gray-300">{post.excerpt}</p>
        <p className="mt-4 text-xs text-gray-500">By {post.author} · {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : ''}</p>
        {post.imageUrl && <img src={post.imageUrl} alt={d.alt||post.title} className="mt-8 w-full max-h-[520px] rounded-2xl object-cover" />}
        {d.takeaways && <aside className="mt-6 border-l-2 border-amber-400 pl-5"><h2 className="font-bold">Key takeaways</h2><ul className="list-disc pl-5">{d.takeaways.split('\n').filter(Boolean).map((v,i)=><li key={i}>{v}</li>)}</ul></aside>}
        <div className="mt-9 whitespace-pre-line leading-8 text-gray-200">{post.body.split('\n').map((line,i)=>{
          if (line.startsWith('### ')) return <h3 key={i} className="mt-6 font-bold text-xl">{line.slice(4)}</h3>;
          if (line.startsWith('## ')) return <h2 key={i} className="mt-9 mb-2 font-bold text-2xl">{line.slice(3)}</h2>;
          if (line.startsWith('- ')) return <ul key={i} className="list-disc pl-6"><li>{line.slice(2)}</li></ul>;
          return line?<p key={i}>{line}</p>:<br key={i}/>;
        })}</div>
        {d.tags && <p className="mt-6 text-sm text-amber-300">{d.tags}</p>}
        {d.bio && <aside className="mt-6 border-t border-gray-600 pt-4"><b>About {post.author}</b><p>{d.bio}</p></aside>}
        <Link to="/book-ladies-tailor-appointment-lahore" className="mt-10 inline-flex rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-bold text-black">Book custom stitching</Link>
      </div>
    </article>
  );
}
