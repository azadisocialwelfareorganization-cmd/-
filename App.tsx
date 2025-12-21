
import React, { useState, useEffect, createContext, useContext, useRef, useMemo } from 'react';
import { HashRouter, Routes, Route, Link, useNavigate, Navigate, NavLink, Outlet } from 'react-router-dom';
import { 
  Home, Users, Heart, Calendar, ShieldCheck, 
  LogIn, Settings, LogOut, CheckCircle, MapPin, Phone, 
  BarChart3, Moon, Sun, Globe, ImageIcon, 
  Clock, TrendingUp, Loader2, XCircle, Send, CreditCard,
  ExternalLink, Mail, ArrowRight, Share2, Filter, Activity,
  Trash2, Edit, Plus, FileText, Printer, Check, X, UserCheck, Flag, Upload, Save, Languages
} from 'lucide-react';

// Firebase
import { collection, doc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp, query, orderBy, limit, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { DB_LIVE } from './db';

import { Language, AppSettings, User as AuthUser, Leader, AzadiEvent, Donation } from './types';
import { INITIAL_SETTINGS, MOCK_LEADERS, MOCK_EVENTS } from './constants';

// --- Context ---
interface AppContextType {
  lang: Language; setLang: (l: Language) => void;
  theme: 'light' | 'dark'; toggleTheme: () => void;
  currentUser: AuthUser | null; setCurrentUser: (u: AuthUser | null) => void;
  settings: AppSettings;
  leaders: Leader[];
  events: AzadiEvent[];
  allDonations: Donation[];
  recentDonations: Donation[];
  logout: () => void;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  isDataLoaded: boolean;
  notify: (type: 'success' | 'error', msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);
const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error("useApp must be used within AppProvider");
  return c;
};

// --- App Provider ---
const AppProvider = ({ children }: { children?: React.ReactNode }) => {
  const [lang, setLang] = useState<Language>(localStorage.getItem('az_lang') as Language || 'bn');
  const [theme, setTheme] = useState<'light' | 'dark'>(localStorage.getItem('az_theme') as any || 'light');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(JSON.parse(localStorage.getItem('az_user') || 'null'));
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [notification, setNotification] = useState<{type: 'success' | 'error', msg: string} | null>(null);
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('az_cache_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });
  
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [events, setEvents] = useState<AzadiEvent[]>([]);
  const [allDonations, setAllDonations] = useState<Donation[]>([]);

  const notify = (type: 'success' | 'error', msg: string) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    if (!DB_LIVE || !db) { setIsDataLoaded(true); return; }
    
    // Check and Initialize Settings in Firestore if empty
    const initSettings = async () => {
      try {
        const docRef = doc(db, 'config', 'settings');
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await setDoc(docRef, INITIAL_SETTINGS);
        }
      } catch (err) {
        console.debug("Settings initialization skipped (likely offline):", err);
      }
    };
    initSettings();

    const unsubSettings = onSnapshot(doc(db, 'config', 'settings'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as AppSettings;
        setSettings(prev => {
          const updated = { ...prev, ...data };
          localStorage.setItem('az_cache_settings', JSON.stringify(updated));
          return updated;
        });
      }
      setIsDataLoaded(true);
    }, (error) => {
      console.warn("Settings snapshot error:", error);
      setIsDataLoaded(true); 
    });

    const unsubLeaders = onSnapshot(query(collection(db, 'leaders'), orderBy('order')), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Leader));
      setLeaders(list.length > 0 ? list : MOCK_LEADERS);
    }, (error) => {
      console.warn("Leaders snapshot error:", error);
      if (leaders.length === 0) setLeaders(MOCK_LEADERS);
    });

    const unsubEvents = onSnapshot(query(collection(db, 'events'), orderBy('date', 'desc')), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AzadiEvent));
      setEvents(list.length > 0 ? list : MOCK_EVENTS);
    }, (error) => {
      console.warn("Events snapshot error:", error);
      if (events.length === 0) setEvents(MOCK_EVENTS);
    });

    const unsubDonations = onSnapshot(query(collection(db, 'donations'), orderBy('createdAt', 'desc')), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Donation));
      setAllDonations(list);
    }, (error) => {
      console.warn("Donations snapshot error:", error);
    });

    return () => { unsubSettings(); unsubLeaders(); unsubEvents(); unsubDonations(); };
  }, []);

  const updateSettings = async (updates: Partial<AppSettings>) => {
    // 1. Optimistic UI update locally
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    localStorage.setItem('az_cache_settings', JSON.stringify(newSettings));

    // 2. Persistent update to Firestore
    if (DB_LIVE && db) {
      try { 
        await setDoc(doc(db, 'config', 'settings'), updates, { merge: true }); 
        notify('success', 'তথ্য স্থায়ীভাবে ডেটাবেসে সংরক্ষিত হয়েছে।'); 
      }
      catch (e) { 
        console.error("Firestore Update Error:", e);
        notify('error', 'সার্ভার ত্রুটি। ডেটাবেসে সেভ করা যায়নি।'); 
      }
    } else {
      notify('success', 'অফলাইন মুডে লোকাল স্টোরেজে সেভ করা হয়েছে।');
    }
  };

  const logout = () => { setCurrentUser(null); localStorage.removeItem('az_user'); window.location.hash = '#/login'; };
  useEffect(() => { localStorage.setItem('az_lang', lang); }, [lang]);
  useEffect(() => { localStorage.setItem('az_theme', theme); document.body.className = theme; }, [theme]);

  const recentDonations = useMemo(() => allDonations.filter(d => d.status === 'approved').slice(0, 5), [allDonations]);

  return (
    <AppContext.Provider value={{
      lang, setLang, theme, toggleTheme: () => setTheme(t => t === 'light' ? 'dark' : 'light'),
      currentUser, setCurrentUser, settings, leaders, events, recentDonations, allDonations,
      logout, updateSettings, isDataLoaded, notify
    }}>
      {children}
      {notification && (
        <div className={`fixed top-24 right-6 z-[2000] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border animate-in slide-in-from-right ${notification.type === 'success' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-rose-600 text-white border-rose-400'}`}>
          {notification.type === 'success' ? <CheckCircle size={18}/> : <XCircle size={18}/>}
          <span className="text-[10px] font-black uppercase tracking-widest leading-none">{notification.msg}</span>
        </div>
      )}
    </AppContext.Provider>
  );
};

// --- Atomic UI Components ---
const MasterLogo = ({ size = 'md', border = true, url, className = '' }: { size?: 'sm' | 'md' | 'lg' | 'xl', border?: boolean, url?: string, className?: string }) => {
  const { settings } = useApp();
  const sizes = { sm: 'w-10 h-10', md: 'w-16 h-16', lg: 'w-24 h-24', xl: 'w-32 h-32' };
  const logoSource = url || settings.logoUrl;
  return (
    <div className={`${sizes[size]} relative shrink-0 transition-all duration-500 ${className}`}>
      <div className={`w-full h-full rounded-full flex items-center justify-center bg-white shadow-xl overflow-hidden ${border ? 'border-[3px] border-amber-500 ring-4 ring-amber-500/10' : ''}`}>
        <img src={logoSource} loading="lazy" className="w-full h-full object-cover block" alt="Logo" onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=Logo'; }} />
      </div>
    </div>
  );
};

const SectionHeader = ({ title, sub }: any) => (
  <div className="mb-16 text-center space-y-4 reveal-element">
     <h2 className="text-3xl md:text-5xl font-black bn-font text-[#064e3b] dark:text-emerald-400 leading-tight">{title}</h2>
     {sub && <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto bn-font text-lg leading-relaxed">{sub}</p>}
     <div className="h-1.5 w-24 bg-amber-500 rounded-full mx-auto shadow-sm"></div>
  </div>
);

const PremiumBtn = ({ children, to, onClick, variant = 'primary', className = '', icon: Icon, disabled = false, type = "button" }: any) => {
  const base = "px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all active:scale-95 flex items-center justify-center gap-3 shadow-xl hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: any = {
    primary: "bg-[#064e3b] text-white hover:bg-emerald-800",
    secondary: "bg-white text-[#064e3b] border-2 border-[#064e3b] hover:bg-emerald-50 dark:bg-slate-900 dark:text-white dark:border-slate-800",
    amber: "bg-amber-500 text-white hover:bg-amber-600",
    danger: "bg-rose-500 text-white hover:bg-rose-600",
    success: "bg-emerald-500 text-white hover:bg-emerald-600",
  };
  const content = <>{Icon && <Icon size={16}/>} {children}</>;
  if (to) return <Link to={to} className={`${base} ${variants[variant]} ${className}`}>{content}</Link>;
  return <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>{content}</button>;
};

const ImageUploaderWidget = ({ label, current, onUpload, className = "" }: any) => {
  const ref = useRef<HTMLInputElement>(null);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => onUpload(reader.result as string);
      reader.readAsDataURL(file);
    }
  };
  return (
    <div className={`space-y-3 ${className}`}>
      <label className="text-[10px] font-black uppercase opacity-40 ml-2">{label}</label>
      <div onClick={() => ref.current?.click()} className="relative aspect-video rounded-3xl overflow-hidden border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 group cursor-pointer hover:border-amber-500 transition-all">
         {current ? <img src={current} className="w-full h-full object-cover" alt="Preview" /> : <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-2"><Upload size={24}/><span className="text-[10px] font-black uppercase">Choose Image</span></div>}
         <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
            <div className="px-5 py-2.5 bg-amber-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"><Upload size={14}/> Change Image</div>
         </div>
      </div>
      <input type="file" ref={ref} hidden onChange={handleFile} accept="image/*" />
    </div>
  );
};

// --- Layout ---
const Navbar = () => {
  const { settings, lang, setLang, theme, toggleTheme } = useApp();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handle);
    return () => window.removeEventListener('scroll', handle);
  }, []);
  return (
    <nav className={`fixed top-0 left-0 right-0 z-[1000] transition-all duration-500 ${scrolled ? 'h-20 glass-header shadow-2xl' : 'h-28 bg-[#064e3b]'} no-print`}>
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        <Link to="/" className="flex items-center gap-4 group">
          <MasterLogo size="md" />
          <div className="flex flex-col">
             <h1 className={`text-lg md:text-xl font-black bn-font leading-tight ${scrolled ? 'text-[#064e3b] dark:text-emerald-400' : 'text-white'}`}>{lang === 'bn' ? settings.nameBn : settings.nameEn}</h1>
             <p className={`text-[9px] font-bold uppercase tracking-widest opacity-80 ${scrolled ? 'text-slate-500 dark:text-slate-400' : 'text-white'}`}>{lang === 'bn' ? settings.sloganBn : settings.sloganEn}</p>
          </div>
        </Link>
        <div className="hidden lg:flex items-center gap-8 text-[11px] font-black uppercase tracking-widest">
           <NavLink to="/" className={({isActive}) => isActive ? 'text-amber-500' : scrolled ? 'text-slate-600 dark:text-slate-300' : 'text-white'}>Home</NavLink>
           <NavLink to="/leaders" className={({isActive}) => isActive ? 'text-amber-500' : scrolled ? 'text-slate-600 dark:text-slate-300' : 'text-white'}>Leaders</NavLink>
           <NavLink to="/events" className={({isActive}) => isActive ? 'text-amber-500' : scrolled ? 'text-slate-600 dark:text-slate-300' : 'text-white'}>Events</NavLink>
           <NavLink to="/donate" className="px-5 py-2.5 bg-amber-500 text-white rounded-xl shadow-lg hover:bg-amber-600 transition-all">Donate</NavLink>
        </div>
        <div className="flex items-center gap-3">
           <button onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} className={`w-10 h-10 rounded-xl text-[10px] font-black border transition-all ${scrolled ? 'bg-slate-100 dark:bg-slate-800 border-slate-200' : 'bg-white/10 text-white border-white/20'}`}>{lang === 'bn' ? 'EN' : 'বাং'}</button>
           <button onClick={toggleTheme} className={`w-10 h-10 rounded-xl border transition-all ${scrolled ? 'bg-slate-100 dark:bg-slate-800 border-slate-200' : 'bg-white/10 text-white border-white/20'}`}>{theme === 'light' ? <Moon size={18}/> : <Sun size={18}/>}</button>
           <Link to="/login" className={`w-10 h-10 rounded-xl flex items-center justify-center ${scrolled ? 'bg-[#064e3b] text-white shadow-lg' : 'bg-white text-[#064e3b]'}`}><LogIn size={18}/></Link>
        </div>
      </div>
    </nav>
  );
};

const MobileNav = () => {
  const { lang } = useApp();
  const items = [
    { to: "/", icon: Home, label: lang === 'bn' ? 'হোম' : 'Home' },
    { to: "/leaders", icon: Users, label: lang === 'bn' ? 'নেতৃত্ব' : 'Leaders' },
    { to: "/donate", icon: Heart, label: lang === 'bn' ? 'দান' : 'Donate', main: true },
    { to: "/events", icon: Calendar, label: lang === 'bn' ? 'ইভেন্ট' : 'Events' },
    { to: "/impact", icon: BarChart3, label: lang === 'bn' ? 'প্রভাব' : 'Impact' },
  ];
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[1000] mobile-nav-container h-24 px-6 flex items-center justify-around no-print">
      {items.map(i => (
        <NavLink key={i.to} to={i.to} className={({ isActive }) => `flex flex-col items-center gap-1.5 transition-all ${i.main ? 'relative -top-8' : ''} ${isActive ? 'text-[#064e3b] dark:text-emerald-400 scale-110' : 'text-slate-400'}`}>
          {i.main ? <MasterLogo size="lg" /> : <i.icon size={22}/>}
          <span className="text-[9px] font-black uppercase tracking-widest bn-font">{i.label}</span>
        </NavLink>
      ))}
    </div>
  );
};

// --- Pages ---
const HomePage = () => {
  const { lang, settings } = useApp();
  return (
    <div className="space-y-0">
      <section className="relative min-h-[90vh] flex items-center justify-center pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src={settings.homeHeaderUrl} loading="eager" className="w-full h-full object-cover" alt="Hero" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#064e3b] via-[#064e3b]/80 to-transparent"></div>
        </div>
        <div className="max-w-7xl mx-auto px-6 relative z-10 w-full">
          <div className="max-w-3xl space-y-8 reveal-element">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 border border-white/20"><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-[0_0_10px_#f59e0b]"></span><span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90">{lang === 'bn' ? settings.estBn : settings.estEn}</span></div>
            <h2 className="text-4xl md:text-7xl font-black bn-font text-white leading-[1.15] drop-shadow-2xl">{lang === 'bn' ? settings.homeHeroTitleBn : settings.homeHeroTitleEn}</h2>
            <p className="text-lg md:text-xl text-white/90 bn-font leading-relaxed max-w-2xl">{lang === 'bn' ? settings.homeHeroSubBn : settings.homeHeroSubEn}</p>
            <div className="flex flex-wrap gap-4 pt-4">
               <PremiumBtn to="/donate" variant="amber" icon={Heart}>দান করুন / Donate Now</PremiumBtn>
               <PremiumBtn to="/leaders" variant="secondary" className="!text-white border-white/40 hover:!bg-white/10">নেতৃত্ব / Leadership</PremiumBtn>
            </div>
          </div>
        </div>
      </section>
      <section className="py-24 px-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto">
           <SectionHeader title={lang === 'bn' ? settings.aboutPillarsTitleBn : settings.aboutPillarsTitleEn} />
           <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8">
              {settings.aboutPillars.map(p => (
                <div key={p.id} className="premium-card p-10 text-center space-y-6 group">
                   <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto text-[#064e3b] dark:text-emerald-400 group-hover:bg-[#064e3b] group-hover:text-white transition-all duration-500"><Globe size={32} /></div>
                   <h3 className="text-xl font-black bn-font">{lang === 'bn' ? p.titleBn : p.titleEn}</h3>
                   <p className="text-sm opacity-60 bn-font leading-relaxed">{lang === 'bn' ? p.descBn : p.descEn}</p>
                </div>
              ))}
           </div>
        </div>
      </section>
    </div>
  );
};

const LeadersPage = () => {
  const { leaders, lang } = useApp();
  return (
    <div className="pt-40 pb-32 px-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <SectionHeader title={lang === 'bn' ? 'আমাদের নেতৃত্ব' : 'Our Leadership'} sub={lang === 'bn' ? 'সংগঠনের মূল চালিকাশক্তি যারা নিঃস্বার্থভাবে কাজ করে চলেছেন।' : 'The driving forces of our organization working selflessly.'} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
           {leaders.map(l => (
             <div key={l.id} className="premium-card p-10 flex flex-col items-center text-center space-y-6 group">
                <MasterLogo size="xl" url={l.photoUrl} />
                <div>
                   <h3 className="text-2xl font-black bn-font">{lang === 'bn' ? l.nameBn : l.nameEn}</h3>
                   <p className="text-amber-600 font-bold uppercase tracking-widest text-[10px] mt-1">{lang === 'bn' ? l.designationBn : l.designationEn}</p>
                </div>
                <p className="text-sm italic opacity-60 bn-font leading-relaxed">"{lang === 'bn' ? l.messageBn : l.messageEn}"</p>
                <div className="pt-6 border-t w-full flex justify-center gap-4">
                   <a href={`tel:${l.phone}`} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-emerald-500 hover:text-white transition-all"><Phone size={18}/></a>
                   <button className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-amber-500 hover:text-white transition-all"><Mail size={18}/></button>
                </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

const EventsPage = () => {
  const { events, lang } = useApp();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const filtered = useMemo(() => filter === 'all' ? events : events.filter(e => e.status === filter), [events, filter]);

  return (
    <div className="pt-40 pb-32 px-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <SectionHeader title={lang === 'bn' ? 'কার্যক্রম ও ইভেন্ট' : 'Activities & Events'} />
        <div className="flex justify-center gap-4 mb-12">
           {['all', 'upcoming', 'completed'].map(f => (
             <button key={f} onClick={() => setFilter(f as any)} className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-[#064e3b] text-white shadow-lg' : 'bg-white dark:bg-slate-900 text-slate-400'}`}>{f}</button>
           ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
           {filtered.map(e => (
             <div key={e.id} className="premium-card overflow-hidden group flex flex-col">
                <div className="h-72 overflow-hidden relative">
                   <img src={e.imageUrl} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt={e.titleEn} />
                   <div className={`absolute top-6 left-6 px-4 py-2 text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg ${e.status === 'upcoming' ? 'bg-amber-500' : 'bg-[#064e3b]'}`}>{e.status}</div>
                </div>
                <div className="p-10 space-y-6 flex-grow flex flex-col justify-between">
                   <div className="space-y-4">
                      <div className="flex items-center gap-4 text-amber-600">
                         <Calendar size={18}/> <span className="text-[11px] font-black tracking-widest uppercase">{e.date}</span>
                         <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                         <MapPin size={18}/> <span className="text-[11px] font-black tracking-widest uppercase">{lang === 'bn' ? e.locationBn : e.locationEn}</span>
                      </div>
                      <h3 className="text-2xl font-black bn-font">{lang === 'bn' ? e.titleBn : e.titleEn}</h3>
                      <p className="opacity-60 bn-font leading-relaxed text-sm">{lang === 'bn' ? e.descriptionBn : e.descriptionEn}</p>
                   </div>
                   <button className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-[#064e3b] dark:text-emerald-400 group-hover:gap-5 transition-all mt-6 pt-6 border-t">See Gallery <ArrowRight size={16}/></button>
                </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

const DonationPage = () => {
  const { settings, lang, notify } = useApp();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ donorName: '', phone: '', amount: '', transactionId: '', purpose: 'General Fund' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.donorName || !form.amount || !form.transactionId) return notify('error', 'সব তথ্য প্রদান করুন।');
    setLoading(true);
    try {
      if (DB_LIVE && db) await addDoc(collection(db, 'donations'), { ...form, paymentMethod: 'Online', amount: Number(form.amount), status: 'pending', createdAt: serverTimestamp() });
      notify('success', 'তথ্য সফলভাবে পাঠানো হয়েছে।');
      setForm({ donorName: '', phone: '', amount: '', transactionId: '', purpose: 'General Fund' });
    } catch (err) { notify('error', 'সার্ভার সমস্যা।'); }
    finally { setLoading(false); }
  };

  return (
    <div className="pt-40 pb-32 px-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-20">
        <header className="relative h-72 md:h-96 rounded-[3rem] overflow-hidden shadow-2xl reveal-element">
           <img src={settings.donationCalligraphyUrl} className="w-full h-full object-cover" alt="Donate" />
           <div className="absolute inset-0 bg-[#064e3b]/80 flex flex-col items-center justify-center text-center p-6 space-y-4">
              <h2 className="text-3xl md:text-5xl font-black bn-font text-white">{lang === 'bn' ? settings.donationHeroTitleBn : settings.donationHeroTitleEn}</h2>
              <p className="text-white/80 bn-font max-w-xl text-lg">{lang === 'bn' ? settings.donationHeroSubBn : settings.donationHeroSubEn}</p>
           </div>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
           <div className="space-y-10">
              <div className="premium-card p-10 space-y-8 border-l-[10px] border-amber-500 shadow-xl">
                 <div className="flex items-center gap-6"><div className="w-16 h-16 bg-emerald-500 rounded-3xl flex items-center justify-center text-white shadow-lg"><Phone size={32}/></div><h3 className="text-2xl font-black bn-font text-[#064e3b] dark:text-emerald-400">Payment Number</h3></div>
                 <div className="p-8 bg-[#064e3b] rounded-[2rem] text-white space-y-6 relative overflow-hidden group">
                    <div className="flex justify-between items-center opacity-60 text-[10px] font-black uppercase tracking-widest"><span>Bkash / Nagad Personal</span><Share2 size={16}/></div>
                    <p className="text-5xl font-black tracking-tighter group-hover:scale-110 transition-transform origin-left">{settings.phone}</p>
                    <div className="pt-6 border-t border-white/10 flex items-center gap-3 text-xs opacity-80"><ShieldCheck size={18} className="text-emerald-400"/><span>১০০% নিরাপদ ও স্বচ্ছ লেনদেন</span></div>
                 </div>
              </div>
           </div>
           <form onSubmit={submit} className="premium-card p-12 space-y-8 shadow-2xl">
              <h3 className="text-2xl font-black bn-font flex items-center gap-3"><Send className="text-amber-500" size={24}/> অনুদানের তথ্য পাঠান</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">পূর্ণ নাম</label><input required className="w-full p-4 rounded-2xl border-2 font-bold focus:border-[#064e3b] outline-none" placeholder="Name" value={form.donorName} onChange={e => setForm({...form, donorName: e.target.value})}/></div>
                 <div className="space-y-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">মোবাইল</label><input required type="tel" className="w-full p-4 rounded-2xl border-2 font-bold focus:border-[#064e3b] outline-none" placeholder="Mobile" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}/></div>
                 <div className="space-y-2 md:col-span-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">টাকার পরিমাণ (৳)</label><input required type="number" className="w-full p-5 rounded-2xl border-2 font-black text-3xl text-emerald-600 focus:border-[#064e3b] outline-none" placeholder="৳ 0.00" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}/></div>
                 <div className="space-y-2 md:col-span-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">Transaction ID</label><input required className="w-full p-4 rounded-2xl border-2 font-black uppercase tracking-widest focus:border-[#064e3b] outline-none" placeholder="TXN-ID" value={form.transactionId} onChange={e => setForm({...form, transactionId: e.target.value})}/></div>
              </div>
              <PremiumBtn type="submit" variant="amber" className="w-full h-16" disabled={loading} icon={loading ? Loader2 : CreditCard}>
                 {loading ? 'প্রক্রিয়াধীন...' : 'অনদান সম্পন্ন করুন'}
              </PremiumBtn>
           </form>
        </div>
      </div>
    </div>
  );
};

const ImpactPage = () => {
  const { lang } = useApp();
  return (
    <div className="pt-40 pb-32 px-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <SectionHeader 
          title={lang === 'bn' ? 'আমাদের প্রভাব' : 'Our Impact'} 
          sub={lang === 'bn' ? 'পরিসংখ্যানের মাধ্যমে আমাদের সাফল্যের চিত্র।' : 'A visualization of our success through statistics.'} 
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           {[
             { label: lang === 'bn' ? 'মোট ইভেন্ট' : 'Total Events', val: '৫০+', icon: Calendar },
             { label: lang === 'bn' ? 'উপকারভোগী' : 'Beneficiaries', val: '৫০০০+', icon: Heart },
             { label: lang === 'bn' ? 'সদস্য' : 'Members', val: '২০০+', icon: Users },
           ].map((stat, i) => (
             <div key={i} className="premium-card p-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto text-[#064e3b] dark:text-emerald-400">
                  <stat.icon size={32} />
                </div>
                <h3 className="text-4xl font-black text-[#064e3b] dark:text-emerald-400">{stat.val}</h3>
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40">{stat.label}</p>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

// --- ADMIN SUB-MODULES ---

const LeaderManagement = () => {
  const { leaders, notify } = useApp();
  const [editing, setEditing] = useState<Partial<Leader> | null>(null);
  const [loading, setLoading] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing?.id) {
        await updateDoc(doc(db, 'leaders', editing.id), editing);
        notify('success', 'নেতৃত্ব তথ্য আপডেট হয়েছে।');
      } else {
        await addDoc(collection(db, 'leaders'), { ...editing, order: leaders.length + 1 });
        notify('success', 'নতুন নেতৃত্ব যোগ করা হয়েছে।');
      }
      setEditing(null);
    } catch (err) { notify('error', 'সার্ভার সমস্যা।'); }
    finally { setLoading(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('আপনি কি নিশ্চিত?')) return;
    try {
      await deleteDoc(doc(db, 'leaders', id));
      notify('success', 'ডিলিট সফল হয়েছে।');
    } catch (err) { notify('error', 'ডিলিট ব্যর্থ হয়েছে।'); }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
       <div className="flex justify-between items-center">
          <h3 className="text-2xl font-black bn-font">নেতৃত্ব ম্যানেজমেন্ট</h3>
          <PremiumBtn onClick={() => setEditing({})} variant="amber" icon={Plus}>নতুন যোগ করুন</PremiumBtn>
       </div>

       {editing && (
         <form onSubmit={save} className="premium-card p-8 space-y-6 border-2 border-amber-500 bg-amber-50/10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <input required placeholder="নাম (বাংলা)" className="p-4 rounded-xl border" value={editing.nameBn || ''} onChange={e => setEditing({...editing, nameBn: e.target.value})}/>
               <input required placeholder="নাম (English)" className="p-4 rounded-xl border" value={editing.nameEn || ''} onChange={e => setEditing({...editing, nameEn: e.target.value})}/>
               <input required placeholder="পদবী (বাংলা)" className="p-4 rounded-xl border" value={editing.designationBn || ''} onChange={e => setEditing({...editing, designationBn: e.target.value})}/>
               <input required placeholder="পদবী (English)" className="p-4 rounded-xl border" value={editing.designationEn || ''} onChange={e => setEditing({...editing, designationEn: e.target.value})}/>
               <input placeholder="ফোন" className="p-4 rounded-xl border" value={editing.phone || ''} onChange={e => setEditing({...editing, phone: e.target.value})}/>
               <ImageUploaderWidget label="নেতার ছবি আপলোড" current={editing.photoUrl} onUpload={(b: string) => setEditing({...editing, photoUrl: b})} className="md:col-span-2" />
            </div>
            <textarea placeholder="বাণী / মেসেজ" className="w-full p-4 rounded-xl border" rows={3} value={editing.messageBn || ''} onChange={e => setEditing({...editing, messageBn: e.target.value})}/>
            <div className="flex gap-4">
               <PremiumBtn type="submit" variant="success" disabled={loading} icon={Save}>{loading ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</PremiumBtn>
               <PremiumBtn onClick={() => setEditing(null)} variant="secondary">বাতিল</PremiumBtn>
            </div>
         </form>
       )}

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {leaders.map(l => (
            <div key={l.id} className="premium-card p-6 flex items-center gap-4">
               <MasterLogo size="sm" url={l.photoUrl} />
               <div className="flex-grow">
                  <h4 className="font-black bn-font leading-none">{l.nameBn}</h4>
                  <p className="text-[9px] uppercase font-bold opacity-40 mt-1">{l.designationEn}</p>
               </div>
               <div className="flex gap-2">
                  <button onClick={() => setEditing(l)} className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg"><Edit size={16}/></button>
                  <button onClick={() => remove(l.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={16}/></button>
               </div>
            </div>
          ))}
       </div>
    </div>
  );
};

const EventManagement = () => {
  const { events, notify } = useApp();
  const [editing, setEditing] = useState<Partial<AzadiEvent> | null>(null);
  const [loading, setLoading] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing?.id) {
        await updateDoc(doc(db, 'events', editing.id), editing);
        notify('success', 'ইভেন্ট আপডেট হয়েছে।');
      } else {
        await addDoc(collection(db, 'events'), { ...editing, createdAt: serverTimestamp() });
        notify('success', 'নতুন ইভেন্ট যোগ করা হয়েছে।');
      }
      setEditing(null);
    } catch (err) { notify('error', 'ত্রুটি ঘটেছে।'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
       <div className="flex justify-between items-center">
          <h3 className="text-2xl font-black bn-font">ইভেন্ট ম্যানেজমেন্ট</h3>
          <PremiumBtn onClick={() => setEditing({ status: 'upcoming' })} variant="amber" icon={Plus}>নতুন ইভেন্ট</PremiumBtn>
       </div>

       {editing && (
         <form onSubmit={save} className="premium-card p-8 space-y-6 border-2 border-emerald-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <input required placeholder="টাইটেল (বাংলা)" className="p-4 rounded-xl border" value={editing.titleBn || ''} onChange={e => setEditing({...editing, titleBn: e.target.value})}/>
               <input required placeholder="টাইটেল (English)" className="p-4 rounded-xl border" value={editing.titleEn || ''} onChange={e => setEditing({...editing, titleEn: e.target.value})}/>
               <input required placeholder="তারিখ" className="p-4 rounded-xl border" value={editing.date || ''} onChange={e => setEditing({...editing, date: e.target.value})}/>
               <input required placeholder="লোকেশন" className="p-4 rounded-xl border" value={editing.locationBn || ''} onChange={e => setEditing({...editing, locationBn: e.target.value})}/>
               <select className="p-4 rounded-xl border" value={editing.status} onChange={e => setEditing({...editing, status: e.target.value as any})}>
                  <option value="upcoming">আসন্ন (Upcoming)</option>
                  <option value="completed">সম্পন্ন (Completed)</option>
               </select>
               <ImageUploaderWidget label="ইভেন্ট ফটো আপলোড" current={editing.imageUrl} onUpload={(b: string) => setEditing({...editing, imageUrl: b})} className="md:col-span-2" />
            </div>
            <textarea placeholder="বিস্তারিত বর্ণনা" className="w-full p-4 rounded-xl border" rows={4} value={editing.descriptionBn || ''} onChange={e => setEditing({...editing, descriptionBn: e.target.value})}/>
            <div className="flex gap-4">
               <PremiumBtn type="submit" variant="success" disabled={loading} icon={Save}>{loading ? 'প্রক্রিয়াধীন...' : 'ইভেন্ট সেভ করুন'}</PremiumBtn>
               <PremiumBtn onClick={() => setEditing(null)} variant="secondary">বাতিল</PremiumBtn>
            </div>
         </form>
       )}

       <div className="space-y-4">
          {events.map(ev => (
            <div key={ev.id} className="premium-card p-6 flex items-center justify-between group">
               <div className="flex items-center gap-6">
                  <img src={ev.imageUrl} className="w-20 h-20 rounded-xl object-cover shadow-lg" alt="Event" />
                  <div>
                     <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${ev.status === 'upcoming' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{ev.status}</span>
                     <h4 className="text-lg font-black bn-font mt-2">{ev.titleBn}</h4>
                     <p className="text-xs opacity-40">{ev.date} | {ev.locationBn}</p>
                  </div>
               </div>
               <div className="flex gap-3">
                  <button onClick={() => setEditing(ev)} className="p-3 bg-slate-100 hover:bg-amber-500 hover:text-white rounded-xl transition-all"><Edit size={18}/></button>
                  <button onClick={async () => { if(confirm('Delete?')) await deleteDoc(doc(db, 'events', ev.id)) }} className="p-3 bg-slate-100 hover:bg-rose-500 hover:text-white rounded-xl transition-all"><Trash2 size={18}/></button>
               </div>
            </div>
          ))}
       </div>
    </div>
  );
};

const DonationManagement = () => {
  const { allDonations, notify } = useApp();
  const [showCashForm, setShowCashForm] = useState(false);
  const [cashForm, setCashForm] = useState({ donorName: '', amount: '', phone: '', purpose: 'General' });

  const addCashDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'donations'), { ...cashForm, amount: Number(cashForm.amount), paymentMethod: 'Cash', status: 'approved', transactionId: 'CASH-' + Date.now(), createdAt: serverTimestamp() });
      notify('success', 'ক্যাশ ডোনেশন রেকর্ড করা হয়েছে।');
      setShowCashForm(false);
      setCashForm({ donorName: '', amount: '', phone: '', purpose: 'General' });
    } catch (e) { notify('error', 'সার্ভার সমস্যা।'); }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
       <div className="flex justify-between items-center">
          <h3 className="text-2xl font-black bn-font">ডোনেশন ম্যানেজমেন্ট</h3>
          <PremiumBtn onClick={() => setShowCashForm(true)} variant="success" icon={CreditCard}>ক্যাশ সংগ্রহ করুন</PremiumBtn>
       </div>

       {showCashForm && (
         <form onSubmit={addCashDonation} className="premium-card p-8 border-2 border-emerald-500 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">দাতার নাম</label><input required className="w-full p-4 rounded-xl border" value={cashForm.donorName} onChange={e => setCashForm({...cashForm, donorName: e.target.value})}/></div>
            <div className="space-y-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">টাকা</label><input type="number" required className="w-full p-4 rounded-xl border" value={cashForm.amount} onChange={e => setCashForm({...cashForm, amount: e.target.value})}/></div>
            <div className="space-y-2"><label className="text-[10px] font-black uppercase opacity-40 ml-2">ফোন</label><input className="w-full p-4 rounded-xl border" value={cashForm.phone} onChange={e => setCashForm({...cashForm, phone: e.target.value})}/></div>
            <div className="flex gap-2">
               <PremiumBtn type="submit" variant="success" className="w-full">রেকর্ড</PremiumBtn>
               <button type="button" onClick={() => setShowCashForm(false)} className="p-4 bg-slate-100 rounded-xl"><X/></button>
            </div>
         </form>
       )}

       <div className="overflow-x-auto rounded-[2rem] border dark:border-slate-800 shadow-xl bg-white dark:bg-slate-900">
          <table className="w-full text-left">
             <thead className="bg-[#064e3b] text-white text-[10px] font-black uppercase tracking-widest">
                <tr>
                   <th className="p-6">দাতা</th>
                   <th className="p-6">পদ্ধতি</th>
                   <th className="p-6">পরিমাণ</th>
                   <th className="p-6">স্ট্যাটাস</th>
                   <th className="p-6 text-right">অ্যাকশন</th>
                </tr>
             </thead>
             <tbody className="divide-y dark:divide-slate-800">
                {allDonations.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-all">
                     <td className="p-6">
                        <p className="font-black bn-font">{d.donorName}</p>
                        <p className="text-[9px] opacity-40">{d.phone} • {d.transactionId}</p>
                     </td>
                     <td className="p-6 font-bold uppercase text-[10px]">{d.paymentMethod}</td>
                     <td className="p-6 font-black text-emerald-600">৳{d.amount}</td>
                     <td className="p-6">
                        <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-full ${d.status === 'pending' ? 'bg-amber-100 text-amber-700' : d.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{d.status}</span>
                     </td>
                     <td className="p-6 text-right">
                        <div className="flex justify-end gap-2">
                           {d.status === 'pending' && (
                             <>
                               <button onClick={async () => await updateDoc(doc(db, 'donations', d.id), {status: 'approved'})} className="p-2.5 bg-emerald-500 text-white rounded-xl"><Check size={16}/></button>
                               <button onClick={async () => await updateDoc(doc(db, 'donations', d.id), {status: 'rejected'})} className="p-2.5 bg-rose-500 text-white rounded-xl"><X size={16}/></button>
                             </>
                           )}
                           <button onClick={async () => { if(confirm('Delete?')) await deleteDoc(doc(db, 'donations', d.id)) }} className="p-2.5 bg-slate-100 rounded-xl text-rose-500"><Trash2 size={16}/></button>
                        </div>
                     </td>
                  </tr>
                ))}
             </tbody>
          </table>
       </div>
    </div>
  );
};

const LetterheadManager = () => {
  const { settings, leaders, updateSettings } = useApp();
  const [content, setContent] = useState(settings.lhContentBn || '');
  const [selectedLeader, setSelectedLeader] = useState<Leader | null>(leaders[0] || null);
  const [letterLang, setLetterLang] = useState<'bn' | 'en'>('bn');

  // Language based dynamic assets
  const currentStamp = letterLang === 'bn' ? settings.lhStampBn : settings.lhStampEn;
  const currentSign = letterLang === 'bn' ? settings.lhSignatureBn : settings.lhSignatureEn;

  return (
    <div className="space-y-10 animate-in fade-in">
       <div className="flex flex-wrap justify-between items-center no-print gap-4">
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-sm border dark:border-slate-800">
             <button onClick={() => setLetterLang('bn')} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${letterLang === 'bn' ? 'bg-[#064e3b] text-white' : 'text-slate-400'}`}>বাংলা</button>
             <button onClick={() => setLetterLang('en')} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${letterLang === 'en' ? 'bg-[#064e3b] text-white' : 'text-slate-400'}`}>English</button>
          </div>
          <PremiumBtn onClick={() => window.print()} variant="primary" icon={Printer}>প্রিন্ট / PDF করুন</PremiumBtn>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-8 no-print">
             <div className="premium-card p-8 space-y-6">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase opacity-40 ml-2">স্বাক্ষরকারী নির্বাচন</label>
                   <select className="w-full p-4 rounded-xl border font-bold" value={selectedLeader?.id} onChange={e => setSelectedLeader(leaders.find(l => l.id === e.target.value) || null)}>
                      {leaders.map(l => <option key={l.id} value={l.id}>{letterLang === 'bn' ? l.nameBn : l.nameEn}</option>)}
                   </select>
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase opacity-40 ml-2">পত্রের মূল কথা</label>
                   <textarea className="w-full p-4 rounded-xl border bn-font" rows={12} value={content} onChange={e => setContent(e.target.value)}/>
                </div>
                <PremiumBtn onClick={() => updateSettings({ lhContentBn: content })} className="w-full" variant="amber" icon={Save}>সেভ ডিফল্ট</PremiumBtn>
             </div>
          </div>

          <div className="lg:col-span-8 flex justify-center">
             <div className="w-[210mm] min-h-[297mm] bg-white text-black p-[20mm] shadow-2xl relative flex flex-col letterhead-print-area">
                <header className="flex items-center gap-8 border-b-4 border-[#064e3b] pb-8 mb-10">
                   <MasterLogo size="lg" border={false} />
                   <div className="flex-grow">
                      <h1 className="text-4xl font-black bn-font text-[#064e3b] leading-tight">{letterLang === 'bn' ? settings.nameBn : settings.nameEn}</h1>
                      <p className="text-sm font-black uppercase tracking-[0.2em] opacity-80">{letterLang === 'bn' ? settings.sloganBn : settings.sloganEn}</p>
                      <p className="text-xs font-bold mt-1 bn-font opacity-60">{letterLang === 'bn' ? settings.addressBn : settings.addressEn}</p>
                   </div>
                </header>

                <div className="absolute inset-0 flex items-center justify-center opacity-[0.05] pointer-events-none select-none">
                   <img src={settings.logoUrl} className="w-[120mm] h-[120mm] object-contain grayscale" alt="Watermark" />
                </div>

                <div className="flex-grow z-10 space-y-6">
                   <div className="flex justify-between items-center mb-12">
                      <span className="text-sm font-bold opacity-60">স্মারক নং: ........................</span>
                      <span className="text-sm font-bold opacity-60">তারিখ: {new Date().toLocaleDateString(letterLang === 'bn' ? 'bn-BD' : 'en-US')}</span>
                   </div>
                   <div className={`text-lg leading-[2] whitespace-pre-wrap ${letterLang === 'bn' ? 'bn-font' : ''}`}>{content}</div>
                </div>

                <footer className="mt-20 flex justify-end z-10">
                   <div className="text-center space-y-2 flex flex-col items-center">
                      <div className="relative">
                         {currentSign && <img src={currentSign} className="absolute -top-16 left-1/2 -translate-x-1/2 h-20 object-contain" alt="Signature" />}
                         {currentStamp && <img src={currentStamp} className="absolute -top-12 -left-16 w-32 h-32 object-contain opacity-70" alt="Stamp" />}
                         <div className="w-56 border-t-2 border-slate-900 pt-3">
                            <p className="font-black text-lg">{letterLang === 'bn' ? selectedLeader?.nameBn : selectedLeader?.nameEn}</p>
                            <p className="text-xs font-bold uppercase opacity-60">{letterLang === 'bn' ? selectedLeader?.designationBn : selectedLeader?.designationEn}</p>
                         </div>
                      </div>
                   </div>
                </footer>
             </div>
          </div>
       </div>
    </div>
  );
};

// --- Main Admin Dashboard ---
const AdminDashboard = () => {
  const { settings, updateSettings, isDataLoaded, currentUser, logout } = useApp();
  const [activeTab, setActiveTab] = useState('branding');
  const [savingText, setSavingText] = useState(false);
  
  // Local form state for textual branding to avoid excessive firestore writes
  const [brandingForm, setBrandingForm] = useState({
    nameBn: settings.nameBn,
    nameEn: settings.nameEn,
    sloganBn: settings.sloganBn,
    sloganEn: settings.sloganEn,
    phone: settings.phone,
    email: settings.email,
    addressBn: settings.addressBn,
    addressEn: settings.addressEn,
    estBn: settings.estBn,
    estEn: settings.estEn,
  });

  // Sync local form if settings change from another source
  useEffect(() => {
    setBrandingForm({
      nameBn: settings.nameBn,
      nameEn: settings.nameEn,
      sloganBn: settings.sloganBn,
      sloganEn: settings.sloganEn,
      phone: settings.phone,
      email: settings.email,
      addressBn: settings.addressBn,
      addressEn: settings.addressEn,
      estBn: settings.estBn,
      estEn: settings.estEn,
    });
  }, [settings]);

  if (!isDataLoaded) return <div className="min-h-screen flex flex-col items-center justify-center bg-[#064e3b] text-white font-black"><Loader2 className="animate-spin mb-4" /> AUTHORIZING...</div>;
  if (!currentUser) return <Navigate to="/login" replace />;

  const handleSaveTextBranding = async () => {
    setSavingText(true);
    await updateSettings(brandingForm);
    setSavingText(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col pb-32">
       <header className="h-20 bg-[#064e3b] text-white flex items-center justify-between px-10 sticky top-0 z-[1100] shadow-2xl no-print">
          <Link to="/" className="text-lg font-black bn-font flex items-center gap-3"><ShieldCheck className="text-emerald-400"/> Admin Center</Link>
          <div className="flex items-center gap-4">
             <span className="text-[10px] font-black uppercase tracking-widest opacity-60 hidden md:block">{currentUser.name}</span>
             <button onClick={logout} className="p-2.5 bg-rose-500 rounded-xl shadow-lg hover:bg-rose-600 active:scale-95 transition-all"><LogOut size={20}/></button>
          </div>
       </header>
       <main className="max-w-7xl mx-auto w-full p-6 md:p-10 space-y-10">
          <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide no-print">
             {[
               {id: 'branding', label: 'ব্র্যান্ডিং', icon: Globe},
               {id: 'leaders', label: 'নেতৃত্ব', icon: Users},
               {id: 'events', label: 'ইভেন্ট', icon: Calendar},
               {id: 'donations', label: 'ডোনেশন', icon: Heart},
               {id: 'letterhead', label: 'লেটারহেড', icon: FileText},
             ].map(tab => (
               <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shrink-0 ${activeTab === tab.id ? 'bg-amber-500 text-white shadow-xl -translate-y-1' : 'bg-white dark:bg-slate-900 text-slate-400 border dark:border-slate-800'}`}><tab.icon size={16}/> {tab.label}</button>
             ))}
          </div>

          <div className="no-print">
             {activeTab === 'branding' && (
               <div className="space-y-12 animate-in slide-in-from-bottom-4 duration-500">
                  {/* Images Section: Saved immediately to Firestore */}
                  <div className="premium-card p-10 space-y-10 shadow-2xl border dark:border-slate-800">
                     <div className="flex justify-between items-center">
                        <h3 className="text-xl font-black bn-font flex items-center gap-3"><ImageIcon className="text-emerald-500" size={20}/> ভিজ্যুয়াল ব্র্যান্ডিং (Identity Assets)</h3>
                        <div className="flex items-center gap-4">
                           {settings.flagUrl && <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-100"><Flag size={14} className="text-emerald-600"/><span className="text-[9px] font-black text-emerald-700 uppercase">Flag Active</span></div>}
                        </div>
                     </div>
                     <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                        <ImageUploaderWidget label="সংগঠনের লোগো (Logo)" current={settings.logoUrl} onUpload={(b: string) => updateSettings({ logoUrl: b })} />
                        <ImageUploaderWidget label="সংগঠনের পতাকা (Flag)" current={settings.flagUrl} onUpload={(b: string) => updateSettings({ flagUrl: b })} />
                        <ImageUploaderWidget label="হোম ব্যানার (Hero Image)" current={settings.homeHeaderUrl} onUpload={(b: string) => updateSettings({ homeHeaderUrl: b })} />
                     </div>
                  </div>

                  {/* Text Section: Saved on button click to optimize DB writes */}
                  <div className="premium-card p-10 space-y-10 shadow-2xl border dark:border-slate-800">
                     <div className="flex justify-between items-center">
                        <h3 className="text-xl font-black bn-font flex items-center gap-3"><FileText className="text-emerald-500" size={20}/> সাধারণ তথ্য (Branding Info)</h3>
                        <PremiumBtn onClick={handleSaveTextBranding} variant="success" icon={savingText ? Loader2 : Save} disabled={savingText}>
                           {savingText ? 'সেভ হচ্ছে...' : 'সব তথ্য সেভ করুন'}
                        </PremiumBtn>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">সংগঠনের নাম (বাংলা)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-black bn-font focus:border-amber-500 outline-none transition-all" value={brandingForm.nameBn} onChange={e => setBrandingForm({...brandingForm, nameBn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">স্লোগান (বাংলা)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-bold bn-font focus:border-amber-500 outline-none transition-all" value={brandingForm.sloganBn} onChange={e => setBrandingForm({...brandingForm, sloganBn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">স্থাপিত (বাংলা)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-bold bn-font focus:border-amber-500 outline-none transition-all" value={brandingForm.estBn} onChange={e => setBrandingForm({...brandingForm, estBn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">ঠিকানা (বাংলা)</label>
                              <textarea className="w-full p-4 rounded-xl border-2 font-bold bn-font focus:border-amber-500 outline-none transition-all" rows={2} value={brandingForm.addressBn} onChange={e => setBrandingForm({...brandingForm, addressBn: e.target.value})}/>
                           </div>
                        </div>
                        <div className="space-y-6">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">সংগঠনের নাম (EN)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-bold focus:border-amber-500 outline-none transition-all" value={brandingForm.nameEn} onChange={e => setBrandingForm({...brandingForm, nameEn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">স্লোগান (EN)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-bold focus:border-amber-500 outline-none transition-all" value={brandingForm.sloganEn} onChange={e => setBrandingForm({...brandingForm, sloganEn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">Established (EN)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-bold focus:border-amber-500 outline-none transition-all" value={brandingForm.estEn} onChange={e => setBrandingForm({...brandingForm, estEn: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">ঠিকানা (EN)</label>
                              <textarea className="w-full p-4 rounded-xl border-2 font-bold focus:border-amber-500 outline-none transition-all" rows={2} value={brandingForm.addressEn} onChange={e => setBrandingForm({...brandingForm, addressEn: e.target.value})}/>
                           </div>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">ফোন নম্বর (Contact Phone)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-black focus:border-amber-500 outline-none transition-all" value={brandingForm.phone} onChange={e => setBrandingForm({...brandingForm, phone: e.target.value})}/>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-40 ml-2">ইমেইল (Contact Email)</label>
                              <input className="w-full p-4 rounded-xl border-2 font-black focus:border-amber-500 outline-none transition-all" value={brandingForm.email} onChange={e => setBrandingForm({...brandingForm, email: e.target.value})}/>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Letterhead Assets: Saved immediately */}
                  <div className="premium-card p-10 space-y-10 shadow-2xl border dark:border-slate-800">
                     <h3 className="text-xl font-black bn-font flex items-center gap-3"><FileText className="text-emerald-500" size={20}/> ডিজিটাল লেটারহেড অ্যাসেটস (Stamps & Sign)</h3>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        <ImageUploaderWidget label="স্ট্যাম্প (বাংলা)" current={settings.lhStampBn} onUpload={(b: string) => updateSettings({ lhStampBn: b })} />
                        <ImageUploaderWidget label="স্ট্যাম্প (EN)" current={settings.lhStampEn} onUpload={(b: string) => updateSettings({ lhStampEn: b })} />
                        <ImageUploaderWidget label="স্বাক্ষর (বাংলা)" current={settings.lhSignatureBn} onUpload={(b: string) => updateSettings({ lhSignatureBn: b })} />
                        <ImageUploaderWidget label="স্বাক্ষর (EN)" current={settings.lhSignatureEn} onUpload={(b: string) => updateSettings({ lhSignatureEn: b })} />
                     </div>
                  </div>
               </div>
             )}
             {activeTab === 'leaders' && <LeaderManagement />}
             {activeTab === 'events' && <EventManagement />}
             {activeTab === 'donations' && <DonationManagement />}
          </div>

          {activeTab === 'letterhead' && <LetterheadManager />}
       </main>
    </div>
  );
};

const AuthPage = () => {
  const { setCurrentUser, notify } = useApp();
  const navigate = useNavigate();
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  
  const handleLogin = (e: any) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      if (pass === 'admin123' || pass === '123456') {
        const user: AuthUser = { id: 'admin-1', email: 'admin@azadi.org', name: 'Authority Manager', role: 'ADMIN', createdAt: new Date().toISOString() };
        setCurrentUser(user);
        localStorage.setItem('az_user', JSON.stringify(user));
        notify('success', 'অ্যাক্সেস অনুমোদিত।');
        navigate('/admin');
      } else { notify('error', 'ভুল পাসওয়ার্ড।'); }
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="pt-40 flex items-center justify-center p-6 bg-slate-100 dark:bg-slate-950 min-h-screen">
      <div className="w-full max-w-md premium-card p-12 space-y-10 shadow-2xl border dark:border-slate-800 text-center">
        <MasterLogo size="lg" className="mx-auto" />
        <div className="space-y-2">
           <h2 className="text-3xl font-black bn-font">অ্যাডমিন লগইন</h2>
           <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Secure Access for Management Only</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <input type="password" required className="w-full p-5 rounded-2xl border-2 font-bold text-center text-3xl outline-none focus:border-[#064e3b] tracking-[0.5em]" placeholder="••••••" value={pass} onChange={e => setPass(e.target.value)} />
          <PremiumBtn type="submit" variant="primary" className="w-full h-16" icon={loading ? Loader2 : ShieldCheck}>
             {loading ? 'প্রমাণীকরণ হচ্ছে...' : 'প্রবেশ করুন'}
          </PremiumBtn>
        </form>
      </div>
    </div>
  );
};

const AppRouter = () => {
  return (
    <Routes>
      <Route element={
        <div className="min-h-screen flex flex-col w-full bg-white dark:bg-slate-950 overflow-x-hidden">
           <Navbar />
           <main className="flex-grow"><Outlet /></main>
           <footer className="bg-[#064e3b] text-white pt-24 pb-12 px-6 border-t border-white/5 no-print">
              <div className="max-w-7xl mx-auto flex flex-col items-center gap-12">
                 <MasterLogo size="lg" />
                 <p className="text-[10px] font-black uppercase tracking-[0.5em] opacity-40 text-center">© {new Date().getFullYear()} AZADI SOCIAL WELFARE ORGANIZATION. SYLHET, BD.</p>
              </div>
           </footer>
           <MobileNav />
        </div>
      }>
        <Route path="/" element={<HomePage />} />
        <Route path="/leaders" element={<LeadersPage />} />
        <Route path="/donate" element={<DonationPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/impact" element={<ImpactPage />} />
        <Route path="/login" element={<AuthPage />} />
      </Route>
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
};

export default function App() {
  return <AppProvider><HashRouter><AppRouter /></HashRouter></AppProvider>;
}
