'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Script from 'next/script';
import { 
  Palette, CreditCard, ArrowRight, Lock, Mail, User, 
  Download, Printer, Copy, Check, CheckCircle, AlertTriangle,
  Camera, RefreshCw, Sparkles, Heart, DollarSign, LogOut, ExternalLink
} from 'lucide-react';

function PortalContent() {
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
  const [payMode, setPayMode] = useState('table');
  const [tipAmount, setTipAmount] = useState('10');
  const [customAmount, setCustomAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [fanError, setFanError] = useState('');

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

  // Logged-in Artist Dashboard States
  const [artistData, setArtistData] = useState(null);
  const [qrCodeBase64, setQrCodeBase64] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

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
            tipCount: data.tipCount || 0
          });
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

      {/* Background radial overlays */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-orange-600/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-600/5 blur-[130px] pointer-events-none" />

      {/* MAIN HEADER */}
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between relative z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/20 border border-orange-400/20">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <span className="font-sans font-bold tracking-tight text-xl bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">Kohartist</span>
            <span className="block text-[10px] font-mono tracking-wider text-orange-500/80 uppercase">TIPPING PLATFORM</span>
          </div>
        </div>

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
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex items-center justify-center relative z-10">
        
        {/* SUCCESS STATE */}
        {showSuccess && activeTab === 'fan' && (
          <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl text-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-orange-500 to-emerald-500 animate-pulse" />
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
              <Check className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">Tip Sent Successfully!</h2>
            <p className="text-sm text-slate-400 mb-6 px-4">
              Thank you so much! Your secure payment of <span className="text-emerald-400 font-semibold font-mono">${successAmount || '10'}</span> was processed successfully.
            </p>
            {artistDetails && (
              <div className="py-4 px-6 rounded-2xl bg-white/5 border border-white/5 mb-8 inline-block">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">SUPPORTED ARTIST</p>
                <p className="text-lg font-bold text-orange-400">{artistDetails.artistName}</p>
                <p className="text-xs text-slate-500 mt-1 font-mono">Ref: {activeRefCode}</p>
              </div>
            )}
            <button
              onClick={() => { setShowSuccess(false); setActiveRefCode(''); }}
              className="w-full py-3.5 rounded-xl bg-white/10 border border-white/10 text-white font-medium text-xs hover:bg-white/15 transition-all tracking-wider uppercase"
            >
              Support Another Artist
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

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-6 border-b border-white/5">
                  <div>
                    <p className="text-[10px] font-mono tracking-wider text-orange-500 uppercase">SUPPORTING KOHARTIST</p>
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
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Total Received</span>
                      <span className="text-sm font-bold text-emerald-400 mt-0.5 font-mono">${artistDetails.totalTips}</span>
                    </div>
                  </div>
                </div>

                {/* PREFILL AND LOCK TEXTBOX REQUIREMENT */}
                <div className="mb-6">
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Locked Tipping Destination</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                      <Lock className="w-4 h-4 text-orange-500/80" />
                    </span>
                    <input 
                      type="text" 
                      disabled 
                      value={`Verified Artist: ${artistDetails.artistName}`} 
                      className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-orange-500/5 border border-orange-500/20 text-sm text-orange-400 font-bold select-none cursor-not-allowed uppercase font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono mt-1.5">★ This payment field is locked and pre-verified to ensure direct routing.</p>
                </div>

                {/* DIRECT SECURE PAYMENT LINK */}
                <div className="mt-8 space-y-6">
                  <div className="p-4 rounded-xl bg-orange-500/5 border border-orange-500/10 flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-400 leading-relaxed">
                      You are completing a direct, secure payment on the Kohartist network. 100% of your support goes to **{artistDetails.artistName}** (minus standard transaction processing fees).
                    </p>
                  </div>

                  <a
                    href={`https://give.kohartist.com/b/4gM28s7TC0919IKdiYa3u01?client_reference_id=${activeRefCode}&prefilled_custom_field[koha_recipient]=${encodeURIComponent(artistDetails.artistName)}`}
                    className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 uppercase tracking-widest text-center transition-all transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                    style={{ textDecoration: 'none' }}
                  >
                    <CreditCard className="w-4 h-4" />
                    Pay Instantly via Stripe
                  </a>
                  <p className="text-center text-[10px] text-slate-500 mt-2 font-mono">
                    🔒 Secure PCI-compliant Stripe Payment processing
                  </p>
                </div>
              </div>
            ) : (
              /* SCAN OR TYPE ARTIST CODE SCREEN */
              <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
                <div className="text-center max-w-md mx-auto mb-8">
                  <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Support Your Artist</h1>
                  <p className="text-sm text-slate-400">
                    Scan your artist's QR code or enter their unique code below to send secure Stripe tips instantly.
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center">
                  <div className="group relative w-48 h-48 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col items-center justify-center gap-4 hover:bg-white/10 transition-all duration-500 hover:border-orange-500/30 overflow-hidden">
                    <div className="absolute inset-4 border border-dashed border-white/20 rounded-xl group-hover:border-orange-500/40 transition-all duration-500" />
                    <div className="w-16 h-16 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center group-hover:scale-110 transition-all duration-500">
                      <Camera className="w-7 h-7 text-orange-400" />
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Camera Enabled</span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-3">★ Tap poster scan to activate camera automatically</p>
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
                  onClick={() => { setIsLoggedIn(false); setArtistData(null); setAuthStep('email'); setEmail(''); setPasswordInput(''); }}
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
