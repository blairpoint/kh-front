'use client';

import { useState, useEffect } from 'react';

export default function DebugPage() {
  const [clientCookies, setClientCookies] = useState('');
  const [handshakeState, setHandshakeState] = useState('');
  const [apiDiagnostics, setApiDiagnostics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDiagnostics = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Client Cookie States
      setClientCookies(document.cookie);
      
      // 2. Fetch sessionStorage state
      const handshake = sessionStorage.getItem('kohartist_handshake') || 'NOT FOUND / INACTIVE';
      setHandshakeState(handshake);

      // 3. Fetch Server DB diagnostics
      const res = await fetch('https://dev.kohartist.com/api/artist/debug-session');
      if (!res.ok) throw new Error(`Backend diagnostic API failed (HTTP ${res.status})`);
      const data = await res.json();
      setApiDiagnostics(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to retrieve server diagnostic reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const handleFixSession = () => {
    // Clear cookies & Handshakes
    document.cookie = 'kohartist_session=; path=/; max-age=0; SameSite=Lax';
    sessionStorage.removeItem('kohartist_handshake');
    alert('Browser cookies and tab handshakes cleared! Redirecting to home...');
    window.location.href = '/';
  };

  return (
    <div style={{
      fontFamily: 'monospace',
      minHeight: '100vh',
      backgroundColor: '#07070a',
      color: '#f1f1f4',
      padding: '40px 20px',
      boxSizing: 'border-box'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', spaceY: '30px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #27272a', paddingBottom: '20px', marginBottom: '30px' }}>
          <div>
            <h1 style={{ color: '#ffffff', fontSize: '24px', fontWeight: '900', margin: 0, tracking: '-0.05em' }}>Kohartist Session Debug Agent</h1>
            <p style={{ color: '#71717a', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '5px' }}>Automated State & Database Audit Console</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={fetchDiagnostics} style={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', color: '#ffffff', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
              Refresh Status
            </button>
            <button onClick={handleFixSession} style={{ backgroundColor: '#ef4444', border: 'none', color: '#ffffff', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
              Force Session Reset
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <p style={{ color: '#f97316', fontSize: '14px', fontWeight: 'bold' }}>[ MONITORING AGENT ] Running active diagnostics...</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

            {/* General Health Status */}
            <div style={{
              padding: '20px',
              borderRadius: '12px',
              backgroundColor: apiDiagnostics?.status === 'HEALTHY' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)',
              border: `1px solid ${apiDiagnostics?.status === 'HEALTHY' ? '#10b981' : '#ef4444'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <span style={{ fontSize: '11px', color: '#71717a', textTransform: 'uppercase' }}>Session Health Status</span>
                <h2 style={{ fontSize: '22px', fontWeight: 'black', color: apiDiagnostics?.status === 'HEALTHY' ? '#10b981' : '#f97316', margin: '5px 0 0' }}>
                  {apiDiagnostics?.status || 'UNKNOWN'}
                </h2>
              </div>
              <div style={{ fontSize: '10px', color: '#71717a' }}>
                LAST CHECK: {new Date(apiDiagnostics?.timestamp || Date.now()).toLocaleTimeString()}
              </div>
            </div>

            {error && (
              <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#f87171', fontSize: '13px' }}>
                <strong>DIAGNOSTIC ERROR:</strong> {error}
              </div>
            )}

            {/* State Matrix Table */}
            <div style={{ backgroundColor: '#0f0f13', borderRadius: '12px', border: '1px solid #27272a', overflow: 'hidden' }}>
              <div style={{ padding: '15px 20px', borderBottom: '1px solid #27272a', backgroundColor: '#14141a' }}>
                <h3 style={{ margin: 0, fontSize: '13px', color: '#ffffff' }}>Comparative State Matrix</h3>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #27272a' }}>
                    <td style={{ padding: '15px 20px', color: '#71717a', width: '250px' }}>Cookie (kohartist_session)</td>
                    <td style={{ padding: '15px 20px', color: clientCookies.includes('kohartist_session') ? '#10b981' : '#f97316', fontWeight: 'bold' }}>
                      {clientCookies.includes('kohartist_session') ? 'ACTIVE / PRESENT' : 'MISSING / EXPIRED'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #27272a' }}>
                    <td style={{ padding: '15px 20px', color: '#71717a' }}>sessionStorage Handshake</td>
                    <td style={{ padding: '15px 20px', color: handshakeState === 'active' ? '#10b981' : '#f97316', fontWeight: 'bold' }}>
                      {handshakeState.toUpperCase()}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #27272a' }}>
                    <td style={{ padding: '15px 20px', color: '#71717a' }}>Database Record Status</td>
                    <td style={{ padding: '15px 20px', color: apiDiagnostics?.databaseState?.sessionFound ? '#10b981' : '#f97316', fontWeight: 'bold' }}>
                      {apiDiagnostics?.databaseState?.sessionFound ? 'SESSION TOKEN VALIDATED IN POSTGRES' : 'NOT FOUND IN POSTGRESQL'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #27272a' }}>
                    <td style={{ padding: '15px 20px', color: '#71717a' }}>Session Expiration</td>
                    <td style={{ padding: '15px 20px', color: apiDiagnostics?.databaseState?.isExpired === false ? '#10b981' : '#71717a' }}>
                      {apiDiagnostics?.databaseState?.expiresAt ? `Expires: ${new Date(apiDiagnostics.databaseState.expiresAt).toLocaleString()}` : 'N/A'}
                    </td>
                  </tr>
                  {apiDiagnostics?.databaseState?.artist && (
                    <tr>
                      <td style={{ padding: '15px 20px', color: '#71717a' }}>Authenticated Profile</td>
                      <td style={{ padding: '15px 20px' }}>
                        <span style={{ color: '#ffffff', fontWeight: 'bold' }}>{apiDiagnostics.databaseState.artist.name}</span>
                        <span style={{ color: '#71717a', marginLeft: '10px' }}>({apiDiagnostics.databaseState.artist.contact})</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mismatches and Discrepancies */}
            {apiDiagnostics?.mismatches && apiDiagnostics.mismatches.length > 0 && (
              <div style={{ backgroundColor: 'rgba(249,115,22,0.03)', borderRadius: '12px', border: '1px solid #f97316', overflow: 'hidden' }}>
                <div style={{ padding: '15px 20px', borderBottom: '1px solid #f97316', backgroundColor: 'rgba(249,115,22,0.06)' }}>
                  <h3 style={{ margin: 0, fontSize: '13px', color: '#f97316', fontWeight: 'bold' }}>Detected Session Mismatches ({apiDiagnostics.mismatches.length})</h3>
                </div>
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {apiDiagnostics.mismatches.map((m, idx) => (
                    <div key={idx} style={{ fontSize: '12px', color: '#f1f1f4', display: 'flex', gap: '8px' }}>
                      <span style={{ color: '#f97316' }}>✕</span>
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {apiDiagnostics?.recommendations && apiDiagnostics.recommendations.length > 0 && (
              <div style={{ backgroundColor: '#14141a', borderRadius: '12px', border: '1px solid #27272a', overflow: 'hidden' }}>
                <div style={{ padding: '15px 20px', borderBottom: '1px solid #27272a', backgroundColor: '#181822' }}>
                  <h3 style={{ margin: 0, fontSize: '13px', color: '#ffffff' }}>Debug Agent Recommendations</h3>
                </div>
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {apiDiagnostics.recommendations.map((r, idx) => (
                    <div key={idx} style={{ fontSize: '12px', color: '#a1a1aa', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <span style={{ color: '#f97316', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>Recommendation {idx + 1}</span>
                      <span style={{ color: '#ffffff', fontWeight: 'bold' }}>{r}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
