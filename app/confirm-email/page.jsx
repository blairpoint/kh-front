'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [artistName, setArtistName] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('verifying'); // 'verifying', 'form', 'success', 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [email, setEmail] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMsg('Invalid or missing verification token.');
      return;
    }

    // Verify token validity
    fetch(`/api/confirm-email?token=${token}`)
      .then(res => {
        if (!res.ok) throw new Error('Verification token has expired or is invalid.');
        return res.json();
      })
      .then(data => {
        setEmail(data.email);
        setStatus('form');
      })
      .catch(err => {
        setStatus('error');
        setErrorMsg(err.message || 'Token verification failed.');
      });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!artistName.trim()) {
      setErrorMsg('Artist/Stage Name is required.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/confirm-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, artistName: artistName.trim() })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to complete registration.');

      setGeneratedCode(data.uniqueCode);
      setStatus('success');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to confirm email and set password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      fontFamily: 'system-ui, sans-serif',
      minHeight: '100vh',
      backgroundColor: '#07070a',
      color: '#f1f1f4',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background gradients */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        left: '-10%',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        backgroundColor: 'rgba(249, 115, 22, 0.08)',
        filter: 'blur(100px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-10%',
        right: '-10%',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        backgroundColor: 'rgba(124, 58, 237, 0.08)',
        filter: 'blur(100px)',
        pointerEvents: 'none'
      }} />

      <div style={{
        width: '100%',
        maxWidth: '460px',
        padding: '40px',
        borderRadius: '24px',
        backgroundColor: 'rgba(15, 15, 20, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
        zIndex: 10,
        textAlign: 'center'
      }}>
        {/* Header */}
        <div style={{ marginBottom: '30px' }}>
          <span style={{ fontSize: '26px', fontWeight: '900', letterSpacing: '-0.025em', color: '#ffffff' }}>Kohartist</span>
          <span style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#f97316', letterSpacing: '0.15em', marginTop: '4px', fontFamily: 'monospace' }}>EMAIL VERIFICATION & SIGNUP</span>
        </div>

        {status === 'verifying' && (
          <div style={{ padding: '20px 0' }}>
            <div style={{ width: '40px', height: '40px', border: '4px solid rgba(249, 115, 22, 0.1)', borderTopColor: '#f97316', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }} />
            <p style={{ fontSize: '14px', color: '#a1a1aa' }}>Verifying your secure token...</p>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <span style={{ fontSize: '24px', color: '#ef4444' }}>✕</span>
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#ffffff', marginBottom: '10px' }}>Verification Failed</h3>
            <p style={{ fontSize: '13px', color: '#a1a1aa', lineHeight: '1.6', marginBottom: '25px' }}>{errorMsg}</p>
            <button onClick={() => router.push('/')} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: 'none', backgroundColor: '#f97316', color: '#ffffff', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', textTransform: 'uppercase', tracking: '0.05em' }}>
              Back to Home
            </button>
          </div>
        )}

        {status === 'success' && (
          <div>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <span style={{ fontSize: '24px', color: '#10b981' }}>✓</span>
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#ffffff', marginBottom: '10px' }}>Email Verified!</h3>
            <p style={{ fontSize: '14px', color: '#a1a1aa', lineHeight: '1.6', marginBottom: '20px' }}>
              Congratulations <strong>{artistName}</strong>! Your Kohartist profile has been successfully created.
            </p>
            
            <div style={{ padding: '20px', borderRadius: '16px', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '25px', textAlign: 'left' }}>
              <div style={{ marginBottom: '15px' }}>
                <span style={{ display: 'block', fontSize: '9px', color: '#71717a', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Unique Artist Code</span>
                <span style={{ fontSize: '22px', fontWeight: 'black', color: '#f97316', fontFamily: 'monospace', tracking: '0.1em' }}>{generatedCode}</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '9px', color: '#71717a', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Personal Tipping URL</span>
                <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', wordBreak: 'break-all' }}>https://dev.kohartist.com/?ref={generatedCode}</span>
              </div>
            </div>

            <button onClick={() => router.push('/')} style={{ width: '100%', padding: '14px', borderRadius: '12px', border: 'none', backgroundColor: '#f97316', color: '#ffffff', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', textTransform: 'uppercase', tracking: '0.05em' }}>
              Go to Home & Log In
            </button>
          </div>
        )}

        {status === 'form' && (
          <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
            <div style={{ marginBottom: '25px', padding: '12px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
              <span style={{ display: 'block', fontSize: '9px', fontWeight: 'bold', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>CONFIRMING IDENTITY FOR</span>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#f97316', wordBreak: 'break-all' }}>{email}</span>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Your Stage / DJ Name</label>
              <input type="text" required value={artistName} onChange={e => setArtistName(e.target.value)} placeholder="e.g. DJ Spark" style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#ffffff', outline: 'none', boxSizing: 'border-box', fontSize: '14px', fontWeight: 'bold' }} />
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Create Secure Password</label>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#ffffff', outline: 'none', boxSizing: 'border-box', fontSize: '14px' }} />
            </div>

            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Confirm Password</label>
              <input type="password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#ffffff', outline: 'none', boxSizing: 'border-box', fontSize: '14px' }} />
            </div>

            {errorMsg && (
              <p style={{ color: '#f97316', fontSize: '12px', margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 'bold' }}>
                <span>⚠</span> {errorMsg}
              </p>
            )}

            <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', borderRadius: '12px', border: 'none', backgroundColor: '#f97316', color: '#ffffff', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', textTransform: 'uppercase', tracking: '0.05em', transition: 'all 0.2s', opacity: loading ? 0.6 : 1 }}>
              {loading ? 'Registering Profile...' : 'Verify & Complete Signup'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ConfirmEmailContent />
    </Suspense>
  );
}
