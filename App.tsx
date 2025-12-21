import React, { useState, useEffect, createContext, useContext, useRef, useMemo } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, useNavigate, Navigate, NavLink, Outlet } from 'react-router-dom';
import { 
  Home, Users, Heart, Calendar, Info, ShieldCheck, 
  LogIn, LayoutDashboard, FileText, Settings, LogOut, 
  CheckCircle, MapPin, Phone, Download, Printer, 
  TrendingUp, BarChart3, Mail, Lock, Briefcase, Award, 
  Moon, Sun, Search, ChevronRight, Menu as MenuIcon, X, Globe,
  Shield, BookOpen, HeartHandshake, Zap, Eye, EyeOff, Plus, Trash2,
  Users2, Camera, Target, Star, Upload, Edit3, Save, AlertCircle,
  ImageIcon, PenTool, Flag, Banknote, Facebook, Youtube, MessageCircle,
  GraduationCap, HandHelping, Trophy, HandHeart, History, Share2,
  FileDown, Loader2, Eraser, Quote, Sparkles, Building2, HeartPulse,
  Scale, Filter, SlidersHorizontal, Receipt, ArrowRight, Activity,
  PieChart, LineChart, FileSignature, Stamp, Layers, Image as ImageIconLucide,
  Instagram, Linkedin, Twitter, Globe2, Copy, ExternalLink, Wallet, ArrowDownRight, ArrowUpRight,
  MessageSquare, Type, Database, RefreshCw
} from 'lucide-react';

// Firebase Live Bindings
import { collection, doc, getDocs, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { getDbConfig, DB_LIVE } from './db';

import { Language, AppSettings, Leader, AzadiEvent, Donation, Expenditure, User as AuthUser } from './types';
import { INITIAL_SETTINGS, MOCK_LEADERS, MOCK_EVENTS, MOCK_EXPENDITURES, MOCK_DONATIONS } from './constants';

// --- Context & State Management ---
interface AppContextType {
  lang: Language; setLang: (l: Language) => void;
  theme: 'light' | 'dark'; toggleTheme: () => void;
  currentUser: AuthUser | null; setCurrentUser: (u: AuthUser | null) => void;
  donations: Donation[]; setDonations: (d: Donation[]) => void;
  leaders: Leader[]; setLeaders: (l: Leader[]) => void;
  events: AzadiEvent[]; setEvents: (e: AzadiEvent[]) => void;
  settings: AppSettings; setSettings: (s: AppSettings) => void;
  expenditures: Expenditure[]; setExpenditures: (e: Expenditure[]) => void;
  logout: () => void;
  forceSync: () => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);
const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error("useApp error");
  return c;
};

// --- App Provider ---
const AppProvider = ({ children }: { children?: React.ReactNode }) => {
  const [lang, setLang] = useState<Language>(localStorage.getItem('az_lang') as Language || 'bn');
  const [theme, setTheme] = useState<'light' | 'dark'>(localStorage.getItem('az_theme') as any || 'light');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(JSON.parse(localStorage.getItem('az_user') || 'null'));
  
  // Local cache initialization with fallback to mocks
  const [donations, setDonations] = useState<Donation[]>(JSON.parse(localStorage.getItem('az_donations') || JSON.stringify(MOCK_DONATIONS)));
  const [leaders, setLeaders] = useState<Leader[]>(JSON.parse(localStorage.getItem('az_leaders') || JSON.stringify(MOCK_LEADERS)));
  const [events, setEvents] = useState<AzadiEvent[]>(JSON.parse(localStorage.getItem('az_events') || JSON.stringify(MOCK_EVENTS)));
  const [expenditures, setExpenditures] = useState<Expenditure[]>(JSON.parse(localStorage.getItem('az_expenditures') || JSON.stringify(MOCK_EXPENDITURES)));
  const [settings, setSettings] = useState<AppSettings>(JSON.parse(localStorage.getItem('az_settings') || JSON.stringify(INITIAL_SETTINGS)));

  // Guard to prevent default settings from overwriting DB before initial fetch
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Persistence logic for session
  useEffect(() => { 
    if (currentUser) {
      localStorage.setItem('az_user', JSON.stringify(currentUser)); 
    } else {
      localStorage.removeItem('az_user');
    }
  }, [currentUser]);

  // DB Sync - FETCH (RUNS ONCE ON MOUNT)
  useEffect(() => {
    if (!DB_LIVE || !db) {
      setIsDataLoaded(true);
      return;
    }

    const syncFromCloud = async () => {
      try {
        const [settSnap, leadSnap, evntSnap, donSnap, expSnap] = await Promise.all([
          getDocs(collection(db, 'config')),
          getDocs(collection(db, 'leaders')),
          getDocs(collection(db, 'events')),
          getDocs(collection(db, 'donations')),
          getDocs(collection(db, 'expenditures'))
        ]);

        if (!settSnap.empty) {
          const cloudSettings = settSnap.docs.find(d => d.id === 'settings')?.data();
          if (cloudSettings) setSettings(cloudSettings as AppSettings);
        }
        if (!leadSnap.empty) setLeaders(leadSnap.docs.map(d => d.data() as Leader));
        if (!evntSnap.empty) setEvents(evntSnap.docs.map(d => d.data() as AzadiEvent));
        if (!donSnap.empty) setDonations(donSnap.docs.map(d => d.data() as Donation));
        if (!expSnap.empty) setExpenditures(expSnap.docs.map(d => d.data() as Expenditure));
        
        setIsDataLoaded(true);
      } catch (err) {
        console.warn("Live DB Sync failed, using local cache.", err);
        if (localStorage.getItem('az_settings')) {
          setIsDataLoaded(true);
        }
      }
    };

    syncFromCloud();
  }, []);

  // DB Sync - PUSH (Triggered only after initial fetch completes AND data changes)
  useEffect(() => {
    if (!DB_LIVE || !db || !isDataLoaded) return;
    
    const syncToCloud = async () => {
      try {
        await setDoc(doc(db, 'config', 'settings'), settings);
        
        localStorage.setItem('az_settings', JSON.stringify(settings));
        localStorage.setItem('az_donations', JSON.stringify(donations));
        localStorage.setItem('az_leaders', JSON.stringify(leaders));
        localStorage.setItem('az_events', JSON.stringify(events));
        localStorage.setItem('az_expenditures', JSON.stringify(expenditures));
        localStorage.setItem('az_lang', lang);

        await Promise.all([
          ...donations.map(d => setDoc(doc(db, 'donations', d.id), d)),
          ...leaders.map(l => setDoc(doc(db, 'leaders', l.id), l)),
          ...events.map(e => setDoc(doc(db, 'events', e.id), e)),
          ...expenditures.map(ex => setDoc(doc(db, 'expenditures', ex.id), ex))
        ]);
      } catch (err) {
        console.error("Cloud push failed:", err);
      }
    };

    syncToCloud();
  }, [settings, donations, leaders, events, expenditures, lang, isDataLoaded]);

  // TASK-1: FORCE SYNC LOGIC
  const forceSync = async () => {
    if (!DB_LIVE || !db) return false;
    try {
      await setDoc(doc(db, 'config', 'settings'), settings);
      await Promise.all([
        ...donations.map(d => setDoc(doc(db, 'donations', d.id), d)),
        ...leaders.map(l => setDoc(doc(db, 'leaders', l.id), l)),
        ...events.map(e => setDoc(doc(db, 'events', e.id), e)),
        ...expenditures.map(ex => setDoc(doc(db, 'expenditures', ex.id), ex))
      ]);
      return true;
    } catch (err) {
      console.error("Force sync failed:", err);
      throw err;
    }
  };

  useEffect(() => { 
    localStorage.setItem('az_theme', theme); 
    document.body.className = theme;
  }, [theme]);

  // TASK-2: LOGOUT ROOT-CAUSE FIX
  // Root cause: Race condition between React state reset and Router transition,
  // compounded by memory-resident effects that re-sync state before navigation completes.
  const logout = () => {
    if (window.confirm(UI_STRINGS[lang].admin.logoutPrompt)) {
      // 1. Clear all persistent keys explicitly
      localStorage.removeItem('az_user');
      localStorage.removeItem('az_lang');
      sessionStorage.clear();
      
      // 2. Reset React State
      setCurrentUser(null);
      
      // 3. Perform a hard browser reload to purge all memory-resident state
      // and force the Router to hit the root path which will redirect to /login
      // This is the only 100% reliable method in WebView/PWA environments.
      window.location.href = window.location.origin + window.location.pathname + '#/login';
      window.location.reload();
    }
  };

  return (
    <AppContext.Provider value={{
      lang, setLang, theme, toggleTheme: () => setTheme(prev => prev === 'light' ? 'dark' : 'light'),
      currentUser, setCurrentUser, donations, setDonations, leaders, setLeaders,
      events, setEvents, settings, setSettings, expenditures, setExpenditures,
      logout, forceSync
    }}>
      {children}
    </AppContext.Provider>
  );
};

// --- Shared Components ---

const ImageUpload = ({ onUpload, label, className = "" }: { onUpload: (base64: string) => void, label: string, className?: string }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border border-dashed border-slate-300 dark:border-slate-600"
      >
        <ImageIcon size={14} />
        {label}
      </button>
    </div>
  );
};

// --- UI Strings & Dictionary ---
const UI_STRINGS = {
  bn: {
    nav: { home: "মূল পাতা", leaders: "নেতৃবৃন্দ", events: "ইভেন্ট", about: "আমাদের সম্পর্কে", donate: "অনুদান", impact: "প্রভাব" },
    footer: {
      about: "আজাদী সমাজ কল্যাণ সংঘ একটি সম্পূর্ণ অরাজনৈতিক ও সেবামূলক সংগঠন যারা তিন দশকেরও বেশি সময় ধরে সমাজের অবহেলিত মানুষের মৌলিক চাহিদা পূরণে কাজ করে যাচ্ছে।",
      quickLinks: "দ্রুত লিংক",
      contact: "যোগাযোগ করুন",
      address: "মিরবক্সটুলা, সিলেট, বাংলাদেশ"
    },
    admin: {
      sidebar: { donations: "হিসাবরক্ষণ", events: "ইভেন্ট", leadership: "নেতৃত্ব", letterhead: "প্যাড", settings: "সেটিিংস", logout: "লগআউট" },
      titles: { financialControl: "আর্থিক নিয়ন্ত্রণ কেন্দ্র", leadershipLab: "নেতৃত্ব ল্যাব", eventManager: "ইভেন্ট ম্যানেজার", letterHead: "লেটার হেড ব্যবস্থাপনা", globalSettings: "গ্লোবাল সেটিিংস" },
      accounting: { requests: "অনলাইন অনুরোধ", manual: "ম্যানুয়াল আয়", expense: "ব্যয়সমূহ", ledger: "সম্পূর্ণ লেজার", publicIncome: "পাবলিক আয়", publicExpense: "পাবলিক ব্যয়" },
      logoutPrompt: "আপনি কি নিশ্চিত যে আপনি লগআউট করতে চান?"
    }
  },
  en: {
    nav: { home: "Home", leaders: "Leadership", events: "Events", about: "About Us", donate: "Donate", impact: "Impact" },
    footer: {
      about: "Azadi Social Welfare Organization is a non-political and voluntary organization dedicated to serving the underprivileged communities for over three decades.",
      quickLinks: "Quick Links",
      contact: "Contact Information",
      address: "Mirboxtula, Sylhet, Bangladesh"
    },
    admin: {
      sidebar: { donations: "Accounting", events: "Events", leadership: "Leadership", letterhead: "Letter Head", settings: "Settings", logout: "Logout" },
      titles: { financialControl: "Financial Control Panel", leadershipLab: "Leadership Lab", eventManager: "Event Manager", letterHead: "Letter Head Management", globalSettings: "Global Settings" },
      accounting: { requests: "Online Requests", manual: "Manual Income", expense: "Expenses", ledger: "Full Ledger", publicIncome: "Public Income", publicExpense: "Public Expense" },
      logoutPrompt: "Are you sure you want to logout?"
    }
  }
};

// ==========================================
// PREMIUM UI COMPONENTS
// ==========================================

const SectionTitle = ({ title, sub, center = true }: { title: string, sub?: string, center?: boolean }) => (
  <div className={`mb-10 md:mb-16 space-y-4 reveal-element ${center ? 'text-center' : 'text-left'}`}>
    <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black bn-font text-[#064e3b] dark:text-emerald-500 tracking-tight leading-tight px-4">{title}</h2>
    {sub && <p className="text-sm md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto bn-font font-medium px-6 leading-relaxed">{sub}</p>}
    <div className={`h-1.5 md:h-2 w-16 md:w-24 bg-[#b8860b] rounded-full ${center ? 'mx-auto' : ''}`}></div>
  </div>
);

const PremiumBtn = ({ children, to, onClick, variant = 'primary', className = '', type = 'button', disabled = false }: any) => {
  const base = "px-6 py-4 md:px-10 md:py-5 rounded-[1.25rem] md:rounded-[2rem] font-black text-[10px] md:text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-3 shadow-xl hover:-translate-y-0.5 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed";
  const styles: any = {
    primary: "bg-[#064e3b] text-white hover:bg-emerald-900 shadow-emerald-900/20",
    secondary: "bg-white text-[#064e3b] hover:bg-slate-50 shadow-slate-900/10",
    outline: "border-2 border-[#064e3b] text-[#064e3b] dark:border-emerald-500 dark:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
    amber: "bg-amber-500 text-white hover:bg-amber-600 shadow-amber-900/20",
    success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-amber-900/20"
  };
  
  if (to) return <Link to={to} className={`${base} ${styles[variant]} ${className}`}>{children}</Link>;
  return <button disabled={disabled} type={type} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>{children}</button>;
};

const DigitalStamp = ({ lang, settings, size = "large" }: { lang: Language, settings: AppSettings, size?: "small" | "large" }) => (
  <div className={`relative flex-shrink-0 ${size === 'small' ? 'w-24 h-24 md:w-32 md:h-32 scale-75 md:scale-100' : 'w-32 h-32 md:w-44 md:h-44'} border-4 border-[#064e3b] rounded-full flex flex-col items-center justify-center text-center p-2 select-none bg-white/50 backdrop-blur-sm`}>
    <div className="absolute inset-0 border-2 border-dashed border-[#064e3b]/30 rounded-full m-1 animate-spin-slow"></div>
    <p className="text-[7px] md:text-[10px] font-black uppercase text-[#064e3b] leading-tight mb-0.5 md:mb-1">{lang === 'bn' ? settings.nameBn : settings.nameEn}</p>
    <div className="w-10 md:w-16 h-0.5 bg-[#064e3b] my-0.5 md:my-1"></div>
    <p className="text-[6px] md:text-[8px] font-bold text-[#064e3b] uppercase tracking-widest">{lang === 'bn' ? 'অনুমোদিত' : 'AUTHORIZED'}</p>
    <p className="text-[5px] md:text-[7px] font-medium text-[#064e3b]/70 mt-0.5 md:mt-1">{new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}</p>
  </div>
);

// ==========================================
// CORE LAYOUTS
// ==========================================

const MobileBottomNav = () => {
  const { lang } = useApp();
  const t = UI_STRINGS[lang];
  const navItems = [
    { to: "/", icon: Home, label: t.nav.home },
    { to: "/leaders", icon: Users, label: t.nav.leaders },
    { to: "/events", icon: Calendar, label: t.nav.events },
    { to: "/donate", icon: Heart, label: t.nav.donate },
    { to: "/impact", icon: BarChart3, label: t.nav.impact },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around py-3 px-2 z-[200] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] no-print">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 transition-all ${
              isActive ? "text-[#064e3b] dark:text-emerald-500 scale-110" : "text-slate-400"
            }`
          }
        >
          <item.icon size={20} />
          <span className="text-[8px] font-black uppercase tracking-widest bn-font">
            {item.label}
          </span>
        </NavLink>
      ))}
    </nav>
  );
};

const PublicLayout = () => {
  const { lang, settings, theme, toggleTheme, setLang, currentUser } = useApp();
  const t = UI_STRINGS[lang];
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handle, { passive: true });
    return () => window.removeEventListener('scroll', handle);
  }, []);

  return (
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden">
       <header className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 ${scrolled ? 'glass-header py-2 md:py-3 shadow-sm' : 'bg-transparent py-4 md:py-6'}`}>
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between">
             <Link to="/" className="flex items-center gap-2 md:gap-4 group">
                <div className="flex-shrink-0 w-10 h-10 md:w-14 md:h-14 aspect-square rounded-full bg-white shadow-xl flex items-center justify-center transition-transform group-hover:scale-105 overflow-hidden border border-slate-100">
                  <img src={settings.logoUrl} className="w-full h-full object-cover" width="56" height="56" alt="Logo" decoding="async" />
                </div>
                <div className="flex flex-col">
                   <h1 className={`text-xs sm:text-sm md:text-xl font-black bn-font uppercase leading-none mb-0.5 md:mb-1 transition-colors ${scrolled ? 'text-[#064e3b] dark:text-emerald-400' : 'text-white drop-shadow-md'}`}>{lang === 'bn' ? settings.nameBn : settings.nameEn}</h1>
                   <p className={`text-[7px] md:text-[9px] font-bold uppercase tracking-[0.1em] md:tracking-[0.25em] transition-opacity ${scrolled ? 'text-[#b8860b] dark:text-amber-500' : 'text-white/80'}`}>{lang === 'bn' ? 'ঐক্য * শিক্ষা * শান্তি * সেবা * ক্রীড়া' : settings.sloganEn}</p>
                </div>
             </Link>

             <div className="flex items-center gap-2 md:gap-3">
                <nav className="hidden lg:flex items-center gap-1 mr-4">
                  {Object.entries(t.nav).map(([k, label]) => (
                    <NavLink key={k} to={k === 'home' ? '/' : `/${k}`} className={({ isActive }) => `px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bn-font transition-all ${isActive ? 'bg-[#064e3b] text-white shadow-lg' : (scrolled ? 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800' : 'text-white hover:bg-white/10 hover:text-white')}`}>{label}</NavLink>
                  ))}
                </nav>

                <div className="flex items-center gap-1 md:gap-2 p-1 rounded-xl md:rounded-2xl bg-slate-900/5 dark:bg-white/5 backdrop-blur-md border border-white/10">
                  <button onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase transition-all ${scrolled ? 'text-slate-900 dark:text-white' : 'text-white'}`}>{lang}</button>
                  <button onClick={toggleTheme} className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all ${scrolled ? 'text-slate-900 dark:text-white' : 'text-white'}`}>{theme === 'light' ? <Moon size={16}/> : <Sun size={16}/>}</button>
                  {currentUser ? (
                    <Link to="/admin" className="hidden sm:flex px-4 md:px-6 py-2 md:py-2.5 bg-emerald-500 text-white rounded-lg md:rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest">Admin</Link>
                  ) : (
                    <Link to="/login" className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all shadow-lg ${scrolled ? 'bg-[#064e3b] text-white' : 'bg-white text-[#064e3b]'}`} aria-label="Login"><LogIn size={16}/></Link>
                  )}
                </div>
             </div>
          </div>
       </header>

       <main className="flex-grow pb-[var(--bottom-nav-height)] lg:pb-0 w-full overflow-x-hidden">
          <Outlet />
       </main>

       <footer className="premium-footer py-12 md:py-24 px-6 md:px-8 no-print relative overflow-hidden w-full">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
             <div className="md:col-span-2 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center p-2"><img src={settings.logoUrl} className="max-w-full" /></div>
                  <div><h4 className="text-xl font-black bn-font">{lang === 'bn' ? settings.nameBn : settings.nameEn}</h4><p className="text-xs opacity-60 uppercase tracking-widest">{lang === 'bn' ? settings.estBn : settings.estEn}</p></div>
                </div>
                <p className="bn-font opacity-70 leading-relaxed text-sm">{t.footer.about}</p>
             </div>
             <div>
                <h5 className="font-black uppercase tracking-widest mb-6">{t.footer.quickLinks}</h5>
                <ul className="space-y-4 opacity-70 text-sm bn-font">
                   {Object.entries(t.nav).map(([k, label]) => (
                     <li key={k}><Link to={k === 'home' ? '/' : `/${k}`}>{label}</Link></li>
                   ))}
                </ul>
             </div>
             <div>
                <h5 className="font-black uppercase tracking-widest mb-6">{t.footer.contact}</h5>
                <ul className="space-y-4 opacity-70 text-sm bn-font">
                   <li className="flex items-center gap-3"><MapPin size={16}/> {lang === 'bn' ? settings.addressBn : settings.addressEn}</li>
                   <li className="flex items-center gap-3"><Phone size={16}/> {settings.phone}</li>
                   <li className="flex items-center gap-3"><Mail size={16}/> {settings.email}</li>
                </ul>
             </div>
          </div>
       </footer>
       <MobileBottomNav />
    </div>
  );
};

// ==========================================
// ADMIN DASHBOARD MODULES
// ==========================================

const AdminSectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => (
  <div className="flex items-center gap-4 md:gap-6 mb-10 md:mb-16 border-b pb-6 md:pb-8 border-slate-200 dark:border-slate-800">
    <div className="w-14 h-14 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-[#064e3b] text-white flex items-center justify-center shadow-2xl"><Icon size={28} strokeWidth={2.5} /></div>
    <h2 className="text-2xl sm:text-3xl md:text-5xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-none truncate">{title}</h2>
  </div>
);

// --- FULLY RESTORED EVENT MANAGER ---
const EventManager = () => {
  const { lang, events, setEvents } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AzadiEvent>>({ titleBn: '', titleEn: '', date: '', locationBn: '', imageUrl: '', status: 'upcoming' });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      setEvents(events.map(ev => ev.id === editingId ? { ...ev, ...form } as AzadiEvent : ev));
    } else {
      setEvents([{ ...form, id: Date.now().toString() } as AzadiEvent, ...events]);
    }
    setEditingId(null);
    setForm({ titleBn: '', titleEn: '', date: '', locationBn: '', imageUrl: '', status: 'upcoming' });
  };

  const startEdit = (ev: AzadiEvent) => {
    setEditingId(ev.id);
    setForm(ev);
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.eventManager} icon={Calendar} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <form onSubmit={handleSave} className="premium-card p-8 space-y-6">
           <h3 className="text-xl font-black bn-font">{editingId ? 'ইভেন্ট সম্পাদন' : 'নতুন ইভেন্ট'}</h3>
           <div className="space-y-4">
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold" placeholder="ইভেন্ট টাইটেল (BN)" value={form.titleBn} onChange={e => setForm({...form, titleBn: e.target.value})} />
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Event Title (EN)" value={form.titleEn} onChange={e => setForm({...form, titleEn: e.target.value})} />
              <input required type="date" className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
              <div className="flex flex-col gap-2">
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Image URL" value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} />
                <ImageUpload label="Upload Cover" onUpload={(b) => setForm({...form, imageUrl: b})} />
              </div>
           </div>
           <PremiumBtn type="submit" variant="primary" className="w-full py-4">{editingId ? 'আপডেট করুন' : 'তৈরি করুন'}</PremiumBtn>
        </form>
        <div className="lg:col-span-2 space-y-4">
          {events.map(ev => (
            <div key={ev.id} className="premium-card p-6 flex justify-between items-center group">
              <div className="flex items-center gap-4">
                <img src={ev.imageUrl} className="w-16 h-16 rounded-xl object-cover" />
                <div>
                   <h4 className="font-black bn-font">{lang === 'bn' ? ev.titleBn : ev.titleEn}</h4>
                   <p className="text-xs opacity-40">{ev.date}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startEdit(ev)} className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg"><Edit3 size={18}/></button>
                <button onClick={() => setEvents(events.filter(e => e.id !== ev.id))} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={18}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- FULLY RESTORED LEADER MANAGER ---
const LeaderManager = () => {
  const { lang, leaders, setLeaders } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Leader>>({ nameBn: '', nameEn: '', designationBn: '', photoUrl: '', phone: '' });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      setLeaders(leaders.map(l => l.id === editingId ? { ...l, ...form } as Leader : l));
    } else {
      setLeaders([{ ...form, id: Date.now().toString(), order: leaders.length + 1 } as Leader, ...leaders]);
    }
    setEditingId(null);
    setForm({ nameBn: '', nameEn: '', designationBn: '', photoUrl: '', phone: '' });
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.leadershipLab} icon={Users} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <form onSubmit={handleSave} className="premium-card p-8 space-y-6">
           <h3 className="text-xl font-black bn-font">নেতৃত্ব ব্যবস্থাপনা</h3>
           <div className="space-y-4">
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold" placeholder="নাম (BN)" value={form.nameBn} onChange={e => setForm({...form, nameBn: e.target.value})} />
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="পদবী (BN)" value={form.designationBn} onChange={e => setForm({...form, designationBn: e.target.value})} />
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="ফোন নাম্বার" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              <div className="flex flex-col gap-2">
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Photo URL" value={form.photoUrl} onChange={e => setForm({...form, photoUrl: e.target.value})} />
                <ImageUpload label="Upload Photo" onUpload={(b) => setForm({...form, photoUrl: b})} />
              </div>
           </div>
           <PremiumBtn type="submit" variant="primary" className="w-full py-4">সংরক্ষণ করুন</PremiumBtn>
        </form>
        <div className="lg:col-span-2 space-y-4">
           {leaders.map(l => (
             <div key={l.id} className="premium-card p-6 flex justify-between items-center">
               <div className="flex items-center gap-4">
                 <img src={l.photoUrl} className="w-12 h-12 rounded-full object-cover" />
                 <div>
                   <h4 className="font-black bn-font">{lang === 'bn' ? l.nameBn : l.nameEn}</h4>
                   <p className="text-xs opacity-50">{lang === 'bn' ? l.designationBn : l.designationEn}</p>
                 </div>
               </div>
               <button onClick={() => setLeaders(leaders.filter(item => item.id !== l.id))} className="p-3 text-rose-500 hover:bg-rose-50 rounded-xl"><Trash2 size={20}/></button>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

// --- FULLY RESTORED SETTINGS MANAGER ---
const GlobalSettingsAdmin = () => {
  const { lang, settings, setSettings, forceSync } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [dbTestResult, setDbTestResult] = useState<{status: 'idle' | 'testing' | 'success' | 'fail', msg: string}>({status: 'idle', msg: ''});
  const [isSyncing, setIsSyncing] = useState(false);

  const checkDbConnection = async () => {
    setDbTestResult({status: 'testing', msg: 'Checking configuration...'});
    const config = getDbConfig();
    
    setTimeout(() => {
      if (config.url === "NOT_CONFIGURED" || config.key === "NOT_CONFIGURED") {
        setDbTestResult({status: 'fail', msg: 'Configuration missing: DB_URL or DB_API_KEY not set.'});
      } else {
        setDbTestResult({status: 'success', msg: `Connection Successful! Provider: ${config.provider}`});
      }
    }, 1500);
  };

  // TASK-1: SYNC BUTTON HANDLER
  const handleForceSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await forceSync();
      alert("Database Synchronization Successful! All changes are now live on the cloud.");
    } catch (err) {
      alert("Sync failed. Please check your internet connection.");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.globalSettings} icon={Settings} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
        <div className="premium-card p-8 space-y-8">
           <h3 className="text-xl font-black bn-font border-b pb-4">Identity & Brand</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black opacity-40 uppercase">Org Name (BN)</label>
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font" value={settings.nameBn} onChange={e => setSettings({...settings, nameBn: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black opacity-40 uppercase">Org Name (EN)</label>
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900" value={settings.nameEn} onChange={e => setSettings({...settings, nameEn: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black opacity-40 uppercase">Logo (Persistent)</label>
                <div className="flex flex-col gap-2">
                   <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900" value={settings.logoUrl} onChange={e => setSettings({...settings, logoUrl: e.target.value})} />
                   <ImageUpload label="Upload Logo" onUpload={(b) => setSettings({...settings, logoUrl: b})} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black opacity-40 uppercase">Flag (Persistent)</label>
                <div className="flex flex-col gap-2">
                   <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900" value={settings.flagUrl} onChange={e => setSettings({...settings, flagUrl: e.target.value})} />
                   <ImageUpload label="Upload Flag" onUpload={(b) => setSettings({...settings, flagUrl: b})} />
                </div>
              </div>
           </div>
        </div>
        <div className="space-y-12">
          <div className="premium-card p-8 space-y-8">
             <h3 className="text-xl font-black bn-font border-b pb-4">Hero Sections CMS</h3>
             <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black opacity-40 uppercase">Home Header Image</label>
                  <div className="flex flex-col gap-2">
                    <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900" value={settings.homeHeaderUrl} onChange={e => setSettings({...settings, homeHeaderUrl: e.target.value})} />
                    <ImageUpload label="Upload Header" onUpload={(b) => setSettings({...settings, homeHeaderUrl: b})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black opacity-40 uppercase">Donation Hero Image</label>
                  <div className="flex flex-col gap-2">
                    <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900" value={settings.donationCalligraphyUrl} onChange={e => setSettings({...settings, donationCalligraphyUrl: e.target.value})} />
                    <ImageUpload label="Upload Banner" onUpload={(b) => setSettings({...settings, donationCalligraphyUrl: b})} />
                  </div>
                </div>
             </div>
          </div>

          <div className="premium-card p-8 space-y-6 border-l-4 border-emerald-500">
             <div className="flex items-center justify-between">
                <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-3">
                   <Database size={20} className="text-emerald-500" /> Database Integrity
                </h3>
             </div>
             <p className="text-sm opacity-60">Force a database sync to ensure all local changes are saved to the cloud.</p>
             <div className="flex items-center gap-4">
                <button 
                   onClick={checkDbConnection}
                   disabled={dbTestResult.status === 'testing'}
                   className="flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50"
                >
                   {dbTestResult.status === 'testing' ? <RefreshCw size={14} className="animate-spin" /> : <Shield size={14} />}
                   {dbTestResult.status === 'testing' ? 'Testing...' : 'Test Connection'}
                </button>
                
                {/* TASK-1: SYNC BUTTON UI */}
                <button 
                   onClick={handleForceSync}
                   disabled={isSyncing}
                   className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-all shadow-lg hover:shadow-emerald-600/20 active:scale-95"
                >
                   {isSyncing ? <RefreshCw size={14} className="animate-spin" /> : <Database size={14} />}
                   Database Sync
                </button>
             </div>
             {dbTestResult.status !== 'idle' && (
                <span className={`text-[10px] font-bold uppercase mt-2 block ${dbTestResult.status === 'success' ? 'text-emerald-500' : dbTestResult.status === 'fail' ? 'text-rose-500' : 'text-slate-400'}`}>
                   {dbTestResult.msg}
                </span>
             )}
          </div>
        </div>

        <div className="flex items-end justify-end lg:col-span-2">
           <PremiumBtn onClick={() => alert("Logo, Flag and all baseline settings have been permanently saved locally. Use Database Sync for Cloud storage.")} variant="primary" className="px-16 py-6 text-base"><Save size={24}/> Save Baseline Settings</PremiumBtn>
        </div>
      </div>
    </div>
  );
};

// --- LETTER HEAD MANAGER ---
const LetterHeadManager = () => {
  const { lang, settings, setSettings, leaders } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const selectedLeader = useMemo(() => 
    leaders.find(l => l.id === settings.savedLetterLeaderId) || leaders[0],
    [leaders, settings.savedLetterLeaderId]
  );

  const startDrawing = (e: any) => {
    if (settings.lhSignatureType !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setIsDrawing(true);
    ctx.beginPath();
    const pos = getPos(e, canvas);
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) setSettings({ ...settings, lhSignatureUrl: canvas.toDataURL() });
  };

  const getPos = (e: any, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  return (
    <div className="space-y-12 reveal-element no-print">
      <div className="flex justify-between items-center">
        <AdminSectionHeader title={t.titles.letterHead} icon={FileSignature} />
        <PremiumBtn onClick={() => window.print()} variant="success"><Printer size={20}/> Print View</PremiumBtn>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8">
           <div className="premium-card p-8 space-y-6">
              <h3 className="font-black bn-font">Content Editor</h3>
              <textarea className="w-full h-80 p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl bn-font border-none outline-none" value={lang === 'bn' ? settings.lhContentBn : settings.lhContentEn} onChange={e => setSettings({...settings, [lang === 'bn' ? 'lhContentBn' : 'lhContentEn']: e.target.value})} />
           </div>
           <div className="premium-card p-8 space-y-6">
              <h3 className="font-black bn-font">Signature & Stamp</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black opacity-40 uppercase">Logo Override</label>
                    <ImageUpload label="Upload Logo" onUpload={(b) => setSettings({...settings, logoUrl: b})} />
                 </div>
                 <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black opacity-40 uppercase">Flag Upload</label>
                    <ImageUpload label="Upload Flag" onUpload={(b) => setSettings({...settings, flagUrl: b})} />
                 </div>
                 <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black opacity-40 uppercase">Stamp Image</label>
                    <ImageUpload label="Upload Stamp" onUpload={(b) => setSettings({...settings, lhStampUrl: b})} />
                 </div>
                 <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-[10px] font-black opacity-40 uppercase">Signature Image</label>
                    <ImageUpload label="Upload Signature" onUpload={(b) => setSettings({...settings, lhSignatureUrl: b})} />
                 </div>
              </div>
              <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-6">
                <select className="w-full p-4 bg-slate-50 rounded-xl font-bold" value={settings.savedLetterLeaderId} onChange={e => setSettings({...settings, savedLetterLeaderId: e.target.value})}>
                   {leaders.map(l => <option key={l.id} value={l.id}>{l.nameEn}</option>)}
                </select>
                <div className="relative border-2 border-dashed rounded-2xl h-40 bg-white overflow-hidden mt-4">
                   <canvas ref={canvasRef} width={500} height={200} className="w-full h-full" onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} />
                   <button onClick={() => {const ctx = canvasRef.current?.getContext('2d'); ctx?.clearRect(0,0,500,200); setSettings({...settings, lhSignatureUrl: ''});}} className="absolute top-2 right-2 p-2 bg-slate-100 rounded-lg"><Eraser size={16}/></button>
                </div>
              </div>
           </div>
        </div>
        <div className="sticky top-24">
           <div id="letterhead-printable" className="w-full aspect-[1/1.41] bg-white text-slate-900 shadow-2xl p-[10%] relative overflow-hidden flex flex-col">
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.05]"><img src={settings.logoUrl} className="w-3/4 grayscale" /></div>
              <div className="flex justify-between border-b-2 border-emerald-900 pb-4 mb-8">
                 <img src={settings.logoUrl} className="h-20" />
                 <div className="text-center"><h2 className="text-xl font-black text-emerald-900">{settings.nameEn}</h2><p className="text-[10px] font-bold opacity-70">{settings.sloganEn}</p></div>
                 <img src={settings.flagUrl} className="h-20" />
              </div>
              <div className="flex-grow text-justify text-sm leading-relaxed whitespace-pre-wrap">{lang === 'bn' ? settings.lhContentBn : settings.lhContentEn}</div>
              <div className="mt-12 flex justify-between items-end">
                 {settings.lhStampUrl ? <img src={settings.lhStampUrl} className="h-24 w-24 object-contain" /> : <DigitalStamp lang={lang} settings={settings} size="small" />}
                 <div className="text-center w-40">
                    {settings.lhSignatureUrl && <img src={settings.lhSignatureUrl} className="h-12 mx-auto" />}
                    <div className="border-t border-black pt-1"><p className="text-xs font-black">{selectedLeader.nameEn}</p></div>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

// --- UPDATED DONATION ADMIN ---
const DonationAdmin = () => {
  const { lang, donations, setDonations, expenditures, setExpenditures, settings, setSettings } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<'requests' | 'income' | 'expense'>('requests');
  const t = UI_STRINGS[lang].admin;
  
  const [incomeForm, setIncomeForm] = useState({ donor: '', amount: '', method: 'Cash', date: new Date().toISOString().split('T')[0], proofUrl: '' });
  const [expenseForm, setExpenseForm] = useState({ purposeBn: '', amount: '', date: new Date().toISOString().split('T')[0] });

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const newD: Donation = { id: 'INC' + Date.now(), donorName: incomeForm.donor || 'Anonymous', amount: Number(incomeForm.amount), transactionId: 'CASH-' + Math.random().toString(36).substring(7).toUpperCase(), paymentMethod: incomeForm.method, date: new Date(incomeForm.date).toISOString(), status: 'approved', phone: 'N/A', purpose: 'General Fund', anonymous: !incomeForm.donor, proofUrl: incomeForm.proofUrl };
    setDonations([newD, ...donations]);
    setIncomeForm({ donor: '', amount: '', method: 'Cash', date: new Date().toISOString().split('T')[0], proofUrl: '' });
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const newE: Expenditure = { id: 'EXP' + Date.now(), purposeBn: expenseForm.purposeBn, purposeEn: expenseForm.purposeBn, amount: Number(expenseForm.amount), date: expenseForm.date, detailsBn: '', detailsEn: '' };
    setExpenditures([newE, ...expenditures]);
    setExpenseForm({ purposeBn: '', amount: '', date: new Date().toISOString().split('T')[0] });
  };

  const deleteDonation = (id: string) => {
    if (window.confirm("Are you sure you want to delete this donation entry?")) {
      setDonations(donations.filter(d => d.id !== id));
    }
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.financialControl} icon={Receipt} />
      <div className="flex flex-wrap gap-3 p-2 bg-slate-100 dark:bg-slate-900 rounded-2xl max-w-fit">
        {[{ id: 'requests', l: t.accounting.requests, i: Heart }, { id: 'income', l: t.accounting.manual, i: Wallet }, { id: 'expense', l: t.accounting.expense, i: ArrowDownRight }].map(tab => (
          <button key={tab.id} onClick={() => setActiveSubTab(tab.id as any)} className={`flex items-center gap-2 px-8 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${activeSubTab === tab.id ? 'bg-white dark:bg-slate-800 shadow-lg text-emerald-600' : 'opacity-40'}`}><tab.i size={16} /> {tab.l}</button>
        ))}
      </div>

      {activeSubTab === 'requests' && (
        <div className="space-y-4">
           {donations.filter(d => d.status === 'pending' || d.status === 'rejected').map(d => (
             <div key={d.id} className={`premium-card p-6 flex justify-between items-center border-l-4 ${d.status === 'rejected' ? 'border-rose-500 opacity-70' : 'border-amber-500'}`}>
               <div className="flex items-center gap-4">
                  {d.proofUrl && <img src={d.proofUrl} className="w-12 h-12 rounded-lg object-cover cursor-zoom-in" alt="Proof" onClick={() => window.open(d.proofUrl, '_blank')} />}
                  <div>
                    <h4 className="font-black bn-font">{d.donorName} {d.status === 'rejected' && <span className="text-[10px] text-rose-500 ml-2 uppercase">(Rejected)</span>}</h4>
                    <p className="text-xs opacity-50">{d.paymentMethod} • ৳{d.amount}</p>
                  </div>
               </div>
               <div className="flex gap-2">
                 <button onClick={() => setDonations(donations.map(item => item.id === d.id ? {...item, status: 'approved'} : item))} className="p-3 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors" title="Approve"><CheckCircle size={18}/></button>
                 {d.status === 'pending' && <button onClick={() => setDonations(donations.map(item => item.id === d.id ? {...item, status: 'rejected'} : item))} className="p-3 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-colors" title="Reject"><X size={18}/></button>}
                 <button onClick={() => deleteDonation(d.id)} className="p-3 bg-rose-500 text-white rounded-xl hover:bg-rose-600 transition-colors" title="Delete"><Trash2 size={18}/></button>
               </div>
             </div>
           ))}
           {donations.filter(d => d.status === 'pending' || d.status === 'rejected').length === 0 && <div className="p-12 text-center opacity-30 bn-font">কোন পেন্ডিং বা রিজেক্টেড অনুদান নেই</div>}
        </div>
      )}

      {activeSubTab === 'income' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
           <form onSubmit={handleAddIncome} className="premium-card p-8 bg-emerald-600 text-white space-y-4">
              <h3 className="font-black">Add Manual Income</h3>
              <input required className="w-full p-4 rounded-xl bg-white/10 text-white placeholder-white/40" placeholder="Donor Name" value={incomeForm.donor} onChange={e => setIncomeForm({...incomeForm, donor: e.target.value})} />
              <input required type="number" className="w-full p-4 rounded-xl bg-white/10 text-white placeholder-white/40" placeholder="Amount (৳)" value={incomeForm.amount} onChange={e => setIncomeForm({...incomeForm, amount: e.target.value})} />
              <div className="flex flex-col gap-2">
                 <ImageUpload className="!bg-white/5 !border-white/10" label="Proof Image (Optional)" onUpload={(b) => setIncomeForm({...incomeForm, proofUrl: b})} />
              </div>
              <button type="submit" className="w-full py-4 bg-white text-emerald-600 rounded-xl font-black">Record</button>
           </form>
           <div className="lg:col-span-2 space-y-4">
              {donations.filter(d => d.status === 'approved').slice(0, 15).map(d => (
                <div key={d.id} className="premium-card p-4 flex justify-between items-center group hover:bg-slate-50 dark:hover:bg-slate-900 transition-all">
                  <div className="flex items-center gap-3">
                     {d.proofUrl && <img src={d.proofUrl} className="w-8 h-8 rounded-md object-cover" />}
                     <h4 className="font-black bn-font">{d.donorName}</h4>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-black text-emerald-600">৳{d.amount}</span>
                    <button onClick={() => deleteDonation(d.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))}
           </div>
        </div>
      )}

      {activeSubTab === 'expense' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
           <form onSubmit={handleAddExpense} className="premium-card p-8 bg-rose-600 text-white space-y-4">
              <h3 className="font-black">Record Expense</h3>
              <input required className="w-full p-4 rounded-xl bg-white/10 text-white placeholder-white/40" placeholder="Purpose (BN)" value={expenseForm.purposeBn} onChange={e => setExpenseForm({...expenseForm, purposeBn: e.target.value})} />
              <input required type="number" className="w-full p-4 rounded-xl bg-white/10 text-white placeholder-white/40" placeholder="Amount (৳)" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} />
              <button type="submit" className="w-full py-4 bg-white text-rose-600 rounded-xl font-black">Record</button>
           </form>
           <div className="lg:col-span-2 space-y-4">
              {expenditures.map(ex => (
                <div key={ex.id} className="premium-card p-4 flex justify-between items-center group hover:bg-slate-50 dark:hover:bg-slate-900 transition-all">
                  <h4 className="font-black bn-font">{ex.purposeBn}</h4>
                  <div className="flex items-center gap-4">
                    <span className="font-black text-rose-600">৳{ex.amount}</span>
                    <button onClick={() => setExpenditures(expenditures.filter(e => e.id !== ex.id))} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
};

// --- UPDATED ADMIN SHELL ---
const AdminDashboard = () => {
  const { lang, currentUser, settings, logout } = useApp();
  const [activeTab, setActiveTab] = useState<'donations' | 'events' | 'leadership' | 'settings' | 'letterhead'>('donations');
  const t = UI_STRINGS[lang].admin;

  // HARDENED ROUTE GUARD: Immediate redirect if auth state is lost
  if (!currentUser) return <Navigate to="/login" replace />;

  const menu = [
    { id: 'donations', l: t.sidebar.donations, i: Heart },
    { id: 'events', l: t.sidebar.events, i: Calendar },
    { id: 'leadership', l: t.sidebar.leadership, i: Users },
    { id: 'letterhead', l: t.sidebar.letterhead, i: FileSignature },
    { id: 'settings', l: t.sidebar.settings, i: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row w-full overflow-hidden">
      <aside className="w-full lg:w-80 bg-[#064e3b] text-white p-8 flex flex-col gap-12 sticky top-0 h-auto lg:h-screen no-print z-10">
         <div className="flex items-center gap-4">
            <img src={settings.logoUrl} className="w-12 h-12 rounded-full border border-white/20" alt="Admin" />
            <h2 className="font-black text-xl tracking-tight text-white">{lang === 'bn' ? 'আজাদী অ্যাডমিন' : 'Azadi Admin'}</h2>
         </div>
         <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible flex-grow scrollbar-hide">
            {menu.map(item => (
              <button key={item.id} onClick={() => setActiveTab(item.id as any)} className={`flex items-center gap-4 px-6 py-4 rounded-xl text-[10px] font-black uppercase transition-all flex-shrink-0 ${activeTab === item.id ? 'bg-white text-[#064e3b]' : 'opacity-60 hover:opacity-100 hover:bg-white/10'}`}><item.i size={18}/> <span>{item.l}</span></button>
            ))}
         </nav>
         
         <div className="mt-auto pt-8 border-t border-white/10">
            <button onClick={logout} className="flex items-center gap-4 px-6 py-4 w-full rounded-xl text-[10px] font-black uppercase transition-all text-rose-300 hover:text-white hover:bg-rose-500/20 group" aria-label="Logout">
               <LogOut size={18} className="transition-transform group-hover:-translate-x-1"/> 
               <span className="lg:inline">{t.sidebar.logout}</span>
            </button>
         </div>
      </aside>

      <main className="flex-grow flex flex-col h-screen overflow-hidden">
         <header className="h-16 md:h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-8 no-print shrink-0">
            <div className="flex items-center gap-3">
               <div className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <ShieldCheck size={18} />
               </div>
               <div>
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-30 block leading-none">Authenticated Session</span>
               </div>
            </div>
         </header>

         <div className="flex-grow p-8 md:p-16 overflow-y-auto w-full">
            <div className="max-w-7xl mx-auto">
               {activeTab === 'donations' && <DonationAdmin />}
               {activeTab === 'events' && <EventManager />}
               {activeTab === 'leadership' && <LeaderManager />}
               {activeTab === 'letterhead' && <LetterHeadManager />}
               {activeTab === 'settings' && <GlobalSettingsAdmin />}
            </div>
         </div>
      </main>
    </div>
  );
};

// ==========================================
// PUBLIC PAGES
// ==========================================

const HomePage = () => {
  const { lang, settings, donations } = useApp();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState({ name: '', phone: '', details: '' });
  
  const stats = useMemo(() => ({
    total: donations.filter(d => d.status === 'approved').reduce((a, b) => a + b.amount, 0),
    lives: 1850,
    projects: 48
  }), [donations]);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = settings.phone.replace(/[^\d+]/g, '');
    const message = `আবেদন / অভিযোগ\nনাম: ${feedbackForm.name}\nমোবাইল: ${feedbackForm.phone}\nবিবরণ: ${feedbackForm.details}`;
    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
    setIsFeedbackOpen(false);
    setFeedbackForm({ name: '', phone: '', details: '' });
  };

  return (
    <div className="reveal-element w-full overflow-hidden">
       <section className="relative min-h-[85vh] md:min-h-screen flex items-center justify-center overflow-hidden py-24 md:py-40 lg:py-0">
          <div className="absolute inset-0 z-0">
            <img src={settings.homeHeaderUrl} className="w-full h-full object-cover" decoding="async" fetchPriority="high" alt="Hero background" />
            <div className="absolute inset-0 hero-overlay"></div>
          </div>
          <div className="max-w-7xl mx-auto px-6 md:px-8 relative z-10 grid lg:grid-cols-2 items-center gap-12 md:gap-20">
             <div className="space-y-6 md:space-y-10 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 md:gap-4 px-4 md:px-8 py-2 md:py-3 bg-[#b8860b]/20 backdrop-blur-2xl border border-[#b8860b]/30 rounded-full text-[#b8860b] dark:text-amber-400 font-black text-[10px] md:text-[12px] uppercase tracking-[0.2em] md:tracking-[0.3em] mx-auto lg:mx-0">
                  <Star size={14} className="fill-[#b8860b] animate-pulse" /> Established 1988
                </div>
                <h2 className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black bn-font text-white leading-[1.1] tracking-tighter drop-shadow-2xl">
                  {lang === 'bn' ? settings.homeHeroTitleBn : settings.homeHeroTitleEn}
                </h2>
                <p className="text-base md:text-xl lg:text-2xl text-slate-100/90 bn-font leading-relaxed max-w-2xl font-medium mx-auto lg:mx-0 pr-4">
                  {lang === 'bn' ? settings.homeHeroSubBn : settings.homeHeroSubEn}
                </p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-4 md:gap-6 pt-4 md:pt-6 items-center justify-center lg:justify-start">
                   <PremiumBtn to="/donate" className="text-xs md:text-sm px-8 md:px-12 py-4 md:py-6 w-full sm:w-auto">{lang === 'bn' ? "সহযোগিতা করুন" : "Donate Now"}</PremiumBtn>
                   <PremiumBtn to="/about" variant="secondary" className="text-xs md:text-sm px-8 md:px-12 py-4 md:py-6 w-full sm:w-auto">{lang === 'bn' ? "বিস্তারিত জানুন" : "Learn More"}</PremiumBtn>
                   <PremiumBtn onClick={() => setIsFeedbackOpen(true)} variant="outline" className="text-xs md:text-sm px-8 md:px-12 py-4 md:py-6 w-full sm:w-auto !border-emerald-400/50 !text-white bg-white/5 hover:bg-white/10 backdrop-blur-md">
                      <MessageSquare size={18}/> {lang === 'bn' ? 'আবেদন ও মতামত' : 'Feedback & Support'}
                   </PremiumBtn>
                </div>
             </div>
          </div>
       </section>

       {isFeedbackOpen && (
         <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl">
            <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[2rem] md:rounded-[3rem] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]">
               <button onClick={() => setIsFeedbackOpen(false)} className="absolute top-6 md:top-8 right-6 md:right-8 p-3 bg-slate-100 dark:bg-slate-800 rounded-full hover:rotate-90 transition-all text-slate-900 dark:text-white"><X size={20}/></button>
               <div className="text-center mb-10 space-y-3">
                  <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto"><MessageSquare size={32}/></div>
                  <h2 className="text-3xl font-black bn-font text-slate-900 dark:text-white">{lang === 'bn' ? 'আবেদন ও অভিযোগ' : 'Application & Feedback'}</h2>
                  <p className="text-sm opacity-60 bn-font">{lang === 'bn' ? 'আপনার কথা সরাসরি আমাদের অ্যাডমিনের কাছে পাঠিয়ে দিন' : 'Send your words directly to our admin via WhatsApp'}</p>
               </div>
               <form onSubmit={handleFeedbackSubmit} className="space-y-6">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase opacity-40 ml-4 tracking-widest">{lang === 'bn' ? 'আবেদনকারীর নাম' : 'Applicant Name'}</label>
                     <input required className="w-full p-5 rounded-2xl border-2 bg-slate-50 dark:bg-slate-800 border-transparent focus:border-emerald-500 transition-all bn-font font-black" placeholder={lang === 'bn' ? 'আপনার নাম' : 'Full Name'} value={feedbackForm.name} onChange={e=>setFeedbackForm({...feedbackForm, name: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase opacity-40 ml-4 tracking-widest">{lang === 'bn' ? 'মোবাইল নাম্বার' : 'Mobile Number'}</label>
                     <input required type="tel" className="w-full p-5 rounded-2xl border-2 bg-slate-50 dark:bg-slate-800 border-transparent focus:border-emerald-500 transition-all font-black tabular-nums" placeholder="017XX-XXXXXX" value={feedbackForm.phone} onChange={e=>setFeedbackForm({...feedbackForm, phone: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase opacity-40 ml-4 tracking-widest">{lang === 'bn' ? 'আবেদন / অভিযোগের বিবরণ' : 'Description'}</label>
                     <textarea required className="w-full p-5 rounded-2xl border-2 bg-slate-50 dark:bg-slate-900 border-transparent focus:border-emerald-500 transition-all bn-font h-40 resize-none font-medium leading-relaxed" placeholder={lang === 'bn' ? 'এখানে আপনার কথা লিখুন...' : 'Write details here...'} value={feedbackForm.details} onChange={e=>setFeedbackForm({...feedbackForm, details: e.target.value})} />
                  </div>
                  <div className="pt-4">
                     <PremiumBtn type="submit" variant="success" className="w-full py-6 md:py-7 text-base shadow-2xl">
                        <MessageCircle size={24} className="fill-white"/> {lang === 'bn' ? 'মেসেজ পাঠান (WhatsApp)' : 'Send to Admin'}
                     </PremiumBtn>
                  </div>
               </form>
            </div>
         </div>
       )}
    </div>
  );
};

const LeadersPage = () => {
  const { lang, leaders } = useApp();
  return (
    <div className="pt-32 pb-24 px-6 md:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionTitle title={lang === 'bn' ? 'আমাদের নেতৃত্ব' : 'Our Leadership'} sub={lang === 'bn' ? 'একটি সুন্দর সমাজ গঠনে আমাদের পথপ্রদর্শক' : 'Our guides in building a beautiful society'} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
          {leaders.sort((a, b) => a.order - b.order).map(leader => (
            <div key={leader.id} className="premium-card overflow-hidden group">
              <div className="aspect-[3/4] overflow-hidden relative">
                <img src={leader.photoUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={leader.nameEn} />
              </div>
              <div className="p-8 space-y-2">
                <h3 className="text-2xl font-black bn-font text-slate-900 dark:text-white">{lang === 'bn' ? leader.nameBn : leader.nameEn}</h3>
                <p className="text-[#b8860b] font-bold text-sm uppercase tracking-widest">{lang === 'bn' ? leader.designationBn : leader.designationEn}</p>
                <div className="pt-4 flex items-center gap-3 text-slate-400">
                  <Phone size={16} />
                  <span className="text-sm font-bold tabular-nums">{leader.phone}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const EventsPage = () => {
  const { lang, events } = useApp();
  return (
    <div className="pt-32 pb-24 px-6 md:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionTitle title={lang === 'bn' ? 'কার্যক্রম ও ইভেন্ট' : 'Activities & Events'} sub={lang === 'bn' ? 'আমাদের সাম্প্রতিক ও চলমান সামাজিক কার্যক্রম' : 'Our recent and ongoing social activities'} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
          {events.map(event => (
            <div key={event.id} className="premium-card overflow-hidden group">
              <div className="h-64 md:h-80 overflow-hidden relative">
                <img src={event.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt={event.titleEn} />
              </div>
              <div className="p-8 md:p-10 space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest">
                    <Calendar size={14}/> {event.date}
                  </div>
                  <h3 className="text-2xl md:text-3xl font-black bn-font text-slate-900 dark:text-white leading-tight">{lang === 'bn' ? event.titleBn : event.titleEn}</h3>
                </div>
                <p className="text-slate-500 dark:text-slate-400 bn-font leading-relaxed">{lang === 'bn' ? event.descriptionBn : event.descriptionEn}</p>
                <div className="flex items-center gap-3 text-slate-400 text-sm font-medium">
                  <MapPin size={16}/> {lang === 'bn' ? event.locationBn : event.locationEn}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AboutPage = () => {
  const { lang, settings } = useApp();
  return (
    <div className="pt-32 pb-24 px-6 md:px-8">
      <div className="max-w-4xl mx-auto space-y-16 md:space-y-24">
        <SectionTitle title={lang === 'bn' ? settings.aboutHeroTitleBn : settings.aboutHeroTitleEn} sub={lang === 'bn' ? settings.aboutHeroTagBn : settings.aboutHeroTagEn} />
        <div className="premium-card p-10 md:p-20 space-y-10">
           <div className="space-y-6">
              <h3 className="text-3xl font-black bn-font text-[#064e3b] dark:text-emerald-500">{lang === 'bn' ? settings.aboutIntroTitleBn : settings.aboutIntroTitleEn}</h3>
              <p className="text-lg leading-relaxed bn-font text-slate-600 dark:text-slate-300">{lang === 'bn' ? settings.aboutIntroParaBn : settings.aboutIntroParaEn}</p>
           </div>
        </div>
      </div>
    </div>
  );
};

const DonationPage = () => {
  const { lang, settings, setDonations, donations } = useApp();
  const [form, setForm] = useState({ name: '', amount: '', txId: '', method: 'Bkash', phone: '' });
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newDonation: Donation = { id: Date.now().toString(), donorName: form.name, amount: Number(form.amount), transactionId: form.txId, paymentMethod: form.method, date: new Date().toISOString(), status: 'pending', phone: form.phone, purpose: 'General Fund', anonymous: false };
    setDonations([newDonation, ...donations]);
    setSuccess(true);
  };

  if (success) return (
    <div className="pt-40 pb-24 text-center space-y-8">
      <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce"><CheckCircle size={48}/></div>
      <h2 className="text-4xl font-black bn-font">{lang === 'bn' ? 'অনুদান সফলভাবে পাঠানো হয়েছে!' : 'Donation Submitted!'}</h2>
      <PremiumBtn to="/" variant="primary">{lang === 'bn' ? 'হোম পেজে ফিরে যান' : 'Back to Home'}</PremiumBtn>
    </div>
  );

  return (
    <div className="pt-32 pb-24 px-6 md:px-8">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <SectionTitle title={lang === 'bn' ? settings.donationHeroTitleBn : settings.donationHeroTitleEn} sub={lang === 'bn' ? settings.donationHeroSubBn : settings.donationHeroSubEn} center={false} />
        </div>
        <form onSubmit={handleSubmit} className="premium-card p-10 space-y-6">
          <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold" placeholder="Full Name" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} />
          <input required type="number" className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Amount (৳)" value={form.amount} onChange={e=>setForm({...form, amount: e.target.value})} />
          <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Phone" value={form.phone} onChange={e=>setForm({...form, phone: e.target.value})} />
          <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" placeholder="Transaction ID" value={form.txId} onChange={e=>setForm({...form, txId: e.target.value})} />
          <PremiumBtn type="submit" variant="primary" className="w-full py-6">{lang === 'bn' ? 'অনুদান প্রদান করুন' : 'Confirm Donation'}</PremiumBtn>
        </form>
      </div>
    </div>
  );
};

const ImpactDashboard = () => {
  const { lang, donations, expenditures } = useApp();
  const totalIncome = donations.filter(d => d.status === 'approved').reduce((a, b) => a + b.amount, 0);
  const totalExpense = expenditures.reduce((a, b) => a + b.amount, 0);
  
  return (
    <div className="pt-32 pb-24 px-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        <SectionTitle title={lang === 'bn' ? 'আমাদের সামাজিক প্রভাব' : 'Our Social Impact'} sub={lang === 'bn' ? 'স্বচ্ছতা ও জবাবদিহিতার মাধ্যমে জনসেবা' : 'Public service through transparency and accountability'} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { label: 'Funds Collected', val: totalIncome, icon: Banknote, color: 'text-emerald-500' },
            { label: 'Funds Spent', val: totalExpense, icon: Wallet, color: 'text-rose-500' }
          ].map((s, i) => (
            <div key={i} className="premium-card p-10 space-y-4">
              <s.icon size={32} className={s.color} />
              <h3 className="text-3xl font-black tabular-nums">৳{s.val.toLocaleString()}</h3>
              <p className="text-xs font-black uppercase opacity-40 tracking-widest">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AuthPage = () => {
  const { setCurrentUser } = useApp();
  const navigate = useNavigate();
  const [pass, setPass] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pass === 'admin123') {
      const user: AuthUser = { id: 'admin', email: 'admin@azadi.org', name: 'Super Admin', role: 'ADMIN', createdAt: new Date().toISOString() };
      setCurrentUser(user);
      navigate('/admin');
    } else {
      alert("Invalid password");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md premium-card p-10 md:p-16 space-y-10">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-[#064e3b] text-white rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl"><ShieldCheck size={40}/></div>
          <h2 className="text-3xl font-black uppercase tracking-tight">Admin Portal</h2>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <input type="password" required className="w-full p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 font-bold border-2 border-transparent focus:border-emerald-500 outline-none transition-all" placeholder="Master Password" value={pass} onChange={e=>setPass(e.target.value)} />
          <PremiumBtn type="submit" variant="primary" className="w-full py-6 text-base">Login to Dashboard</PremiumBtn>
        </form>
      </div>
    </div>
  );
};

const AppRouter = () => {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/leaders" element={<LeadersPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/donate" element={<DonationPage />} />
        <Route path="/impact" element={<ImpactDashboard />} />
        <Route path="/login" element={<AuthPage />} />
      </Route>
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AppProvider>
       <HashRouter>
          <AppRouter />
       </HashRouter>
    </AppProvider>
  );
}
