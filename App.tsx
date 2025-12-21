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
  MessageSquare, Type, Database, RefreshCw, User as UserIcon
} from 'lucide-react';

// Firebase Live Bindings
import { collection, doc, getDocs, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { DB_LIVE } from './db';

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
  isDataLoaded: boolean;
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
  
  // Local cache initialization
  const [donations, setDonations] = useState<Donation[]>(JSON.parse(localStorage.getItem('az_donations') || JSON.stringify(MOCK_DONATIONS)));
  const [leaders, setLeaders] = useState<Leader[]>(JSON.parse(localStorage.getItem('az_leaders') || JSON.stringify(MOCK_LEADERS)));
  const [events, setEvents] = useState<AzadiEvent[]>(JSON.parse(localStorage.getItem('az_events') || JSON.stringify(MOCK_EVENTS)));
  const [expenditures, setExpenditures] = useState<Expenditure[]>(JSON.parse(localStorage.getItem('az_expenditures') || JSON.stringify(MOCK_EXPENDITURES)));
  const [settings, setSettings] = useState<AppSettings>(JSON.parse(localStorage.getItem('az_settings') || JSON.stringify(INITIAL_SETTINGS)));

  // Critical hydration logic: prevent mock defaults from overwriting Firestore
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const isHydrating = useRef(true);

  // Persistence logic for session
  useEffect(() => { 
    if (currentUser) {
      localStorage.setItem('az_user', JSON.stringify(currentUser)); 
    } else {
      localStorage.removeItem('az_user');
    }
  }, [currentUser]);

  // DB Sync - FETCH (Single Source of Truth Hydration)
  useEffect(() => {
    if (!DB_LIVE || !db) {
      setIsDataLoaded(true);
      isHydrating.current = false;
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

        // Prioritize Cloud Settings to ensure Logo/Flag persistence
        if (!settSnap.empty) {
          const cloudSettings = settSnap.docs.find(d => d.id === 'settings')?.data();
          if (cloudSettings) {
            setSettings(cloudSettings as AppSettings);
          }
        }
        
        if (!leadSnap.empty) setLeaders(leadSnap.docs.map(d => d.data() as Leader));
        if (!evntSnap.empty) setEvents(evntSnap.docs.map(d => d.data() as AzadiEvent));
        if (!donSnap.empty) setDonations(donSnap.docs.map(d => d.data() as Donation));
        if (!expSnap.empty) setExpenditures(expSnap.docs.map(d => d.data() as Expenditure));
        
        // Mark hydration complete AFTER state updates are queued
        setIsDataLoaded(true);
        isHydrating.current = false;
        console.log("Azadi Cloud Hydration Complete.");
      } catch (err) {
        console.warn("Firestore access failed. Using local storage/defaults.", err);
        setIsDataLoaded(true);
        isHydrating.current = false;
      }
    };

    syncFromCloud();
  }, []);

  // DB Sync - AUTO-PUSH (Background Protection)
  useEffect(() => {
    // PREVENT DESTRUCTIVE OVERWRITE: 
    if (!DB_LIVE || !db || !isDataLoaded || isHydrating.current) return;
    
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
          ...donations.slice(0, 50).map(d => setDoc(doc(db, 'donations', d.id), d)),
          ...leaders.map(l => setDoc(doc(db, 'leaders', l.id), l)),
          ...events.map(e => setDoc(doc(db, 'events', e.id), e)),
          ...expenditures.map(ex => setDoc(doc(db, 'expenditures', ex.id), ex))
        ]);
      } catch (err) {
        console.error("Cloud background sync failed:", err);
      }
    };

    const timer = setTimeout(syncToCloud, 4000); 
    return () => clearTimeout(timer);
  }, [settings, donations, leaders, events, expenditures, lang, isDataLoaded]);

  // FORCE SYNC: The "Final Authority" save for branding changes
  const forceSync = async () => {
    if (!DB_LIVE || !db) return false;
    try {
      await setDoc(doc(db, 'config', 'settings'), settings);
      localStorage.setItem('az_settings', JSON.stringify(settings));
      return true;
    } catch (err) {
      console.error("Critical: Manual database sync failed.", err);
      throw err;
    }
  };

  useEffect(() => { 
    localStorage.setItem('az_theme', theme); 
    document.body.className = theme;
  }, [theme]);

  // STABLE LOGOUT SYSTEM
  const logout = () => {
    if (window.confirm(UI_STRINGS[lang].admin.logoutPrompt)) {
      localStorage.removeItem('az_user');
      localStorage.removeItem('az_lang');
      sessionStorage.clear();
      setCurrentUser(null);
      window.location.href = window.location.origin + window.location.pathname + '#/login';
      window.location.reload();
    }
  };

  return (
    <AppContext.Provider value={{
      lang, setLang, theme, toggleTheme: () => setTheme(prev => prev === 'light' ? 'dark' : 'light'),
      currentUser, setCurrentUser, donations, setDonations, leaders, setLeaders,
      events, setEvents, settings, setSettings, expenditures, setExpenditures,
      logout, forceSync, isDataLoaded
    }}>
      {(!isDataLoaded && DB_LIVE) ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-slate-950 p-8 space-y-6">
          <div className="w-20 h-20 border-8 border-[#064e3b] border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center space-y-3">
            <h2 className="bn-font font-black text-2xl text-[#064e3b] dark:text-emerald-500">আজাদী ডাটাবেস লোড হচ্ছে...</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Synchronizing Global Branding Assets</p>
          </div>
        </div>
      ) : children}
    </AppContext.Provider>
  );
};

// --- Shared Components ---

const ImageUpload = ({ onUpload, label, className = "" }: { onUpload: (base64: string) => void, label: string, className?: string }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("ইমেজ ফাইল ২ মেগাবাইটের বেশি হতে পারবে না।");
        return;
      }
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
        className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border border-dashed border-slate-300 dark:border-slate-600 shadow-sm"
      >
        <ImageIcon size={14} />
        {label}
      </button>
    </div>
  );
};

// --- UI Strings ---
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
    success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-amber-900/20",
    danger: "bg-rose-500 text-white hover:bg-rose-600 shadow-rose-900/20"
  };
  
  if (to) return <Link to={to} className={`${base} ${styles[variant]} ${className}`}>{children}</Link>;
  return <button disabled={disabled} type={type} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>{children}</button>;
};

// ==========================================
// CORE LAYOUTS
// ==========================================

const AdminNavbar = () => {
  const { lang, settings, currentUser, logout, theme, toggleTheme } = useApp();
  return (
    <header className="h-20 bg-[#064e3b] text-white flex items-center justify-between px-6 md:px-10 shadow-2xl z-[100] no-print relative">
      <div className="flex items-center gap-4">
        <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-all">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center p-1.5 shadow-lg overflow-hidden">
            <img src={settings.logoUrl} className="w-full h-full object-contain" alt="Logo" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm md:text-lg font-black bn-font uppercase leading-tight">{lang === 'bn' ? settings.nameBn : settings.nameEn}</h1>
            <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">Admin Dashboard</span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        <div className="hidden md:flex items-center gap-3 bg-white/10 px-4 py-2 rounded-xl border border-white/10">
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white">
            <UserIcon size={16} />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-black uppercase leading-none">{currentUser?.name}</span>
            <span className="text-[8px] opacity-60 uppercase tracking-widest">{currentUser?.role}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
           <button onClick={toggleTheme} className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
             {theme === 'light' ? <Moon size={18}/> : <Sun size={18}/>}
           </button>
           <Link to="/" className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all group relative">
             <Globe size={18}/>
             <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-800 text-white text-[8px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">Back to Site</span>
           </Link>
           <button onClick={logout} className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center hover:bg-rose-500/30 transition-all border border-rose-500/30">
             <LogOut size={18}/>
           </button>
        </div>
      </div>
    </header>
  );
};

const AdminFooter = () => {
  const { lang, settings } = useApp();
  const currentYear = new Date().getFullYear();
  return (
    <footer className="py-8 px-10 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 no-print text-slate-500 dark:text-slate-400">
      <div className="flex items-center gap-4">
        <div className="w-8 h-8 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center p-1.5 border border-slate-200 dark:border-slate-700">
          <img src={settings.logoUrl} className="w-full h-full object-contain" />
        </div>
        <p className="text-[10px] font-black uppercase tracking-widest bn-font">
          © {currentYear} {lang === 'bn' ? settings.nameBn : settings.nameEn}. {lang === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত' : 'All Rights Reserved'}.
        </p>
      </div>
      <div className="flex items-center gap-6">
        <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 italic">{settings.sloganEn}</span>
        <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700"></div>
        <p className="text-[9px] font-black uppercase tracking-widest">Version 2.5.0-PRO</p>
      </div>
    </footer>
  );
};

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

// --- SETTINGS MANAGER ---
const GlobalSettingsAdmin = () => {
  const { lang, settings, setSettings, forceSync } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const handleGlobalSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatus("Cloud-এ সেভ করা হচ্ছে...");
    try {
      const success = await forceSync();
      if (success) {
        setSyncStatus("সফলভাবে ক্লাউডে সেভ হয়েছে!");
        setTimeout(() => setSyncStatus(null), 5000);
      } else {
        setSyncStatus("সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
        setTimeout(() => setSyncStatus(null), 5000);
      }
    } catch (err) {
      setSyncStatus("Error: ডাটাবেস এর সাথে যোগাযোগ বিচ্ছিন্ন।");
      setTimeout(() => setSyncStatus(null), 5000);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.globalSettings} icon={Settings} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
        <div className="premium-card p-8 space-y-8 shadow-xl">
           <h3 className="text-xl font-black bn-font border-b pb-4">Brand Identity (Logo & Flag)</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-xs font-black opacity-40 uppercase tracking-[0.2em]">Organization Logo</label>
                <div className="flex flex-col gap-4">
                   <div className="w-28 h-28 rounded-3xl border-2 border-slate-100 dark:border-slate-800 bg-white overflow-hidden flex items-center justify-center p-3 shadow-inner">
                      <img src={settings.logoUrl} className="max-w-full max-h-full object-contain" alt="Logo Preview" />
                   </div>
                   <ImageUpload label="Update Logo" onUpload={(b) => setSettings({...settings, logoUrl: b})} />
                </div>
              </div>
              <div className="space-y-4">
                <label className="text-xs font-black opacity-40 uppercase tracking-[0.2em]">Organization Flag</label>
                <div className="flex flex-col gap-4">
                   <div className="w-28 h-20 rounded-2xl border-2 border-slate-100 dark:border-slate-800 bg-white overflow-hidden shadow-inner">
                      <img src={settings.flagUrl} className="w-full h-full object-cover" alt="Flag Preview" />
                   </div>
                   <ImageUpload label="Update Flag" onUpload={(b) => setSettings({...settings, flagUrl: b})} />
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-black opacity-40 uppercase tracking-widest">Org Name (BN)</label>
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold border border-slate-200 dark:border-slate-800" value={settings.nameBn} onChange={e => setSettings({...settings, nameBn: e.target.value})} />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-black opacity-40 uppercase tracking-widest">Org Name (EN)</label>
                <input className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold border border-slate-200 dark:border-slate-800" value={settings.nameEn} onChange={e => setSettings({...settings, nameEn: e.target.value})} />
              </div>
           </div>
        </div>
        
        <div className="space-y-8">
          <div className="premium-card p-8 space-y-6 shadow-xl">
             <h3 className="text-xl font-black bn-font border-b pb-4">Hero Content Management</h3>
             <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black opacity-40 uppercase tracking-widest">Home Page Banner Image</label>
                  <div className="flex flex-col gap-3">
                    <img src={settings.homeHeaderUrl} className="w-full h-32 object-cover rounded-xl shadow-sm border border-slate-100" />
                    <ImageUpload label="Change Banner" onUpload={(b) => setSettings({...settings, homeHeaderUrl: b})} />
                  </div>
                </div>
             </div>
          </div>
          
          <div className="flex flex-col items-end gap-4 bg-white/50 dark:bg-slate-900/50 p-6 rounded-[2rem] border border-dashed border-slate-200 dark:border-slate-800">
             {syncStatus && (
                <div className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 animate-pulse ${syncStatus.includes('Error') || syncStatus.includes('সমস্যা') ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-600'}`}>
                   {syncStatus.includes('সফল') ? <CheckCircle size={16}/> : <RefreshCw size={16} className="animate-spin" />}
                   {syncStatus}
                </div>
             )}
             <PremiumBtn onClick={handleGlobalSync} variant="primary" className="px-16 py-6 text-base w-full shadow-2xl" disabled={isSyncing}>
                {isSyncing ? <Loader2 size={24} className="animate-spin" /> : <Save size={24}/>} 
                {isSyncing ? 'সিঙ্ক্রোনাইজ হচ্ছে...' : 'Permanently Save Branding to Cloud'}
             </PremiumBtn>
             <p className="text-[9px] font-bold uppercase opacity-40 tracking-widest text-right max-w-sm leading-relaxed">
                লোগো, ফ্ল্যাগ বা নাম পরিবর্তনের পর অবশ্যই এই বাটনে ক্লিক করুন যাতে এটি স্থায়ীভাবে ডাটাবেসে সেভ হয় এবং সবার কাছে দৃশ্যমান হয়।
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- AUTH PAGE ---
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
      alert("ভুল পাসওয়ার্ড। আবার চেষ্টা করুন।");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md premium-card p-10 md:p-16 space-y-10 shadow-3xl">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-[#064e3b] text-white rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl animate-pulse"><ShieldCheck size={40}/></div>
          <h2 className="text-3xl font-black uppercase tracking-tight text-slate-900 dark:text-white">Admin Access</h2>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Azadi Identity Portal</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <input type="password" required className="w-full p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 font-bold border-2 border-transparent focus:border-[#064e3b] outline-none transition-all shadow-inner" placeholder="Enter Admin Password" value={pass} onChange={e=>setPass(e.target.value)} />
          <PremiumBtn type="submit" variant="primary" className="w-full py-7 text-base shadow-2xl">Login to Dashboard</PremiumBtn>
        </form>
      </div>
    </div>
  );
};

// --- REST OF THE COMPONENTS ---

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

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.eventManager} icon={Calendar} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <form onSubmit={handleSave} className="premium-card p-8 space-y-6">
           <h3 className="text-xl font-black bn-font">ইভেন্ট ম্যানেজমেন্ট</h3>
           <div className="space-y-4">
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold" placeholder="টাইটেল (BN)" value={form.titleBn} onChange={e => setForm({...form, titleBn: e.target.value})} />
              <input required type="date" className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
              <ImageUpload label="Upload Image" onUpload={(b) => setForm({...form, imageUrl: b})} />
           </div>
           <PremiumBtn type="submit" variant="primary" className="w-full py-4">Save Event</PremiumBtn>
        </form>
        <div className="lg:col-span-2 space-y-4">
          {events.map(ev => (
            <div key={ev.id} className="premium-card p-4 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <img src={ev.imageUrl} className="w-12 h-12 rounded-lg object-cover" />
                <h4 className="font-black bn-font">{lang === 'bn' ? ev.titleBn : ev.titleEn}</h4>
              </div>
              <button onClick={() => setEvents(events.filter(e => e.id !== ev.id))} className="text-rose-500 p-2"><Trash2/></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const LeaderManager = () => {
  const { lang, leaders, setLeaders } = useApp();
  const t = UI_STRINGS[lang].admin;
  const [form, setForm] = useState<Partial<Leader>>({ nameBn: '', nameEn: '', designationBn: '', photoUrl: '', phone: '' });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setLeaders([{ ...form, id: Date.now().toString(), order: leaders.length + 1 } as Leader, ...leaders]);
    setForm({ nameBn: '', nameEn: '', designationBn: '', photoUrl: '', phone: '' });
  };

  return (
    <div className="space-y-12 reveal-element">
      <AdminSectionHeader title={t.titles.leadershipLab} icon={Users} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <form onSubmit={handleSave} className="premium-card p-8 space-y-6">
           <h3 className="text-xl font-black bn-font">নেতৃত্ব যোগ করুন</h3>
           <div className="space-y-4">
              <input required className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 bn-font font-bold" placeholder="নাম (BN)" value={form.nameBn} onChange={e => setForm({...form, nameBn: e.target.value})} />
              <ImageUpload label="Upload Photo" onUpload={(b) => setForm({...form, photoUrl: b})} />
           </div>
           <PremiumBtn type="submit" variant="primary" className="w-full py-4">Save Leader</PremiumBtn>
        </form>
        <div className="lg:col-span-2 space-y-4">
           {leaders.map(l => (
             <div key={l.id} className="premium-card p-4 flex justify-between items-center">
               <h4 className="font-black bn-font">{lang === 'bn' ? l.nameBn : l.nameEn}</h4>
               <button onClick={() => setLeaders(leaders.filter(item => item.id !== l.id))} className="text-rose-500 p-2"><Trash2/></button>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

const DonationAdmin = () => {
  const { donations, setDonations } = useApp();
  return (
    <div className="space-y-8">
      <AdminSectionHeader title="Accounting Control" icon={Receipt} />
      {donations.map(d => (
        <div key={d.id} className="premium-card p-6 flex justify-between items-center border-l-4 border-emerald-500">
          <div><h4 className="font-black">{d.donorName}</h4><p className="text-xs opacity-50">৳{d.amount} • {d.paymentMethod}</p></div>
          <div className="flex gap-2">
            <button onClick={() => setDonations(donations.filter(x => x.id !== d.id))} className="text-rose-500"><Trash2 size={20}/></button>
          </div>
        </div>
      ))}
    </div>
  );
};

const LetterHeadManager = () => {
  const { lang, settings, setSettings, leaders } = useApp();
  return (
    <div className="space-y-8 no-print">
      <AdminSectionHeader title="Letter Head Editor" icon={FileSignature} />
      <div className="premium-card p-8 space-y-6">
        <textarea className="w-full h-80 p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl bn-font" value={lang === 'bn' ? settings.lhContentBn : settings.lhContentEn} onChange={e => setSettings({...settings, [lang === 'bn' ? 'lhContentBn' : 'lhContentEn']: e.target.value})} />
        <PremiumBtn onClick={() => window.print()} variant="success"><Printer size={20}/> Print View</PremiumBtn>
      </div>
    </div>
  );
};

// --- PUBLIC PAGES ---
const HomePage = () => {
  const { lang, settings } = useApp();
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden py-40">
      <div className="absolute inset-0 z-0"><img src={settings.homeHeaderUrl} className="w-full h-full object-cover" /><div className="absolute inset-0 hero-overlay"></div></div>
      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center lg:text-left space-y-10">
        <h2 className="text-6xl md:text-8xl font-black bn-font text-white leading-tight drop-shadow-2xl">{lang === 'bn' ? settings.homeHeroTitleBn : settings.homeHeroTitleEn}</h2>
        <p className="text-xl md:text-2xl text-slate-100 bn-font max-w-2xl font-medium">{lang === 'bn' ? settings.homeHeroSubBn : settings.homeHeroSubEn}</p>
        <div className="flex gap-6 justify-center lg:justify-start">
           <PremiumBtn to="/donate">Donate Now</PremiumBtn>
           <PremiumBtn to="/about" variant="secondary">Learn More</PremiumBtn>
        </div>
      </div>
    </section>
  );
};

const LeadersPage = () => {
  const { lang, leaders } = useApp();
  return (
    <div className="pt-32 pb-24 px-6 max-w-7xl mx-auto">
      <SectionTitle title={lang === 'bn' ? 'আমাদের নেতৃত্ব' : 'Our Leadership'} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
        {leaders.map(l => (
          <div key={l.id} className="premium-card overflow-hidden">
            <img src={l.photoUrl} className="w-full h-80 object-cover" />
            <div className="p-8"><h3 className="text-2xl font-black bn-font">{lang === 'bn' ? l.nameBn : l.nameEn}</h3><p className="text-[#b8860b] font-bold">{lang === 'bn' ? l.designationBn : l.designationEn}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
};

const EventsPage = () => {
  const { lang, events } = useApp();
  return (
    <div className="pt-32 pb-24 px-6 max-w-7xl mx-auto">
      <SectionTitle title={lang === 'bn' ? 'কার্যক্রম ও ইভেন্ট' : 'Activities & Events'} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {events.map(e => (
          <div key={e.id} className="premium-card overflow-hidden">
            <img src={e.imageUrl} className="w-full h-80 object-cover" />
            <div className="p-8"><h3 className="text-2xl font-black bn-font">{lang === 'bn' ? e.titleBn : e.titleEn}</h3><p className="opacity-50">{e.date}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AboutPage = () => {
  const { lang, settings } = useApp();
  return (
    <div className="pt-40 pb-24 px-6 max-w-4xl mx-auto text-center">
      <SectionTitle title={lang === 'bn' ? settings.aboutHeroTitleBn : settings.aboutHeroTitleEn} />
      <p className="text-xl leading-relaxed bn-font text-slate-600 dark:text-slate-300">{lang === 'bn' ? settings.aboutIntroParaBn : settings.aboutIntroParaEn}</p>
    </div>
  );
};

const DonationPage = () => {
  const { lang, settings } = useApp();
  return (
    <div className="pt-40 pb-24 px-6 max-w-4xl mx-auto text-center">
      <SectionTitle title={lang === 'bn' ? settings.donationHeroTitleBn : settings.donationHeroTitleEn} />
      <div className="premium-card p-12 bg-slate-50 dark:bg-slate-900 border-l-4 border-[#064e3b]">
         <h4 className="text-3xl font-black bn-font mb-4">বিকাশ / নগদ পেমেন্ট করুন</h4>
         <p className="text-2xl font-bold">{settings.phone}</p>
         <p className="mt-4 opacity-50">পেমেন্ট করার পর ট্রানজেকশন আইডি আমাদের অ্যাডমিনকে জানান।</p>
      </div>
    </div>
  );
};

const ImpactDashboard = () => {
  const { lang, donations } = useApp();
  const total = donations.reduce((acc, curr) => acc + curr.amount, 0);
  return (
    <div className="pt-32 pb-24 px-6 max-w-7xl mx-auto">
      <SectionTitle title="Impact Analytics" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="premium-card p-10 text-center"><h3 className="text-5xl font-black text-emerald-500">৳{total.toLocaleString()}</h3><p className="uppercase tracking-widest text-xs mt-4">Total Aid Collected</p></div>
        <div className="premium-card p-10 text-center"><h3 className="text-5xl font-black text-amber-500">1,850+</h3><p className="uppercase tracking-widest text-xs mt-4">Families Assisted</p></div>
        <div className="premium-card p-10 text-center"><h3 className="text-5xl font-black text-indigo-500">32</h3><p className="uppercase tracking-widest text-xs mt-4">Completed Projects</p></div>
      </div>
    </div>
  );
};

// --- ADMIN SHELL ---
const AdminDashboard = () => {
  const { lang, currentUser, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'donations' | 'events' | 'leadership' | 'settings' | 'letterhead'>('donations');

  if (!currentUser) return <Navigate to="/login" replace />;

  const menu = [
    { id: 'donations', l: UI_STRINGS[lang].admin.sidebar.donations, i: Heart },
    { id: 'events', l: UI_STRINGS[lang].admin.sidebar.events, i: Calendar },
    { id: 'leadership', l: UI_STRINGS[lang].admin.sidebar.leadership, i: Users },
    { id: 'letterhead', l: UI_STRINGS[lang].admin.sidebar.letterhead, i: FileSignature },
    { id: 'settings', l: UI_STRINGS[lang].admin.sidebar.settings, i: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col w-full">
      {/* Admin Navbar */}
      <AdminNavbar />

      <div className="flex-grow flex flex-col lg:flex-row w-full overflow-hidden">
        {/* Admin Sidebar */}
        <aside className="w-full lg:w-72 bg-[#064e3b] text-white p-6 flex flex-col gap-8 no-print lg:h-[calc(100vh-5rem)] sticky top-20 z-40">
           <nav className="flex flex-col gap-2 flex-grow">
              {menu.map(item => (
                <button 
                  key={item.id} 
                  onClick={() => setActiveTab(item.id as any)} 
                  className={`flex items-center gap-4 px-5 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === item.id ? 'bg-white text-[#064e3b] shadow-xl' : 'opacity-60 hover:opacity-100 hover:bg-white/10'}`}
                >
                  <item.i size={18}/> 
                  <span>{item.l}</span>
                </button>
              ))}
           </nav>
           <div className="p-4 bg-emerald-900/30 rounded-2xl border border-white/10">
              <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-2">Logged in as</p>
              <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-[10px] font-bold">
                    {currentUser.name.charAt(0)}
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[10px] font-bold truncate max-w-[120px]">{currentUser.name}</span>
                    <span className="text-[8px] opacity-60">ID: {currentUser.id}</span>
                 </div>
              </div>
           </div>
        </aside>

        {/* Admin Content Area */}
        <main className="flex-grow p-6 md:p-12 overflow-y-auto w-full lg:h-[calc(100vh-5rem)]">
           <div className="max-w-7xl mx-auto min-h-full pb-10">
              {activeTab === 'donations' && <DonationAdmin />}
              {activeTab === 'events' && <EventManager />}
              {activeTab === 'leadership' && <LeaderManager />}
              {activeTab === 'letterhead' && <LetterHeadManager />}
              {activeTab === 'settings' && <GlobalSettingsAdmin />}
           </div>
        </main>
      </div>

      {/* Admin Footer */}
      <AdminFooter />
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
       <HashRouter><AppRouter /></HashRouter>
    </AppProvider>
  );
}
