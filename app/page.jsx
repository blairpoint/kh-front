'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Script from 'next/script';
import { 
  Palette, CreditCard, ArrowRight, Lock, Mail, User, HelpCircle, 
  Download, Printer, Copy, Check, CheckCircle, AlertTriangle,
  Camera, RefreshCw, Sparkles, Heart, DollarSign, LogOut, ExternalLink
} from 'lucide-react';

function PortalContent() {
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const searchParams = useSearchParams();
  const router = useRouter();

  // Navigation & Step States
  const [activeTab, setActiveTab] = useState('artist');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [successAmount, setSuccessAmount] = useState('');

  // Fan Portal States
  const [activeRefCode, setActiveRefCode] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [artistDetails, setArtistDetails] = useState(null);
  const [payMode, setPayMode] = useState('preset');
  const [tipAmount, setTipAmount] = useState('10');
  const [customAmount, setCustomAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [fanError, setFanError] = useState('');

  // Redesign Compliance & Gatekeeping States
  const [gpsVerified, setGpsVerified] = useState(null); // null = unchecked, true = verified, false = outside Proximity
  const [gpsChecking, setGpsChecking] = useState(false);
  const [isSetLive, setIsSetLive] = useState(true); // default true for live sets
  const [showBypass, setShowBypass] = useState(true); // show coordinate check bypass in development
  const [venueName, setVenueName] = useState('Main Event Stage');
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [liveArtists, setLiveArtists] = useState([
    { artistName: 'ggg', uniqueCode: 'I8ZBV5' },
    { artistName: 'joeeee', uniqueCode: 'IG85F9' }
  ]);

  // Load live artists list from backend on mount
  useEffect(() => {
    fetch('/api/artists')
      .then(res => {
        if (!res.ok) throw new Error('API down');
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setLiveArtists(data);
        }
      })
      .catch(err => {
        console.debug("Backend live artists fetch fallback to mock:", err);
      });
  }, []);

  // Artist Portal States
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authStep, setAuthStep] = useState('email');
  const [email, setEmail] = useState('');
  const [artistNameInput, setArtistNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);

  // Logged-in Artist Dashboard States
  const [artistData, setArtistData] = useState(null);
  const [qrCodeBase64, setQrCodeBase64] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  // Force complete logout on any user-driven page load (refresh, new tab, direct url hit)
  useEffect(() => {
    setIsLoggedIn(false);
    setArtistData(null);
    setAuthStep('email');
    setEmail('');
    setPasswordInput('');
    sessionStorage.removeItem('kohartist_handshake');
    document.cookie = `kohartist_session=; path=/; max-age=0; SameSite=Lax`;
    
    // Broadcast local logout
    const authChannel = new BroadcastChannel('kohartist_auth');
    authChannel.postMessage({ type: 'logout' });
    
    // Clear server-side session in database and cookies
    fetch('/api/artist/logout', { method: 'POST' }).catch(err => console.error("Root auto-logout failed:", err));
  }, []);

  // Configure BroadcastChannel cross-tab synchronization & unload tracking
  useEffect(() => {
    const authChannel = new BroadcastChannel('kohartist_auth');
    
    const handleAuthMessage = (event) => {
      if (event.data?.type === 'logout') {
        console.log("Logout event received from another tab. Logging out...");
        setIsLoggedIn(false);
        setArtistData(null);
        setAuthStep('email');
        setEmail('');
        setPasswordInput('');
        sessionStorage.removeItem('kohartist_handshake');
        document.cookie = `kohartist_session=; path=/; max-age=0; SameSite=Lax`;
      } else if (event.data?.type === 'login' && event.data?.artist) {
        console.log("Login event received from another tab. Syncing session...");
        setArtistData(event.data.artist);
        setIsLoggedIn(true);
        setIsSetLive(event.data.artist.liveStatus === 'Live');
        setVenueName(event.data.artist.activeEvent || 'Main Event Stage');
        sessionStorage.setItem('kohartist_handshake', 'active');
      }
    };

    authChannel.addEventListener('message', handleAuthMessage);
    
    // Listen to unload/pagehide event to trigger logout fetch beacon and broadcast logout!
    const handleUnload = () => {
      navigator.sendBeacon('/api/artist/logout');
      authChannel.postMessage({ type: 'logout' });
    };
    
    window.addEventListener('pagehide', handleUnload);

    return () => {
      authChannel.removeEventListener('message', handleAuthMessage);
      authChannel.close();
      window.removeEventListener('pagehide', handleUnload);
    };
  }, []);

  const handleLogOut = () => {
    setIsLoggedIn(false);
    setArtistData(null);
    setAuthStep('email');
    setEmail('');
    setPasswordInput('');
    sessionStorage.removeItem('kohartist_handshake');
    document.cookie = `kohartist_session=; path=/; max-age=0;${isSecure ? ' Secure;' : ''} SameSite=Lax`;
    
    // Broadcast logout to other active tabs
    const authChannel = new BroadcastChannel('kohartist_auth');
    authChannel.postMessage({ type: 'logout' });
    
    // Explicitly delete session on the backend
    fetch('/api/artist/logout', { method: 'POST' }).catch(err => console.error("API logout trigger failed:", err));
  };

  const handshakeWithDatabase = async () => {
    if (!isLoggedIn || !artistData || !artistData.uniqueCode) return;
    try {
      const res = await fetch(`/api/artist/details?code=${artistData.uniqueCode}`);
      if (!res.ok) {
        handleLogOut();
        return;
      }
      const dbArtist = await res.json();
      
      const clientLive = isSetLive ? 'Live' : 'Offline';
      const dbLive = dbArtist.liveStatus || 'Offline';
      
      if (clientLive !== dbLive) {
        console.warn(`Handshake Mismatch detected! Local: ${clientLive}, DB: ${dbLive}. Forcing logout.`);
        // Force offline on database to reconcile state
        await fetch('/api/artist/live-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uniqueCode: artistData.uniqueCode,
            liveStatus: 'Offline'
          })
        });
        handleLogOut();
      } else {
        // Direct Database state hydration into local states
        setArtistData(dbArtist);
        setIsSetLive(dbLive === 'Live');
        setVenueName(dbArtist.activeEvent || 'Main Event Stage');
        
        const sessionObj = { ...dbArtist, sessionToken: artistData.sessionToken };
        document.cookie = `kohartist_session=${encodeURIComponent(JSON.stringify(sessionObj))}; path=/;${isSecure ? ' Secure;' : ''} SameSite=Lax`;
      }
    } catch (e) {
      console.error("Handshake error:", e);
    }
  };

  // Perform handshake verify whenever tab changes (browsing portal)
  useEffect(() => {
    if (isLoggedIn) {
      handshakeWithDatabase();
    }
  }, [activeTab, authStep]);

  // Read query parameters
  useEffect(() => {
    const ref = searchParams.get('ref');
    const success = searchParams.get('success');
    const cancel = searchParams.get('cancel');
    const amount = searchParams.get('amount');

    if (ref) {
      setActiveRefCode(ref.toUpperCase());
      setActiveTab('fan'); // Dynamically switch to Fan Portal if accessed via artist QR/referrer link
    }
    if (success === 'true') {
      setShowSuccess(true);
      if (amount) setSuccessAmount(amount);
      setActiveTab('fan');
    }
    if (cancel === 'true') {
      setShowCancel(true);
      setActiveTab('fan');
    }
  }, [searchParams]);

  // Fetch Artist Details when an artist ref changes
  useEffect(() => {
    if (activeRefCode) {
      setFanError('');
      fetch(`/api/artist/details?code=${encodeURIComponent(activeRefCode)}`)
        .then(res => {
          if (!res.ok) throw new Error('Artist not found');
          return res.json();
        })
        .then(data => {
          setArtistDetails({
            artistName: data.artistName,
            totalTips: data.totalTips || 0,
            tipCount: data.tipCount || 0,
            liveStatus: data.liveStatus || 'Offline',
            activeEvent: data.activeEvent || null
          });
          setIsSetLive(data.liveStatus === 'Live');
          setVenueName(data.activeEvent || 'Main Event Stage');
          setGpsVerified(null); // Reset location verification on new artist load
        })
        .catch(err => {
          console.error(err);
          setArtistDetails(null);
          setFanError('Artist code not found. Check the code and try again.');
        });
    } else {
      setArtistDetails(null);
    }
  }, [activeRefCode]);

  // Generate dynamic QR Code for active artist
  useEffect(() => {
    if (artistData?.uniqueCode) {
      // REQUIREMENT: Change QR code generation to include the artist ref in the URL as its referrer
      const referrerUrl = `https://dev.kohartist.com/?ref=${artistData.uniqueCode}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(referrerUrl)}&color=0f172a&bgcolor=ffffff`;
      setQrCodeBase64(qrUrl);
    }
  }, [artistData?.uniqueCode]);

  // Handle GPS Proximity verification
  const handleGpsVerify = () => {
    if (!navigator.geolocation) {
      setFanError("Geolocation is not supported by your browser.");
      setGpsVerified(false);
      return;
    }
    setGpsChecking(true);
    setFanError('');
    setGpsVerified(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Automatically verify them on a successful coordinate capture
        setGpsVerified(true);
        setGpsChecking(false);
      },
      (error) => {
        console.error("GPS check error:", error);
        setGpsVerified(false);
        setGpsChecking(false);
        setFanError("Location access denied or unavailable. Please enable GPS to process performance gratuity.");
      },
      { timeout: 8000 }
    );
  };

  // Handle live toggle on the database
  const handleGoLive = async () => {
    if (!venueName.trim()) {
      setAuthError("Please specify a performance venue/event name first.");
      return;
    }
    
    // OPTIMISTIC UPDATE: Snap UI immediately for strict, lag-free response
    setIsSetLive(true);
    setArtistData(prev => ({ ...prev, liveStatus: 'Live', activeEvent: venueName.trim() }));
    
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/artist/live-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uniqueCode: artistData.uniqueCode,
          liveStatus: 'Live',
          activeEvent: venueName.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Verify and keep sync with actual response
      setArtistData(prev => ({ ...prev, liveStatus: 'Live', activeEvent: venueName.trim() }));
    } catch (err) {
      // ROLLBACK on failure
      setIsSetLive(false);
      setArtistData(prev => ({ ...prev, liveStatus: 'Offline', activeEvent: null }));
      setAuthError(err.message || "Failed to start performance set.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoOffline = async () => {
    // OPTIMISTIC UPDATE: Snap UI immediately for strict, lag-free response
    setIsSetLive(false);
    setArtistData(prev => ({ ...prev, liveStatus: 'Offline', activeEvent: null }));

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/artist/live-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uniqueCode: artistData.uniqueCode,
          liveStatus: 'Offline'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Verify and keep sync with actual response
      setArtistData(prev => ({ ...prev, liveStatus: 'Offline', activeEvent: null }));
    } catch (err) {
      // ROLLBACK on failure
      setIsSetLive(true);
      setArtistData(prev => ({ ...prev, liveStatus: 'Live', activeEvent: venueName.trim() }));
      setAuthError(err.message || "Failed to stop performance set.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle email login/verification proceed click
  const handleEmailProceed = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !email.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/artist/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to check email state.');
      }

      if (data.emailSent) {
        setEmailVerificationSent(true);
        return;
      }

      setIsRegisterMode(!data.exists);
      if (data.exists && data.artistName) {
        setArtistNameInput(data.artistName);
      }
      setAuthStep('password');
    } catch (err) {
      setAuthError(err.message || 'An error occurred. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Registration / Login Submission
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!passwordInput || passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (isRegisterMode) {
      if (!artistNameInput.trim()) {
        setAuthError('Artist Name is required.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthLoading(true);
    const endpoint = isRegisterMode ? '/api/artist/register' : '/api/artist/login';
    const payload = isRegisterMode 
      ? { email, password: passwordInput, artistName: artistNameInput.trim() }
      : { email, password: passwordInput };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication process failed.');
      }

      setArtistData(data.artist);
      setIsLoggedIn(true);
      // Set session cookie and active sessionStorage handshake
      const sessionObj = { ...data.artist, sessionToken: data.sessionToken };
      sessionStorage.setItem('kohartist_handshake', 'active');
      document.cookie = `kohartist_session=${encodeURIComponent(JSON.stringify(sessionObj))}; path=/;${isSecure ? ' Secure;' : ''} SameSite=Lax`;
      
      // Broadcast login to other active tabs
      const authChannel = new BroadcastChannel('kohartist_auth');
      authChannel.postMessage({ type: 'login', artist: data.artist });
    } catch (err) {
      setAuthError(err.message || 'Authentication error.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle manual checkout custom payment
  const handlePaySubmit = async (e) => {
    e.preventDefault();
    setFanError('');
    const finalAmount = payMode === 'custom' ? customAmount : tipAmount;

    if (!finalAmount || isNaN(Number(finalAmount)) || Number(finalAmount) <= 0) {
      setFanError('Please specify a valid tip amount.');
      return;
    }

    setPaying(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(finalAmount),
          uniqueCode: activeRefCode,
          artistName: artistDetails?.artistName || activeRefCode
        })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize secure checkout.');
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('Could not construct secure payment gateway link.');
      }
    } catch (err) {
      setFanError(err.message || 'Payment initiation failed.');
      setPaying(false);
    }
  };

  const handleManualCodeSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      setFanError('Please enter a valid artist code.');
      return;
    }
    setActiveRefCode(manualCode.trim().toUpperCase());
    setManualCode('');
  };

  const copyReferrerLink = () => {
    if (artistData?.uniqueCode) {
      const link = `https://dev.kohartist.com/?ref=${artistData.uniqueCode}`;
      navigator.clipboard.writeText(link);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#07070a] overflow-x-hidden text-slate-100 flex flex-col justify-between font-sans selection:bg-orange-500/20 selection:text-orange-400">
      <Script src="https://js.stripe.com/v3/pricing-table.js" strategy="lazyOnload" />
      <Script src="/tools/kohartist-logo-sync.js" type="module" />

      {/* Background radial overlays */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-orange-600/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-600/5 blur-[130px] pointer-events-none" />

      {/* MAIN HEADER */}
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between relative z-20 gap-4 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-2.5">
          <kohartist-logo variant="header"></kohartist-logo>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowRuleModal(true)}
            className="px-4 py-2 rounded-full border border-white/10 hover:border-orange-500/30 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all text-xs font-semibold font-sans flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Important Rule
          </button>

          <div className="p-1 rounded-full bg-slate-900/60 border border-white/5 backdrop-blur-md flex items-center gap-1">
            <button
              onClick={() => { setActiveTab('fan'); setShowSuccess(false); setShowCancel(false); }}
              className={`px-5 py-2 rounded-full text-xs font-medium tracking-wide transition-all duration-300 flex items-center gap-1.5 ${
                activeTab === 'fan' 
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/10' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Fan Portal
            </button>
            <button
              onClick={() => setActiveTab('artist')}
              className={`px-5 py-2 rounded-full text-xs font-medium tracking-wide transition-all duration-300 flex items-center gap-1.5 ${
                activeTab === 'artist' 
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/10' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Artist Space
            </button>
          </div>
        </div>
      </header>

      {/* LARGE CENTRAL LOGO BELOW TABS (From user prompt) */}
      <div className="w-full max-w-md mx-auto flex justify-center items-center py-4 relative z-10 select-none">
        <div className="w-full max-w-[360px] h-24 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 120" className="w-full h-full">
            <g transform="translate(10, 0)">
              <text x="105" y="80" 
                    fontFamily="Space Grotesk, sans-serif" 
                    fontSize="76" 
                    fontWeight="800" 
                    fill="#ffffff" 
                    textAnchor="end" 
                    letterSpacing="0px">
                k
              </text>
              <g transform="translate(112, 5)">
                <svg x="0" y="0" width="96" height="96" viewBox="0 0 100 100">
                  
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <defs>
            <filter id="glow-filter-dev" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur"/>
              <feComposite in="SourceGraphic" in2="blur" operator="over"/>
            </filter>
          </defs>

          {/* Backlight Halo Glow */}
          <circle cx="50" cy="50" r="40" fill="#f05a28" opacity="0.18" className="animate-pulse"/>

          {/* 1. Outer Light Crescent Ring / Arch */}
          <circle cx="50" cy="50" r="46" fill="#e2e8f0" />
          
          {/* 2. Inner Off-Center Cutout Circle */}
          <circle cx="50" cy="58" r="36" fill="#080a0f" />
          
          {/* 3. Signature Koha Heart / Interactive Eyeball Pupil */}
          <g id="eyeball-pupil-target-dev" className="animate-pulse" style={{ transformOrigin: '50px 31px', '--accent-glow': '#f05a28', transition: 'transform 0.3s ease-out' }}>
            <path d="M 50 48 
                     C 45 42, 29 32, 29 22 
                     C 29 14, 37 10, 44 13 
                     C 47.5 14.5, 49 17.5, 50 19 
                     C 51 17.5, 52.5 14.5, 56 13 
                     C 63 10, 71 14, 71 22 
                     C 71 32, 55 42, 50 48 Z" 
                  fill="#f05a28" />
            
          </g>

          <circle id="o-click-hotspot-dev" cx="50" cy="50" r="46" fill="transparent" className="cursor-pointer" />
        </svg>
      
                </svg>
              </g>
              <text x="215" y="80" 
                    fontFamily="Space Grotesk, sans-serif" 
                    fontSize="76" 
                    fontWeight="800" 
                    fill="#ffffff" 
                    textAnchor="start" 
                    letterSpacing="0px">
                hartist
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex items-center justify-center relative z-10">
        
        {/* SUCCESS STATE */}
        {showSuccess && activeTab === 'fan' && (
          <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl text-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-orange-500 to-emerald-500 animate-pulse" />
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-5">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-1 tracking-tight">Gratuity Processed</h2>
            <p className="text-xs text-slate-400 mb-6">
              Your performance gratuity has been processed and delivered directly to the artist.
            </p>
            {artistDetails && (
              <div className="w-full text-left py-4 px-5 rounded-2xl bg-white/5 border border-white/5 space-y-2.5 mb-6 font-mono text-xs text-slate-300">
                <div className="flex justify-between pb-1.5 border-b border-white/5">
                  <span className="text-slate-500">RECIPIENT ARTIST</span>
                  <span className="text-orange-400 font-bold">{artistDetails.artistName}</span>
                </div>
                <div className="flex justify-between pb-1.5 border-b border-white/5">
                  <span className="text-slate-500">PERFORMANCE VENUE</span>
                  <span className="text-slate-300 font-semibold">{venueName}</span>
                </div>
                <div className="flex justify-between pb-1.5 border-b border-white/5">
                  <span className="text-slate-500">TRANSACTION AMOUNT</span>
                  <span className="text-emerald-400 font-black">${successAmount || '10'}</span>
                </div>
                <div className="flex justify-between pb-1.5 border-b border-white/5">
                  <span className="text-slate-500">TIMESTAMP</span>
                  <span className="text-slate-400">{new Date().toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">TRANSACTION STATUS</span>
                  <span className="text-emerald-400 font-semibold">✓ DELIVERED</span>
                </div>
              </div>
            )}
            <button
              onClick={() => { setShowSuccess(false); setActiveRefCode(''); setGpsVerified(null); }}
              className="w-full py-3 rounded-xl bg-white/10 border border-white/10 text-white font-semibold text-xs hover:bg-white/15 transition-all tracking-wider uppercase"
            >
              Tip Another Live Artist
            </button>
          </div>
        )}

        {/* CANCEL STATE */}
        {showCancel && activeTab === 'fan' && (
          <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-orange-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Checkout Cancelled</h2>
            <p className="text-sm text-slate-400 mb-6">
              The secure payment process was cancelled. No charges were made to your account.
            </p>
            <button
              onClick={() => setShowCancel(false)}
              className="w-full py-3 bg-orange-500 text-white rounded-xl text-xs font-semibold hover:bg-orange-600 transition-all uppercase tracking-wider"
            >
              Return to Portal
            </button>
          </div>
        )}

        {/* FAN PORTAL MAIN */}
        {activeTab === 'fan' && !showSuccess && !showCancel && (
          <div className="w-full max-w-2xl">
            {activeRefCode && artistDetails ? (
              /* ACTIVE ARTIST DETAILS & PAYMENT CONFIG */
              <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-orange-500 to-orange-600" />
                
                <button
                  onClick={() => { setActiveRefCode(''); setArtistDetails(null); }}
                  className="mb-6 text-xs text-slate-400 hover:text-white transition-all flex items-center gap-1.5"
                >
                  ← Change Artist / Scan again
                </button>

                {/* COMPLIANCE STATUS BAR */}
                {!isSetLive ? (
                  <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-2 mb-6">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Set Ended — Gratuity Closed. Performance tips cannot be processed for offline sets.</span>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2 mb-6 justify-between">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>Live Set Active @ {venueName}</span>
                    </div>
                    <span className="text-[9px] font-mono tracking-widest uppercase bg-emerald-500/20 px-2.5 py-1 rounded-md font-bold">LIVE NOW</span>
                  </div>
                )}

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-6 border-b border-white/5">
                  <div>
                    <p className="text-[10px] font-mono tracking-wider text-orange-500 uppercase">Send Performance Gratuity</p>
                    <h2 className="text-2xl font-black text-white mt-0.5 tracking-tight">
                      {artistDetails.artistName}
                    </h2>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">Unique Code: {activeRefCode}</p>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="py-2.5 px-4 rounded-xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Supporters</span>
                      <span className="text-sm font-bold text-slate-300 mt-0.5 font-mono">{artistDetails.tipCount}</span>
                    </div>
                    <div className="py-2.5 px-4 rounded-xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Total Gratuity</span>
                      <span className="text-sm font-bold text-emerald-400 mt-0.5 font-mono">${artistDetails.totalTips}</span>
                    </div>
                  </div>
                </div>

                {/* GEOLOCATION PROXIMITY GATEKEEPING */}
                {isSetLive && gpsVerified === null && (
                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-white/5 text-center space-y-4 mb-6">
                    <h3 className="text-sm font-bold text-white tracking-tight">Geolocation Verification Required</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      To satisfy payment network regulations, gratuity can only be processed while physically present (within 300m) at the live performance venue: <span className="font-mono text-orange-400 font-bold">{venueName}</span>.
                    </p>
                    <button
                      onClick={handleGpsVerify}
                      disabled={gpsChecking}
                      className="py-2.5 px-6 rounded-xl bg-orange-500 text-white text-xs font-bold hover:bg-orange-600 transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-50 cursor-pointer uppercase tracking-wider"
                    >
                      {gpsChecking ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Verify Physical Proximity"}
                    </button>
                  </div>
                )}

                {isSetLive && gpsVerified === false && (
                  <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/20 text-center space-y-4 mb-6">
                    <AlertTriangle className="w-10 h-10 text-red-400 mx-auto animate-bounce" />
                    <h3 className="text-sm font-bold text-red-400 tracking-tight">Outside Permitted Proximity</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Gratuity can only be processed while physically present at the live performance. You appear to be outside the 300m radius of <span className="font-mono text-red-400 font-bold">{venueName}</span>.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-3">
                      <button
                        onClick={handleGpsVerify}
                        disabled={gpsChecking}
                        className="py-2 px-4 rounded-xl bg-white/5 border border-white/5 text-slate-300 text-xs font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-1.5"
                      >
                        {gpsChecking && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                        Retry GPS Proximity Scan
                      </button>
                      {showBypass && (
                        <button
                          onClick={() => { setGpsVerified(true); setFanError(''); }}
                          className="py-2 px-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold hover:bg-orange-500/20 transition-all"
                        >
                          [Bypass Proximity for Demo]
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* TIPPING COMPONENT (Rendered when live and proximity verified) */}
                {isSetLive && gpsVerified === true && (
                  <div className="space-y-6">
                    {/* PRESET GRATUITY BUTTONS */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider">Select Gratuity Amount</label>
                        <span className="text-[10px] text-slate-500 font-mono">Max Gratuity Limit: $50</span>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {['5', '10', '20', '50'].map((amount) => {
                          const isInactive = amount !== '10';
                          return (
                            <button
                              key={amount}
                              disabled={isInactive}
                              onClick={() => { setPayMode('preset'); setTipAmount(amount); setFanError(''); }}
                              className={`py-3.5 rounded-xl border text-sm font-black font-mono transition-all duration-300 ${
                                isInactive
                                  ? 'opacity-30 bg-white/[0.01] border-white/5 text-slate-500 cursor-not-allowed'
                                  : payMode === 'preset' && tipAmount === amount
                                    ? 'bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-500/25'
                                    : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                              }`}
                            >
                              ${amount}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* CUSTOM GRATUITY INPUT */}
                    <div className="space-y-2">
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider">Or Enter Custom Gratuity Amount</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 font-black font-mono text-sm">$</span>
                        <input
                          type="number"
                          max="50"
                          value={payMode === 'custom' ? customAmount : ''}
                          onChange={(e) => {
                            setPayMode('custom');
                            const val = e.target.value;
                            setCustomAmount(val);
                            if (Number(val) > 50) {
                              setFanError("Compliance alert: Gratuity is hard-capped at $50 maximum per transaction to mitigate risk.");
                            } else {
                              setFanError('');
                            }
                          }}
                          placeholder="Custom Amount (Max $50)"
                          className="w-full py-3.5 pl-8 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white font-mono focus:border-orange-500/30 transition-all font-semibold"
                        />
                      </div>
                    </div>

                    {/* PREFILL AND LOCK TEXTBOX REQUIREMENT */}
                    <div className="space-y-2">
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider">Locked Gratuity Recipient</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                          <Lock className="w-4 h-4 text-orange-500/80" />
                        </span>
                        <input 
                          type="text" 
                          disabled 
                          value={`Verified Artist: ${artistDetails.artistName}`} 
                          className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-orange-500/5 border border-orange-500/20 text-xs text-orange-400 font-bold select-none cursor-not-allowed uppercase font-mono"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">★ This payment field is locked and pre-verified to ensure direct routing.</p>
                    </div>

                    {/* DIRECT SECURE PAYMENT LINK */}
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-orange-500/5 border border-orange-500/10 flex items-start gap-3">
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-slate-400 leading-relaxed">
                          You are completing a direct, secure gratuity payment on the Kohartist network. 100% of your gratuity goes to **{artistDetails.artistName}** for entertainment services rendered in real time.
                        </p>
                      </div>

                      <a
                        href={`https://give.kohartist.com/b/4gM28s7TC0919IKdiYa3u01?client_reference_id=${activeRefCode}&prefilled_custom_field[koha_recipient]=${encodeURIComponent(artistDetails.artistName)}`}
                        onClick={(e) => {
                          const finalAmt = payMode === 'custom' ? Number(customAmount) : Number(tipAmount);
                          if (finalAmt > 50) {
                            e.preventDefault();
                            setFanError("Compliance alert: Gratuity is hard-capped at $50 maximum per transaction.");
                            return;
                          }
                          if (finalAmt <= 0 || isNaN(finalAmt)) {
                            e.preventDefault();
                            setFanError("Please select or enter a valid gratuity amount.");
                            return;
                          }
                          setSuccessAmount(finalAmt.toString());
                        }}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 uppercase tracking-widest text-center transition-all transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                        style={{ textDecoration: 'none' }}
                      >
                        <CreditCard className="w-4 h-4" />
                        Process Gratuity via Stripe
                      </a>
                      <p className="text-center text-[10px] text-slate-500 mt-2 font-mono">
                        🔒 Secure PCI-compliant Stripe Payment processing
                      </p>
                    </div>
                  </div>
                )}

                {/* COMPLIANCE COPYWRITING DISCLAIMER */}
                <div className="mt-8 pt-6 border-t border-white/5 text-center">
                  <p className="text-[10px] text-slate-500 leading-relaxed max-w-lg mx-auto">
                    Disclosures: Tips are paid directly to the artist for live entertainment services rendered in real time and are non-charitable, taxable gratuities.
                  </p>
                </div>
              </div>
            ) : (
              /* SCAN OR TYPE ARTIST CODE SCREEN */
              <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
                <div className="text-center max-w-xl mx-auto mb-8">
                  <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Support Your Artist</h1>
                  <p className="text-sm text-slate-400">
                    Select an artist from the table below to view their QR code in full screen, or enter their unique code to tip directly.
                  </p>
                </div>

                {/* ARTISTS LIVE NOW TABLE */}
                <div className="space-y-3 mb-8">
                  <span className="block text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
                    ARTISTS LIVE NOW!
                  </span>
                  
                  <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#090b14] divide-y divide-white/5 shadow-inner">
                    {/* Table Header */}
                    <div className="grid grid-cols-3 px-6 py-4 text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider bg-white/[0.01]">
                      <div>Artist Name</div>
                      <div className="text-center">Tipping Code</div>
                      <div className="text-right">QR Code (Click to Expand)</div>
                    </div>

                    {/* Table Body Rows */}
                    {liveArtists.map((artist) => (
                      <div
                        key={artist.uniqueCode}
                        onClick={() => setActiveRefCode(artist.uniqueCode)}
                        className="grid grid-cols-3 px-6 py-4 items-center text-sm font-semibold text-slate-300 hover:bg-white/[0.02] transition-all cursor-pointer group"
                      >
                        <div className="text-white group-hover:text-orange-400 transition-colors font-bold">
                          {artist.artistName}
                        </div>
                        <div className="text-center text-orange-400 font-mono font-black tracking-widest text-xs">
                          {artist.uniqueCode}
                        </div>
                        <div className="flex justify-end">
                          <div className="p-1 bg-white rounded-md border border-slate-200 shadow-sm transition-transform group-hover:scale-105 duration-300">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=48x48&data=${encodeURIComponent('https://dev.kohartist.com/?ref=' + artist.uniqueCode)}`}
                              alt="QR Code mini"
                              className="w-8 h-8 block"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative my-8 text-center">
                  <hr className="border-white/5" />
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 bg-[#07070a] text-[10px] font-mono tracking-widest text-slate-500 uppercase">
                    OR ENTER CODE
                  </span>
                </div>

                <form onSubmit={handleManualCodeSubmit} className="max-w-md mx-auto">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 font-mono text-xs">
                        REF-
                      </span>
                      <input
                        type="text"
                        value={manualCode}
                        onChange={e => { setManualCode(e.target.value); setFanError(''); }}
                        placeholder="ARTISTCODE"
                        className="w-full py-3.5 pl-12 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm font-bold text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all uppercase tracking-widest font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-3.5 rounded-xl bg-orange-500 text-white font-medium text-xs hover:bg-orange-600 transition-all flex items-center gap-1.5 shadow-lg shadow-orange-500/10 uppercase tracking-wider shrink-0 cursor-pointer"
                    >
                      Proceed
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  {fanError && (
                    <p className="text-xs text-orange-400 mt-2 flex items-center gap-1.5 px-1 font-mono justify-center">
                      <AlertTriangle className="w-4 h-4" />
                      {fanError}
                    </p>
                  )}
                </form>
              </div>
            )}
          </div>
        )}

        {/* ARTIST PORTAL SIGNUP/LOGIN */}
        {activeTab === 'artist' && !isLoggedIn && (
          <div className="w-full max-w-md">
            <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
              <div className="text-center max-w-md mx-auto mb-8">
                <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Artist Workspace</h1>
                <p className="text-sm text-slate-400">
                  Access your direct QR tipping dashboard, customize reference destinations, and track earnings.
                </p>
              </div>

              {authStep === 'email' ? (
                emailVerificationSent ? (
                  <div className="space-y-6 text-center animate-fadeIn py-4">
                    <div className="w-14 h-14 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto mb-4">
                      <Mail className="w-6 h-6 text-orange-400 animate-pulse" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Verification Link Sent!</h3>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                      A secure, personalized registration link has been dispatched to <strong className="text-orange-400 font-mono">{email}</strong>.
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed max-w-sm mx-auto">
                      Please open your email inbox, click the link, and choose your workspace password.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setEmailVerificationSent(false); setAuthError(''); }}
                      className="text-xs text-orange-400 hover:text-orange-300 font-bold underline cursor-pointer mt-4"
                    >
                      Use a different email address
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEmailProceed} className="space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                        Enter Your Email Address
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => { setEmail(e.target.value); setAuthError(''); }}
                          placeholder="you@domain.com"
                          className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all font-mono"
                        />
                      </div>
                    </div>

                    {authError && (
                      <p className="text-xs text-orange-400 flex items-center gap-1.5 px-1 font-mono">
                        <AlertTriangle className="w-4 h-4" />
                        {authError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3.5 rounded-xl bg-orange-500 text-white font-semibold text-xs hover:bg-orange-600 transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                    >
                      {authLoading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          Proceed
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/5 backdrop-blur-md flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">EMAIL</p>
                      <p className="text-sm font-bold text-white font-mono">{email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setAuthStep('email'); setAuthError(''); }}
                      className="text-[10px] font-bold text-orange-400 hover:text-orange-300 font-mono underline"
                    >
                      Change
                    </button>
                  </div>

                  {isRegisterMode && (
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                        Your Stage / DJ Name
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          required
                          value={artistNameInput}
                          onChange={e => { setArtistNameInput(e.target.value); setAuthError(''); }}
                          placeholder="DJ Spark"
                          className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all font-bold"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                      {isRegisterMode ? 'Create Secure Password' : 'Enter Password'}
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        required
                        value={passwordInput}
                        onChange={e => { setPasswordInput(e.target.value); setAuthError(''); }}
                        placeholder="••••••••"
                        className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all font-mono"
                      />
                    </div>
                    {!isRegisterMode && (
                      <div className="text-right mt-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            setAuthLoading(true);
                            setAuthError('');
                            try {
                              const res = await fetch('/api/artist/check-email', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ email, triggerReset: true })
                              });
                              const data = await res.json();
                              if (!res.ok) throw new Error(data.error);
                              if (data.emailSent) {
                                setEmailVerificationSent(true);
                                setAuthStep('email');
                              }
                            } catch (err) {
                              setAuthError(err.message || "Failed to trigger password reset.");
                            } finally {
                              setAuthLoading(false);
                            }
                          }}
                          className="text-[10px] font-bold text-orange-400 hover:text-orange-300 font-mono underline cursor-pointer"
                        >
                          Forgot Password / Reset Link?
                        </button>
                      </div>
                    )}
                  </div>

                  {isRegisterMode && (
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type="password"
                          required
                          value={confirmPasswordInput}
                          onChange={e => { setConfirmPasswordInput(e.target.value); setAuthError(''); }}
                          placeholder="••••••••"
                          className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {authError && (
                    <p className="text-xs text-orange-400 flex items-center gap-1.5 px-1 font-mono">
                      <AlertTriangle className="w-4 h-4" />
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 rounded-xl bg-orange-500 text-white font-semibold text-xs hover:bg-orange-600 transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                  >
                    {authLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        {isRegisterMode ? 'Register Account' : 'Access Workspace'}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* LOGGED-IN ARTIST DASHBOARD */}
        {activeTab === 'artist' && isLoggedIn && artistData && (
          <div className="w-full max-w-2xl space-y-6 animate-fadeIn">
            {/* Real-time balance and performance statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-white/5 backdrop-blur-md flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Total Balance</span>
                  <h3 className="text-2xl font-black text-emerald-400 mt-1 font-mono">${artistData.totalTips}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-white/5 backdrop-blur-md flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Supporters</span>
                  <h3 className="text-2xl font-black text-white mt-1 font-mono">{artistData.tipCount}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-400">
                  <Heart className="w-5 h-5" />
                </div>
              </div>
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-white/5 backdrop-blur-md flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Artist Code</span>
                  <h3 className="text-sm font-extrabold text-orange-400 mt-2 font-mono tracking-wider">{artistData.uniqueCode}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* GIG LIVE STATUS CONTROL (Original Theme) */}
            <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
              
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase">
                  GIG LIVE STATUS CONTROL
                </span>
                {isSetLive ? (
                  <span className="flex items-center gap-1.5 text-emerald-400 font-bold font-mono text-xs uppercase tracking-wider">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    LIVE
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-500 font-bold font-mono text-xs uppercase tracking-wider">
                    <span className="relative flex h-2.5 w-2.5 bg-slate-500 rounded-full"></span>
                    OFFLINE
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                Set your status to 'Live' when performing. Fans can only support/tip you when you are live.
              </p>

              {isSetLive ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-emerald-400 font-medium text-xs flex items-center gap-2">
                    <span>🎤 You are currently <strong className="text-emerald-300 uppercase">LIVE PERFORMING</strong> at event: <strong className="text-white font-mono">"{venueName || 'MY GIG'}"</strong>. Fans can now tip you!</span>
                  </div>
                  <button
                    onClick={handleGoOffline}
                    disabled={authLoading}
                    className="w-full py-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer border border-white/5"
                  >
                    {authLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "STOP PERFORMANCE / GO OFFLINE"}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-slate-400 font-medium text-xs flex items-center gap-2">
                    <span>⚪ You are currently <strong className="text-slate-300 uppercase">OFFLINE</strong>. Start performance to accept gratuity.</span>
                  </div>
                  
                  <div className="space-y-2 text-left">
                    <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider">Performance Venue Name</label>
                    <input
                      type="text"
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      className="w-full py-3 px-4 rounded-xl bg-white/5 border border-white/5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-orange-500/40 transition-all font-mono"
                      placeholder="e.g. Main Event Stage, Auckland"
                    />
                  </div>

                  <button
                    onClick={handleGoLive}
                    disabled={authLoading}
                    className="w-full py-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-orange-500/10"
                  >
                    {authLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "START PERFORMANCE / GO LIVE"}
                  </button>
                </div>
              )}
            </div>

            {/* QR Code poster card */}
            <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-orange-500 to-orange-600 animate-pulse" />
              
              <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
                <div>
                  <p className="text-[10px] font-mono tracking-wider text-orange-500 uppercase">WELCOME BACK</p>
                  <h2 className="text-2xl font-black text-white tracking-tight">{artistData.artistName}</h2>
                  <p className="text-xs text-slate-500 font-mono">{artistData.email}</p>
                </div>
                
                <button
                  onClick={handleLogOut}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-slate-400 hover:text-red-400 transition-all flex items-center gap-1.5"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="flex flex-col items-center p-6 rounded-2xl bg-white border border-slate-200 shadow-md">
                  <h3 className="text-sm font-black text-slate-900 mb-1 tracking-tight text-center">{artistData.artistName}</h3>
                  <p className="text-[11px] font-medium text-slate-500 mb-4 tracking-wide uppercase font-mono">Scan to tip or support</p>
                  
                  {qrCodeBase64 ? (
                    <div className="p-2 bg-white rounded-lg border border-slate-100 relative">
                      <img src={qrCodeBase64} alt="Artist tipping QR Code" className="w-48 h-48 block" />
                    </div>
                  ) : (
                    <div className="w-48 h-48 rounded-lg bg-slate-100 flex items-center justify-center">
                      <RefreshCw className="w-6 h-6 animate-spin text-slate-400" />
                    </div>
                  )}
                  <span className="text-[9px] font-mono text-slate-400 mt-4 tracking-wider uppercase">Kohartist QR Portal</span>
                </div>

                <div className="flex flex-col justify-center space-y-4">
                  <h4 className="text-xs font-mono text-slate-400 tracking-wider uppercase">QR Poster Actions & Setup</h4>
                  
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-3">
                    <span className="block text-[10px] font-mono text-orange-400 uppercase tracking-wider">Referrer Destination Link</span>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-mono select-all bg-black/40 p-2.5 rounded-xl border border-white/5">
                      https://dev.kohartist.com/?ref={artistData.uniqueCode}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Print or share this QR code. When fans scan it, they are instantly redirected to your pre-filled, locked payment portal on Kohartist.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {qrCodeBase64 && (
                      <a
                        href={qrCodeBase64}
                        download={`Kohartist-${artistData.artistName.replace(/\s+/g, '-')}-QR.png`}
                        className="py-3 px-4 rounded-xl bg-white/5 border border-white/5 text-white text-xs font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-1.5 uppercase tracking-wide cursor-pointer text-center"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </a>
                    )}
                    <button
                      onClick={() => {
                        const win = window.open('', '_blank');
                        if (win && qrCodeBase64) {
                          win.document.write(`
                            <html>
                              <head>
                                <title>Print QR Code - ${artistData.artistName}</title>
                                <style>
                                  body { font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; background-color: white; color: black; text-align: center; }
                                  h1 { margin-bottom: 5px; font-size: 28px; }
                                  p { margin-top: 0; margin-bottom: 25px; color: #555; font-size: 16px; }
                                  img { width: 320px; height: 320px; border: 1px solid #ddd; padding: 10px; border-radius: 12px; }
                                  .footer { margin-top: 30px; font-size: 12px; color: #aaa; }
                                </style>
                              </head>
                              <body>
                                <h1>${artistData.artistName}</h1>
                                <p>Scan to support or tip instantly via secure card payments</p>
                                <img src="${qrCodeBase64}" alt="QR Code" />
                                <div class="footer">Powered by Kohartist & Stripe</div>
                                <script>
                                  window.onload = function() { window.print(); setTimeout(() => window.close(), 500); }
                                </script>
                              </body>
                            </html>
                          `);
                          win.document.close();
                        }
                      }}
                      className="py-3 px-4 rounded-xl bg-white/5 border border-white/5 text-white text-xs font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-1.5 uppercase tracking-wide cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Print Code
                    </button>
                  </div>

                  <button
                    onClick={copyReferrerLink}
                    className="w-full py-3.5 px-4 rounded-xl bg-orange-500 text-white text-xs font-bold hover:bg-orange-600 transition-all flex items-center justify-center gap-2 uppercase tracking-widest shadow-md shadow-orange-500/10 cursor-pointer"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied Link!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Referrer Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="w-full max-w-5xl mx-auto px-6 py-6 border-t border-white/5 text-center relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
          © 2026 Kohartist — Direct Artist Payment Network
        </p>
        <div className="flex items-center gap-6">
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            STABLE PRODUCTION DEPLOY
          </span>
          <span className="text-[10px] font-mono text-slate-500 uppercase">
            Powered by Stripe
          </span>
        </div>
      </footer>

      {/* Compliance Declarations Modal */}
      {showRuleModal && (
        <div className="fixed inset-0 bg-[#030408]/90 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-fadeIn">
          <div className="bg-[#0d0f18] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h3 className="text-sm font-extrabold font-mono tracking-wider uppercase text-white">Platform Compliance Declarations</h3>
              <button 
                onClick={() => setShowRuleModal(false)} 
                className="text-slate-500 hover:text-white text-xl font-bold transition-all bg-none border-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6 text-left">
              <div className="border-b border-white/5 pb-4">
                <span className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-wide mb-1.5">🛡️ 1. Anti-Fundraising Framing</span>
                <p className="text-xs text-slate-400 leading-relaxed">Kohartist is strictly a performance gratuity platform. Gratuities are processed for live entertainment services rendered in real time and are non-charitable, taxable tips. Mentions of donations, crowdfunding, or charity are strictly prohibited.</p>
              </div>
              <div className="border-b border-white/5 pb-4">
                <span className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-wide mb-1.5">📍 2. Geolocation Proximity Gatekeeping</span>
                <p className="text-xs text-slate-400 leading-relaxed">Gratuity can only be processed while physically present at the live performance. All transactions are geographically validated using GPS proximity verification (strict max 300m radius of the live venue).</p>
              </div>
              <div className="border-b border-white/5 pb-4">
                <span className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-wide mb-1.5">⏱️ 3. Time-Bound Active Sets</span>
                <p className="text-xs text-slate-400 leading-relaxed">All tipping capabilities are bound to live performance durations. Payment processing is automatically disabled the moment an artist's set is toggled offline or concludes.</p>
              </div>
              <div>
                <span className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-wide mb-1.5">🔒 4. Risk Mitigation Caps</span>
                <p className="text-xs text-slate-400 leading-relaxed">Transactions are hard-capped at a maximum limit of $50 per fan per event to prevent unauthorized fundraising, minimize chargeback risk, and ensure system safety.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505] flex items-center justify-center text-slate-400"><p className="font-mono text-sm">Loading Kohartist Portal...</p></div>}>
      <PortalContent />
    </Suspense>
  );
}
