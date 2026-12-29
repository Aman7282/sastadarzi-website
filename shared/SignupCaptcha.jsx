import React, { useEffect, useState } from 'react';

export default function SignupCaptcha() {
  const [version, reload] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/app/signup-captcha', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.id || !data.image) throw new Error(data.error || 'Refresh the image to try again.');
        if (!controller.signal.aborted) setChallenge(data);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [version]);
  function refresh() {
    setError('');
    setChallenge(null);
    reload(n => n + 1);
  }
  return (
    <fieldset style={{background:'#fff',color:'#292524',border:'1px solid #d6d3d1',borderRadius:12,padding:14}}>
      <label htmlFor="captchaAnswer" style={{fontWeight:600}}>Enter the six characters in the image</label>
      <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,minHeight:76}}>
        {challenge && <img src={challenge.image} width="220" height="72" alt="Registration challenge" />}
        {!challenge && !error && <span>Loading image?</span>}
        <button type="button" onClick={refresh} style={{color:'#78520d',textDecoration:'underline'}}>New image</button>
      </div>
      {error && <p role="alert" style={{color:'#b91c1c'}}>{error}</p>}
      <input type="hidden" name="captchaId" value={challenge?.id || ''} />
      <input key={version} id="captchaAnswer" name="captchaAnswer" required minLength={6} maxLength={6}
        pattern={challenge ? '[a-zA-Z0-9]{6}' : '(?!)'} autoComplete="off" spellCheck={false}
        style={{width:'100%',border:'1px solid #a8a29e',padding:10,borderRadius:8,background:'#fff',color:'#111',textTransform:'uppercase',letterSpacing:4}} />
      <small>Case insensitive. Valid for 5 minutes.</small>
    </fieldset>
  );
}
