import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import SignupCaptcha from '../../shared/SignupCaptcha';
import SEOHead from '../components/SEOHead';
import {api} from '../shop/api';

export default function ContactPage(){
  const [ref,setRef]=useState('');
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  const [version,reload]=useState(0);
  async function submit(e){
    e.preventDefault();
    setPending(true);
    setError('');
    const data=Object.fromEntries(new FormData(e.currentTarget));
    try{
      const result=await api('/inquiries',{method:'POST',body:JSON.stringify({...data,kind:'contact'})});
      setRef(result.reference);
    }catch(err){setError(err.message);reload(n=>n+1);}
    finally{setPending(false);}
  }
  const input="block mt-1 w-full rounded-lg border border-gray-300 text-black px-3 py-3";
  return <div className="bg-[#f7f5ef] text-gray-900 pt-32 pb-16 px-5">
    <SEOHead title="Contact SastaDarzi | Lahore tailoring enquiries" description="Ask our Lahore studio about stitching, alterations and orders." canonicalPath="/contact"/>
    <div className="max-w-2xl mx-auto">
      <h1 className="font-serif font-bold text-4xl">Contact our studio</h1>
      <p className="mt-3">For a shop visit or home pickup, <Link className="underline" to="/book-ladies-tailor-appointment-lahore">book an appointment</Link>.</p>
      {ref?<div role="status" className="bg-white p-8 mt-6 rounded-xl">Message received. Your reference is <strong>{ref}</strong>. We?ll follow up using the contact details you provided.</div>:
      <form onSubmit={submit} className="mt-6 bg-white p-6 rounded-xl space-y-4">
        <label className="block">Full name<input className={input} name="fullName" required maxLength={120} autoComplete="name"/></label>
        <label className="block">Phone number<input className={input} name="phone" type="tel" required maxLength={32} autoComplete="tel"/></label>
        <label className="block">Email (optional)<input className={input} type="email" name="email" maxLength={190} autoComplete="email"/></label>
        <label className="block">Subject<input className={input} name="subject" maxLength={150}/></label>
        <label className="block">Your message<textarea className={input} required rows={5} name="designNotes" maxLength={4000}/></label>
        <SignupCaptcha key={version}/>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={pending} className="bg-[#D4AF37] rounded-lg w-full py-3 font-bold">{pending?'Sending?':'Send message'}</button>
      </form>}
    </div>
  </div>;
}
