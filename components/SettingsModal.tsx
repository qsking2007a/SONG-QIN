
import React, { useState, useEffect, useRef } from 'react';
import { X, User, Languages, Volume2, Check, UserCircle2, Plus, Trash2, Sparkles, Loader2, AlertTriangle, Briefcase, Smile, BookOpen, ChevronRight, Fingerprint, Globe, Wand2, PlayCircle, ChevronDown, Power, Lock } from 'lucide-react';
import { UserSettings, Persona, Gender } from '../types';
import { HONEY_PERSONA } from '../constants';
import { NAMES, JOBS, PERSONALITIES } from '../services/localPersonaService';
import { getApiStatus, toggleApiAccess, subscribeToApiStatus } from '../services/geminiService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  savedPersonas: Persona[];
  onDeletePersona: (id: string) => void;
  onCreatePersona: (gender: Gender, scenarioTitle: string, customDetails?: any) => Promise<void>;
  onSelectPersona: (persona: Persona) => void; 
  isCreatingPersona: boolean;
}

// Age range 5-99
const AGE_OPTIONS = Array.from({ length: 95 }, (_, i) => i + 5);

const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  settings, 
  onUpdateSettings,
  savedPersonas,
  onDeletePersona,
  onCreatePersona,
  onSelectPersona,
  isCreatingPersona
}) => {
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'CHARACTERS'>('GENERAL');
  
  // --- FORM STATE ---
  const [customName, setCustomName] = useState("");
  // Age state: string to allow empty/auto
  const [customAge, setCustomAge] = useState<string>(""); 
  // Gender state: includes 'AUTO'
  const [customGender, setCustomGender] = useState<'AUTO' | 'MALE' | 'FEMALE'>('AUTO');
  const [customJob, setCustomJob] = useState("");
  const [customPersonality, setCustomPersonality] = useState("");

  // Popup States
  const [showGenderPopup, setShowGenderPopup] = useState(false);
  const [showAgePopup, setShowAgePopup] = useState(false);
  
  const genderPopupRef = useRef<HTMLDivElement>(null);
  const agePopupRef = useRef<HTMLDivElement>(null);

  // --- TOUCHED STATE (For Locking) ---
  // If a field is in this set, it is "locked" (User edited) and shows in dark color.
  // Otherwise it shows in gray and can be overwritten by Auto.
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  // Track overlay state
  const [deleteOverlayId, setDeleteOverlayId] = useState<string | null>(null);

  // API Control State
  const [apiStatus, setApiStatus] = useState(getApiStatus());
  const [apiPassword, setApiPassword] = useState('');
  
  useEffect(() => {
      if (isOpen) {
          // Reset form on open
          setCustomName("");
          setCustomAge("");
          setCustomGender("AUTO");
          setCustomJob("");
          setCustomPersonality("");
          setTouchedFields(new Set());
          setShowGenderPopup(false);
          setShowAgePopup(false);
          setApiPassword(""); // Reset password field
      }
  }, [isOpen]);

  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (genderPopupRef.current && !genderPopupRef.current.contains(event.target as Node)) {
              setShowGenderPopup(false);
          }
          if (agePopupRef.current && !agePopupRef.current.contains(event.target as Node)) {
              setShowAgePopup(false);
          }
      };
      if (showGenderPopup || showAgePopup) {
          document.addEventListener('mousedown', handleClickOutside);
      }
      return () => {
          document.removeEventListener('mousedown', handleClickOutside);
      };
  }, [showGenderPopup, showAgePopup]);

  useEffect(() => {
    const unsubscribe = subscribeToApiStatus(() => {
        setApiStatus(getApiStatus());
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  const customPersonasCount = savedPersonas.filter(p => p.id !== HONEY_PERSONA.id).length;
  const MAX_CUSTOM_PERSONAS = 10;
  const isApiUnlocked = apiPassword === '9527';

  // --- LOGIC: AUTO FILL ---
  const handleAutoFill = () => {
      // 1. Determine Gender first (if needed)
      let nextGender = customGender;
      if (nextGender === 'AUTO' || !touchedFields.has('gender')) {
          nextGender = Math.random() > 0.5 ? 'MALE' : 'FEMALE';
          setCustomGender(nextGender);
      }

      // 2. Helpers
      const getRandom = <T extends unknown>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

      // 3. Fill fields logic:
      // Fill if: NOT touched (locked) OR Currently Empty (User cleared it)
      
      if (!touchedFields.has('name') || !customName) {
          const nameList = nextGender === 'MALE' ? NAMES.MALE : NAMES.FEMALE;
          setCustomName(getRandom(nameList));
      }

      if (!touchedFields.has('age') || customAge === "") {
          setCustomAge(Math.floor(Math.random() * (35 - 20 + 1) + 20).toString()); // Random 20-35
      }

      if (!touchedFields.has('job') || !customJob) {
          const job = getRandom(JOBS);
          setCustomJob(`${job.cn} (${job.id})`);
      }

      if (!touchedFields.has('personality') || !customPersonality) {
          const pers = getRandom(PERSONALITIES);
          setCustomPersonality(pers.cn);
      }
  };

  // --- LOGIC: MANUAL EDIT (LOCKING) ---
  const handleFieldChange = (field: string, value: string) => {
      setTouchedFields(prev => new Set(prev).add(field));
      
      switch(field) {
          case 'name': setCustomName(value); break;
          case 'age': setCustomAge(value); break;
          case 'gender': setCustomGender(value as any); break;
          case 'job': setCustomJob(value); break;
          case 'personality': setCustomPersonality(value); break;
      }
  };

  // --- LOGIC: GENERATE ---
  const isFormValid = () => {
      // Name, Job, Personality required. 
      // Age can be auto (empty string in state treated as valid if relying on backend, but here we require it filled by auto).
      // Actually, standard logic requires fields to be populated.
      return customName && customAge && customGender !== 'AUTO' && customJob && customPersonality;
  };

  const handleGenerateClick = () => {
      if (!isFormValid()) return;

      const customData = {
          name: customName,
          age: parseInt(customAge),
          gender: customGender as Gender,
          job: customJob,
          personality: customPersonality,
          bio: "" // Auto-generated inside service
      };
      
      onCreatePersona(customGender as Gender, "Custom", customData);
  };

  const renderSpeedSlider = (label: string, value: number, onChange: (val: number) => void) => (
    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-500"><Volume2 size={16} /></div>
            {label}
        </span>
        <span className="text-indigo-600 font-black bg-indigo-50 px-2 py-1 rounded-lg text-xs">{value.toFixed(1)}x</span>
      </div>
      <input
        type="range"
        min="0.5"
        max="1.5"
        step="0.1"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:accent-indigo-500"
      />
      <div className="flex justify-between text-[10px] text-slate-400 font-bold mt-2 uppercase tracking-wide">
        <span>Slow</span>
        <span>Normal</span>
        <span>Fast</span>
      </div>
    </div>
  );

  const renderCharacterList = () => {
    const males = savedPersonas.filter(p => p.gender === 'MALE');
    const females = savedPersonas.filter(p => p.gender === 'FEMALE');

    const renderCard = (p: Persona) => (
        <div 
            key={p.id} 
            className="relative mb-3 group"
        >
            {/* --- DELETE CONFIRMATION OVERLAY --- */}
            {deleteOverlayId === p.id && (
                <div className="absolute inset-0 z-20 bg-red-50 rounded-2xl flex items-center justify-between px-4 animate-in fade-in zoom-in duration-200 border border-red-100">
                    <div className="font-bold flex items-center gap-2 text-sm text-red-600">
                        <AlertTriangle size={16} />
                        <span>删除角色?</span>
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setDeleteOverlayId(null); }}
                            className="text-slate-400 text-xs font-bold px-3 py-1.5 hover:bg-white rounded-lg transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); onDeletePersona(p.id); setDeleteOverlayId(null); }}
                            className="bg-red-500 text-white hover:bg-red-600 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm"
                        >
                            确认
                        </button>
                    </div>
                </div>
            )}

            <div 
                onClick={() => onSelectPersona(p)}
                className="flex items-center gap-4 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm cursor-pointer hover:border-indigo-300 hover:shadow-md transition-all active:scale-[0.98]"
            >
                <div className="w-14 h-14 rounded-full bg-slate-100 overflow-hidden shrink-0 border-2 border-white shadow-sm">
                    {p.avatarUrl ? (
                        <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold text-lg">?</div>
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="font-black text-slate-800 text-base truncate">{p.name}</span>
                        {p.id === HONEY_PERSONA.id && <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold border border-indigo-100">AI TUTOR</span>}
                    </div>
                    <div className="text-xs text-slate-500 truncate flex items-center gap-1 mt-0.5 font-medium">
                        <Briefcase size={10} /> {p.job}
                    </div>
                </div>
                
                {p.id !== HONEY_PERSONA.id ? (
                    <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setDeleteOverlayId(p.id); }}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                        <Trash2 size={16} />
                    </button>
                ) : (
                    <div className="w-8 flex justify-center text-indigo-300">
                        <ChevronRight size={18} />
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-8 pb-4">
             {/* Creation Area */}
             <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[2rem] p-6 text-white shadow-xl shadow-indigo-200 overflow-hidden relative">
                <div className="absolute top-0 right-0 p-10 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                            <Sparkles size={18} className="text-white" />
                        </div>
                        <div>
                            <h3 className="font-black text-base tracking-wide">新建角色</h3>
                            <p className="text-xs text-indigo-100 opacity-80">Buat Karakter Baru</p>
                        </div>
                    </div>
                    
                    <div className="space-y-3 pt-2">
                        {/* Name & Age Row */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-white/60 uppercase ml-1 block mb-1">名字</label>
                                <input 
                                    type="text" 
                                    value={customName}
                                    onChange={(e) => handleFieldChange('name', e.target.value)}
                                    className={`w-full text-sm p-3 rounded-xl border-0 outline-none transition-colors font-bold shadow-sm placeholder:text-slate-300 ${customName ? 'bg-white text-slate-900' : 'bg-white/90 text-slate-500'}`}
                                    placeholder="Name"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-white/60 uppercase ml-1 block mb-1">年龄</label>
                                
                                {/* Custom Age Popup - EXPANDS DOWNWARDS (top-full) */}
                                <div className="relative" ref={agePopupRef}>
                                    <button
                                        type="button"
                                        onClick={() => setShowAgePopup(!showAgePopup)}
                                        className={`w-full text-sm p-3 rounded-xl border-0 outline-none transition-colors font-bold shadow-sm text-left flex items-center justify-between ${customAge ? 'bg-white text-slate-900' : 'bg-white/90 text-slate-500'}`}
                                    >
                                        <span>
                                            {customAge ? `${customAge} 岁` : '自动 (Auto)'}
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${showAgePopup ? 'rotate-180' : ''}`} />
                                    </button>

                                    {showAgePopup && (
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200 border border-slate-100 max-h-60 overflow-y-auto custom-scrollbar">
                                            <div className="p-1 space-y-1">
                                                <button
                                                    onClick={() => { handleFieldChange('age', ''); setShowAgePopup(false); }}
                                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${!customAge ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    自动 (Auto)
                                                </button>
                                                {AGE_OPTIONS.map(age => (
                                                    <button
                                                        key={age}
                                                        onClick={() => { handleFieldChange('age', age.toString()); setShowAgePopup(false); }}
                                                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${customAge === age.toString() ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                                    >
                                                        {age} 岁
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Job & Gender Row */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-white/60 uppercase ml-1 block mb-1">职业</label>
                                <input 
                                    type="text" 
                                    value={customJob}
                                    onChange={(e) => handleFieldChange('job', e.target.value)}
                                    className={`w-full text-sm p-3 rounded-xl border-0 outline-none transition-colors font-bold shadow-sm placeholder:text-slate-300 ${customJob ? 'bg-white text-slate-900' : 'bg-white/90 text-slate-500'}`}
                                    placeholder="Job"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-white/60 uppercase ml-1 block mb-1">性别</label>
                                
                                {/* Custom Gender Popup - EXPANDS DOWNWARDS (top-full) */}
                                <div className="relative" ref={genderPopupRef}>
                                    <button 
                                        type="button"
                                        onClick={() => setShowGenderPopup(!showGenderPopup)}
                                        className={`w-full text-sm p-3 rounded-xl border-0 outline-none transition-colors font-bold shadow-sm text-left flex items-center justify-between ${customGender !== 'AUTO' ? 'bg-white text-slate-900' : 'bg-white/90 text-slate-500'}`}
                                    >
                                        <span>
                                            {customGender === 'AUTO' ? '自动 (Auto)' : 
                                             customGender === 'MALE' ? '男 (Pria)' : '女 (Wanita)'}
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${showGenderPopup ? 'rotate-180' : ''}`} />
                                    </button>

                                    {/* Popup Content */}
                                    {showGenderPopup && (
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200 border border-slate-100">
                                            <div className="p-1 space-y-1">
                                                <button 
                                                    onClick={() => { handleFieldChange('gender', 'AUTO'); setShowGenderPopup(false); }}
                                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${customGender === 'AUTO' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    自动 (Auto)
                                                </button>
                                                <button 
                                                    onClick={() => { handleFieldChange('gender', 'MALE'); setShowGenderPopup(false); }}
                                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${customGender === 'MALE' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    男 (Pria)
                                                </button>
                                                <button 
                                                    onClick={() => { handleFieldChange('gender', 'FEMALE'); setShowGenderPopup(false); }}
                                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${customGender === 'FEMALE' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    女 (Wanita)
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        {/* Personality Row */}
                        <div>
                            <label className="text-[10px] font-bold text-white/60 uppercase ml-1 block mb-1">性格特点</label>
                            <input 
                                type="text" 
                                value={customPersonality}
                                onChange={(e) => handleFieldChange('personality', e.target.value)}
                                className={`w-full text-sm p-3 rounded-xl border-0 outline-none transition-colors font-bold shadow-sm placeholder:text-slate-300 ${customPersonality ? 'bg-white text-slate-900' : 'bg-white/90 text-slate-500'}`}
                                placeholder="例如: 友善, 幽默"
                            />
                        </div>
                        
                        {/* Action Buttons Row */}
                        <div className="flex gap-3 mt-4">
                            {/* Auto Button */}
                            <button 
                                onClick={handleAutoFill}
                                className="flex-1 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors active:scale-95 border border-white/10"
                            >
                                <Wand2 size={16} />
                                自动 (Auto)
                            </button>

                            {/* Generate Button */}
                            <button 
                                onClick={handleGenerateClick}
                                disabled={isCreatingPersona || customPersonasCount >= MAX_CUSTOM_PERSONAS || !isFormValid()}
                                className={`flex-[2] py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all shadow-lg
                                    ${isCreatingPersona 
                                        ? 'bg-white/50 text-white cursor-not-allowed'
                                        : !isFormValid()
                                            ? 'bg-slate-800/20 text-white/30 cursor-not-allowed border border-white/5'
                                            : 'bg-white text-indigo-600 hover:scale-[1.02] active:scale-95 cursor-pointer'
                                    }
                                `}
                            >
                                {isCreatingPersona ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        生成中...
                                    </>
                                ) : customPersonasCount >= MAX_CUSTOM_PERSONAS ? (
                                    '已满 (Full)'
                                ) : (
                                    <>
                                        <PlayCircle size={18} fill="currentColor" />
                                        生成 (Generate)
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
             </div>

             {/* Lists */}
             <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                    <div className="w-1 h-3 bg-pink-400 rounded-full"></div>
                    <div className="text-xs font-black text-slate-400 uppercase tracking-wider">女性角色 (Wanita)</div>
                </div>
                <div>
                    {females.length > 0 ? females.map(renderCard) : <div className="p-4 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400">暂无女性角色</div>}
                </div>
             </div>

             <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                    <div className="w-1 h-3 bg-blue-400 rounded-full"></div>
                    <div className="text-xs font-black text-slate-400 uppercase tracking-wider">男性角色 (Pria)</div>
                </div>
                <div>
                    {males.length > 0 ? males.map(renderCard) : <div className="p-4 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400">暂无男性角色</div>}
                </div>
             </div>
        </div>
    );
  };

  return (
    <div 
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
    >
      {/* Full Width Bottom Sheet Style - Fixed Height h-[85vh] */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-50 rounded-t-[2.5rem] w-full max-w-[95%] sm:max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 duration-300 h-[85vh] flex flex-col border border-white/20 mx-auto"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 pb-2 bg-slate-50 shrink-0 z-10">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                设置
            </h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pengaturan</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-white text-slate-400 hover:bg-slate-100 transition-colors shadow-sm border border-slate-100">
            <X size={20} />
          </button>
        </div>
        
        {/* Tabs */}
        <div className="px-6 py-4 bg-slate-50 shrink-0">
            <div className="flex p-1.5 bg-white rounded-2xl shadow-sm border border-slate-100">
                <button 
                    onClick={() => setActiveTab('GENERAL')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${
                        activeTab === 'GENERAL' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                    常规设置
                </button>
                <button 
                    onClick={() => setActiveTab('CHARACTERS')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${
                        activeTab === 'CHARACTERS' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                    角色管理 ({customPersonasCount})
                </button>
            </div>
        </div>
        
        {/* Body */}
        <div className="p-6 pt-0 overflow-y-auto custom-scrollbar flex-1 bg-slate-50 pb-8">
          
          {activeTab === 'GENERAL' ? (
              <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-300">
                {/* User Gender Setting - ID Card Style */}
                <div>
                    <div className="flex items-center gap-2 mb-4 px-1">
                        <UserCircle2 className="w-5 h-5 text-indigo-600" />
                        <span className="font-bold text-slate-800 text-sm">我是... (Saya adalah)</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => onUpdateSettings({ ...settings, userGender: 'MALE' })}
                            className={`
                            relative h-40 rounded-2xl border transition-all flex flex-col justify-between p-4 overflow-hidden group shadow-lg text-left
                            ${settings.userGender === 'MALE'
                                ? 'bg-gradient-to-br from-blue-500 to-indigo-600 border-transparent ring-2 ring-indigo-200 scale-[1.02] text-white' 
                                : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}
                            `}
                        >
                            <div className="flex justify-between items-start">
                                <div className={`p-2 rounded-lg ${settings.userGender === 'MALE' ? 'bg-white/20' : 'bg-slate-100'}`}>
                                    <span className="text-5xl">👨</span>
                                </div>
                                {settings.userGender === 'MALE' && (
                                    <div className="bg-white text-indigo-600 rounded-full p-1 shadow-sm">
                                        <Check size={12} strokeWidth={3} />
                                    </div>
                                )}
                            </div>
                            <div>
                                <div className={`text-[10px] uppercase font-bold tracking-widest opacity-60 mb-1`}>KTP / ID</div>
                                <div className={`font-black text-lg`}>Pria</div>
                                <div className={`text-xs opacity-80 font-medium`}>先生 (Mr.)</div>
                            </div>
                            
                            {/* Decorative Fingerprint */}
                            <div className="absolute -bottom-4 -right-4 opacity-10 scale-150">
                                <Fingerprint size={80} />
                            </div>
                        </button>

                        <button
                            onClick={() => onUpdateSettings({ ...settings, userGender: 'FEMALE' })}
                            className={`
                            relative h-40 rounded-2xl border transition-all flex flex-col justify-between p-4 overflow-hidden group shadow-lg text-left
                            ${settings.userGender === 'FEMALE'
                                ? 'bg-gradient-to-br from-pink-500 to-rose-600 border-transparent ring-2 ring-pink-200 scale-[1.02] text-white' 
                                : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}
                            `}
                        >
                            <div className="flex justify-between items-start">
                                <div className={`p-2 rounded-lg ${settings.userGender === 'FEMALE' ? 'bg-white/20' : 'bg-slate-100'}`}>
                                    <span className="text-5xl">👩</span>
                                </div>
                                {settings.userGender === 'FEMALE' && (
                                    <div className="bg-white text-pink-600 rounded-full p-1 shadow-sm">
                                        <Check size={12} strokeWidth={3} />
                                    </div>
                                )}
                            </div>
                            <div>
                                <div className={`text-[10px] uppercase font-bold tracking-widest opacity-60 mb-1`}>KTP / ID</div>
                                <div className={`font-black text-lg`}>Wanita</div>
                                <div className={`text-xs opacity-80 font-medium`}>女士 (Ms.)</div>
                            </div>

                            {/* Decorative Globe */}
                            <div className="absolute -bottom-4 -right-4 opacity-10 scale-150">
                                <Globe size={80} />
                            </div>
                        </button>
                    </div>
                    
                    <div className="mt-4 flex justify-center">
                        <span className="text-[10px] text-slate-400 font-bold bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                            AI 将根据您的 ID 使用正确的称呼 (Pak/Bu)
                        </span>
                    </div>
                </div>

                {/* Speed Setting */}
                {renderSpeedSlider(
                    "语速设置 (Kecepatan)", 
                    settings.speed, 
                    (val) => onUpdateSettings({ ...settings, speed: val })
                )}

                {/* API Control Section */}
                <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-slate-700 flex items-center gap-2">
                            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-500"><Power size={16} /></div>
                            API 开关 (Akses API)
                        </span>
                        <div className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                            使用次数: {apiStatus.usage} / {apiStatus.limit}
                        </div>
                    </div>
                    
                    <div className="flex gap-3">
                        <div className="flex-1">
                            <input 
                                type="password" 
                                value={apiPassword}
                                onChange={(e) => setApiPassword(e.target.value)}
                                placeholder="输入密码解锁"
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-center tracking-widest"
                                maxLength={4}
                            />
                        </div>
                        <button
                            onClick={toggleApiAccess}
                            disabled={!isApiUnlocked}
                            className={`
                                flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm
                                ${apiStatus.enabled 
                                    ? 'bg-emerald-500 text-white' 
                                    : 'bg-slate-200 text-slate-400'}
                                ${!isApiUnlocked ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-[1.02] active:scale-95'}
                            `}
                        >
                            {apiStatus.enabled ? '已开启 (ON)' : '已关闭 (OFF)'}
                            {!isApiUnlocked && <Lock size={12} />}
                        </button>
                    </div>
                </div>

              </div>
          ) : (
              <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  {renderCharacterList()}
              </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
