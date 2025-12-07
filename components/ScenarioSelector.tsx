
import React, { useState, useEffect } from 'react';
import { Scenario, Difficulty, VocabularyItem } from '../types';
import { SCENARIOS } from '../constants';
import { ChevronRight, Star, Zap, Trophy, Trash2, Check, X, Volume2, Settings, Book, Clock, MessageCircle, Mic, Flame, ArrowUpRight, PlayCircle, MapPin, Rocket, Sparkles, Crown, Fingerprint, ZoomIn, ChevronLeft, PenTool, Library, AudioWaveform, GraduationCap } from 'lucide-react';
import { isDue } from '../utils/srsLogic';

interface ScenarioSelectorProps {
  onSelect: (scenario: Scenario, difficulty: Difficulty) => void;
  savedTopics?: string[];
  onDeleteTopic?: (topic: string) => void;
  onOpenTTS: () => void;
  onOpenSettings: () => void;
  vocabList: VocabularyItem[];
  onOpenVocabulary: () => void;
  onOpenLearning: () => void;
  onApiError?: (e: any) => boolean;
}

// --- 1. MARKETING COPY LIBRARIES (20 Variarions Each) ---

const COPY_EASE = [
    "从零开始也能轻松开口", "每天10分钟，轻松说印尼语", "老少皆可学，简单到超乎想象", "入门快、记得牢、马上能说", "像玩游戏一样掌握新语言",
    "告别枯燥语法，开口就是地道话", "碎片时间利用，通勤也能学", "科学记忆法，过目不忘", "听说读写全能，一步到位", "专属AI私教，随时随地练",
    "拒绝哑巴印尼语，自信表达", "趣味情景教学，越学越上瘾", "零压力学习，每天都有进步", "只要88天，见证语言奇迹", "听得懂、说得出，沟通无障碍",
    "轻松掌握核心词汇，走遍印尼", "像母语者一样自然交流", "突破语言瓶颈，快速进阶", "实用至上，学了就能用", "你的口袋印尼语老师"
];

const COPY_CONTEXT = [
    "解锁巴厘岛深度旅行", "轻松沟通，交到印尼朋友", "探索热带生活方式", "工作、创业、投资更顺畅", "体验异域文化与美食",
    "独自背包客，也能畅行无阻", "像当地人一样逛传统市场", "读懂菜单，吃遍印尼街头", "商务谈判，自信表达观点", "深入雨林，探访红毛猩猩",
    "在粉色沙滩许下浪漫誓言", "听懂印尼情歌，感受浪漫", "搞定交通住宿，不被宰客", "了解风俗禁忌，做受欢迎的客人", "攀登布罗莫火山，见证日出",
    "在雅加达CBD拓展商业版图", "无论是退休养老还是数字游民", "寻找潜水圣地，探索海底世界", "购买蜡染工艺品，从容砍价", "开启你的南洋冒险新篇章"
];

// --- 2. HERO SCENE CONFIGURATION (10 Themes - Restored to Pixar/Group Style) ---
// This matches the screenshots provided (Group of friends, Orangutan, etc.)
const HERO_SCENES = [
  { 
      label: "Local Friends", 
      seed: 8801, 
      prompt: "3d pixar style, happy indonesian friends hanging out, diverse characters wearing modern batik, jakarta city park background, bright sunny day, friendly smiles, vivid colors, cute",
      sub1: COPY_EASE[1], // 每天10分钟
      sub2: COPY_CONTEXT[1] // 交到印尼朋友
  },
  { 
      label: "Bali Temple", 
      seed: 8802, 
      prompt: "3d disney style, pura ulun danu bratan bali temple, lake reflection, misty mountains, balinese architecture, cinematic lighting, serene atmosphere, tropical flowers",
      sub1: COPY_EASE[0], // 从零开始
      sub2: COPY_CONTEXT[0] // 巴厘岛深度游
  },
  { 
      label: "Kebaya Girl", 
      seed: 8803, 
      prompt: "3d disney style, cute indonesian girl wearing traditional kebaya and batik sarong, flower in hair, standing in front of traditional house, waving hand, warm smile, big eyes, soft lighting, cute cartoon style, 8k",
      sub1: "零基础轻松入门", 
      sub2: "体验地道南洋风情" 
  },
  { 
      label: "Rainforest Wildlife", 
      seed: 8804, 
      prompt: "cute 3d cartoon orangutan in sumatra rainforest, lush green jungle, holding a fruit, friendly face, soft lighting, nature documentary vibe",
      sub1: COPY_EASE[11], // 趣味情景
      sub2: COPY_CONTEXT[9] // 探访红毛猩猩
  },
  { 
      label: "Pink Beach", 
      seed: 8805, 
      prompt: "3d render, pink beach komodo island, turquoise water, white waves, relaxing holiday, tropical paradise, coconut trees, sunny blue sky",
      sub1: COPY_EASE[2], // 老少皆可学
      sub2: COPY_CONTEXT[10] // 粉色沙滩
  },
  { 
      label: "Tropical Fruit", 
      seed: 8806, 
      prompt: "3d vivid cartoon, basket of tropical fruits, durian, mangosteen, rambutan, traditional market setting, colorful, delicious, mouth watering",
      sub1: COPY_EASE[18], // 实用至上
      sub2: COPY_CONTEXT[7] // 吃遍印尼街头
  },
  { 
      label: "Komodo Dragon", 
      seed: 8807, 
      prompt: "cute 3d cartoon komodo dragon, rinca island savanna, yellow grass, blue sky, friendly look, indonesia unique wildlife, bright daylight",
      sub1: COPY_EASE[4], // 像玩游戏
      sub2: COPY_CONTEXT[19] // 冒险新篇章
  },
  { 
      label: "City Life", 
      seed: 8808, 
      prompt: "3d pixar style, jakarta skyline with monas monument, modern city, busy street with scooters, blue sky, vibrant city life, futuristic touch",
      sub1: COPY_EASE[9], // 专属AI私教
      sub2: COPY_CONTEXT[3] // 工作创业
  },
  { 
      label: "Culture Dance", 
      seed: 8809, 
      prompt: "3d disney style, balinese dancer girl, intricate gold costume, frangipani flower, expressive eyes, stage spotlight, cultural performance",
      sub1: COPY_EASE[16], // 像母语者交流
      sub2: COPY_CONTEXT[4] // 体验异域文化
  },
  { 
      label: "Underwater", 
      seed: 8810, 
      prompt: "3d pixar style, raja ampat underwater coral reef, colorful tropical fish, turtle, crystal clear blue water, diving paradise, sun rays through water",
      sub1: COPY_EASE[7], // 记忆法
      sub2: COPY_CONTEXT[17] // 潜水圣地
  }
];

const ScenarioSelector: React.FC<ScenarioSelectorProps> = ({ 
  onSelect, 
  savedTopics = [], 
  onDeleteTopic, 
  onOpenTTS, 
  onOpenSettings,
  vocabList = [],
  onOpenVocabulary,
  onOpenLearning
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [customTopic, setCustomTopic] = useState('');
  const [topicToDelete, setTopicToDelete] = useState<string | null>(null);

  // --- HERO SLIDESHOW STATE ---
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Touch Swipe State
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Auto-rotate hero image every 5 seconds (paused when fullscreen)
  useEffect(() => {
      const interval = setInterval(() => {
          if (!isFullscreen) {
            setActiveSceneIndex(prev => (prev + 1) % HERO_SCENES.length);
          }
      }, 5000);
      return () => clearInterval(interval);
  }, [isFullscreen]);

  const totalVocab = vocabList.length;
  const dueVocab = vocabList.filter(isDue).length;

  const currentScene = HERO_SCENES[activeSceneIndex];
  // Using Pollinations with turbo model for speed & cartoon style
  const heroImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(currentScene.prompt)}?width=800&height=800&nologo=true&model=turbo&seed=${currentScene.seed}`;

  const handleScenarioClick = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleSelectDifficulty = (e: React.MouseEvent, scenario: Scenario, diff: Difficulty) => {
    e.stopPropagation();
    if (scenario.id === 'custom') {
      const topic = customTopic.trim();
      if (!topic) {
        alert("请输入您想聊的话题 (Silakan masukkan topik)");
        return;
      }
      onSelect({ ...scenario, title: topic, description: `自定义话题: ${topic}` }, diff);
    } else {
      onSelect(scenario, diff);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, topic: string) => {
    e.stopPropagation();
    if (topicToDelete === topic) {
      if (onDeleteTopic) onDeleteTopic(topic);
      setTopicToDelete(null);
    } else {
      setTopicToDelete(topic);
    }
  };

  // --- LIGHTBOX NAVIGATION HANDLERS ---
  const handlePrevScene = (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setActiveSceneIndex(prev => (prev - 1 + HERO_SCENES.length) % HERO_SCENES.length);
  };

  const handleNextScene = (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setActiveSceneIndex(prev => (prev + 1) % HERO_SCENES.length);
  };

  // --- SWIPE HANDLERS ---
  const onTouchStart = (e: React.TouchEvent) => {
      setTouchEnd(null);
      setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
      setTouchEnd(e.targetTouches[0].clientX);
  }

  const onTouchEnd = () => {
      if (!touchStart || !touchEnd) return;
      const distance = touchStart - touchEnd;
      const isLeftSwipe = distance > 50;
      const isRightSwipe = distance < -50;
      
      if (isLeftSwipe) {
          handleNextScene();
      }
      if (isRightSwipe) {
          handlePrevScene();
      }
  }

  const renderDifficultyButton = (scenario: Scenario, diff: Difficulty, label: string, colorClass: string, icon: React.ReactNode) => (
    <button
      onClick={(e) => handleSelectDifficulty(e, scenario, diff)}
      className={`flex-1 py-4 px-2 rounded-2xl border-0 relative overflow-hidden group transition-all duration-200 active:scale-95 ${colorClass} shadow-sm`}
    >
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-125">{icon}</div>
      <div className="relative z-10 flex flex-col items-center justify-center gap-1">
        <div className="scale-110 mb-1">{icon}</div>
        <span className="font-black text-xs tracking-wide">{label}</span>
      </div>
    </button>
  );

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-slate-50">
      {/* Container with NO PADDING to allow full bleed hero, padding added to inner sections */}
      <div className="pb-24 space-y-6 max-w-md mx-auto relative">
      
        {/* --- Header (With Padding) --- */}
        <header className="flex justify-between items-center pt-5 px-5">
          <div className="space-y-0.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tighter flex items-center gap-1">
                IndoChat 
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-md font-bold tracking-wider transform -rotate-6 shadow-sm">
                    PRO
                </div>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                <MapPin size={10} /> Bahasa Indonesia Tutor
            </p>
          </div>
          <button onClick={onOpenSettings} className="w-10 h-10 bg-white border border-slate-200 shadow-sm rounded-full text-slate-400 hover:text-slate-700 transition-all flex items-center justify-center">
            <Settings size={20} />
          </button>
        </header>
        
        {/* --- ULTRA HERO CARD: Full Width, No Rounded Corners, Increased Height (46vh for +20% zoom feeling) --- */}
        <div 
          className="relative w-full h-[46vh] cursor-pointer group overflow-hidden border-y border-white/20 select-none shadow-xl shadow-slate-300/50"
        >
          {/* 1. Dynamic Background Image with Zoom Effect */}
          <div 
            className="absolute inset-0 bg-slate-800"
            onClick={() => setIsFullscreen(true)}
          >
             <img 
               key={activeSceneIndex} 
               src={heroImageUrl} 
               alt={currentScene.label} 
               className="w-full h-full object-cover transition-transform duration-[10000ms] ease-linear scale-100 group-hover:scale-110 animate-in fade-in duration-1000"
             />
             
             {/* Zoom Hint */}
             <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 p-1.5 rounded-full text-white backdrop-blur-sm">
                <ZoomIn size={16} />
             </div>
          </div>

          {/* 2. Gradient Overlay (Designed for Readability) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-90 pointer-events-none" />
          
          {/* 3. Top Tag */}
          <div className="absolute top-5 left-5 z-20 pointer-events-none">
              <div className="bg-white/20 backdrop-blur-md border border-white/30 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg flex items-center gap-1.5 animate-pulse">
                  <Flame size={12} className="fill-orange-400 text-orange-400" />
                  HOT CHALLENGE
              </div>
          </div>

          {/* 4. Main Content Area */}
          <div className="absolute inset-0 flex flex-col justify-end p-6 z-10 text-left pointer-events-none">
             
             {/* Dynamic Subtitles (Auto-matched) */}
             <div className="space-y-1 mb-2 opacity-90 animate-in slide-in-from-left-4 duration-500">
                 <div className="flex items-center gap-1.5 text-yellow-300 font-bold text-xs tracking-wide">
                    <Check size={12} strokeWidth={4} />
                    <span className="drop-shadow-md">{currentScene.sub1}</span>
                 </div>
                 <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-xs tracking-wide">
                    <Check size={12} strokeWidth={4} />
                    <span className="drop-shadow-md">{currentScene.sub2}</span>
                 </div>
             </div>

             {/* MAIN TITLE: 88 DAYS (High Impact with FLASHING EFFECT) */}
             <div 
                className="relative mb-4 pointer-events-auto cursor-pointer"
                onClick={onOpenLearning}
             >
                 <h2 className="font-black leading-none drop-shadow-xl" style={{ fontSize: 'clamp(2.5rem, 10vw, 3.8rem)' }}>
                    <span className="text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 via-orange-400 to-red-500 filter drop-shadow-sm block animate-[pulse_1s_ease-in-out_infinite]">88天</span>
                    <span className="text-2xl text-white block mt-1">学会印尼语</span>
                 </h2>
             </div>

             {/* Action Button */}
             <div className="flex items-center justify-between pointer-events-auto">
                 <div className="h-1.5 w-16 bg-white/30 rounded-full overflow-hidden backdrop-blur-sm">
                     <div className="h-full bg-yellow-400 w-2/3 animate-[shimmer_2s_infinite]"></div>
                 </div>
                 
                 <button 
                    onClick={onOpenLearning}
                    className="bg-white text-slate-900 px-5 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-black/20 flex items-center gap-2 transform active:scale-95 transition-all hover:bg-slate-100"
                 >
                    <Fingerprint size={16} className="text-orange-500" />
                    立即开始 (Mulai)
                 </button>
             </div>
          </div>

          {/* Slideshow Indicators */}
          <div className="absolute top-5 right-5 flex gap-1 z-20 pointer-events-none">
              {HERO_SCENES.map((_, idx) => (
                  <div key={idx} className={`h-1 rounded-full transition-all duration-300 ${idx === activeSceneIndex ? 'bg-white w-4' : 'bg-white/30 w-1'}`} />
              ))}
          </div>
        </div>

        {/* --- LIGHTBOX (FULLSCREEN IMAGE) --- */}
        {isFullscreen && (
            <div 
                className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-0 animate-in fade-in duration-300 backdrop-blur-xl"
                onClick={() => setIsFullscreen(false)}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
            >
                {/* Navigation Buttons (Desktop/Tablet) */}
                <button 
                    onClick={handlePrevScene}
                    className="absolute left-4 z-20 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-colors hidden sm:block"
                >
                    <ChevronLeft size={32} />
                </button>

                <button 
                    onClick={handleNextScene}
                    className="absolute right-4 z-20 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-colors hidden sm:block"
                >
                    <ChevronRight size={32} />
                </button>

                <div className="relative w-full h-full flex items-center justify-center">
                    <img 
                        key={activeSceneIndex} 
                        src={heroImageUrl} 
                        alt="Fullscreen view" 
                        className="max-w-full max-h-full object-contain shadow-2xl animate-in zoom-in-95 duration-300"
                    />
                    
                    {/* Close Button */}
                    <button 
                        onClick={() => setIsFullscreen(false)}
                        className="absolute top-6 right-6 p-2 bg-black/40 hover:bg-black/60 rounded-full text-white transition-colors z-20"
                    >
                        <X size={24} />
                    </button>

                    {/* Bottom Info */}
                    <div className="absolute bottom-10 left-0 right-0 text-center pointer-events-none space-y-3 px-4">
                        <div className="flex justify-center gap-1.5 mb-2">
                             {HERO_SCENES.map((_, idx) => (
                                <div 
                                    key={idx} 
                                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === activeSceneIndex ? 'bg-white w-6' : 'bg-white/30 w-1.5'}`} 
                                />
                             ))}
                        </div>
                        <div>
                            <p className="text-white text-lg font-black tracking-wide drop-shadow-md">{currentScene.label}</p>
                            <p className="text-white/50 text-xs font-bold mt-1">左右滑动切换 (Geser)</p>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* --- Tools Grid (Updated to TALLER Cards with PATTERNS) --- */}
        <div className="px-5">
            <div className="flex items-center gap-2 mb-4 px-1">
                <div className="w-1 h-4 bg-slate-900 rounded-full"></div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">工具箱 (Alat)</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
                {/* TTS Tool - Increased Height (h-32) + Pattern */}
                <button 
                    onClick={onOpenTTS}
                    className="bg-white rounded-2xl p-4 flex flex-col justify-between shadow-sm border border-slate-100 hover:border-indigo-300 transition-all active:scale-[0.98] group text-left h-32 relative overflow-hidden"
                >
                    {/* Decorative Pattern */}
                    <div className="absolute -right-4 -bottom-6 text-indigo-50 transform rotate-12 group-hover:scale-110 transition-transform duration-500">
                        <AudioWaveform size={80} />
                    </div>

                    <div className="relative z-10 w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 bg-indigo-50 text-indigo-600">
                        <Volume2 size={24} />
                    </div>
                    <div className="relative z-10 w-full">
                        <h3 className="text-sm font-bold text-slate-800 truncate">
                            语言混读
                        </h3>
                        <p className="text-[10px] text-slate-400 truncate font-medium mt-1">Text to Speech</p>
                    </div>
                </button>

                {/* Vocabulary Tool - Increased Height (h-32) + Pattern */}
                <button 
                    onClick={onOpenVocabulary}
                    className="bg-white rounded-2xl p-4 flex flex-col justify-between shadow-sm border border-slate-100 hover:border-emerald-300 transition-all active:scale-[0.98] group text-left h-32 relative overflow-hidden"
                >
                    {/* Decorative Pattern */}
                    <div className="absolute -right-2 -bottom-4 text-emerald-50 transform -rotate-12 group-hover:scale-110 transition-transform duration-500">
                        <GraduationCap size={70} />
                    </div>

                    <div className="relative z-10 w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 bg-emerald-50 text-emerald-600">
                        <Book size={24} />
                    </div>
                    <div className="relative z-10 w-full">
                        <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold text-slate-800 truncate">单词本</h3>
                            {dueVocab > 0 && (
                                <span className="bg-red-500 text-white text-[8px] px-1 py-0.5 rounded font-bold animate-pulse leading-none">
                                    {dueVocab}
                                </span>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 truncate font-medium mt-1">{totalVocab} Words</p>
                    </div>
                </button>
            </div>
        </div>

        {/* --- Scenarios List (Padding Added) --- */}
        <div className="px-5">
            <div className="flex items-center gap-2 mb-4 px-1">
                <div className="w-1 h-4 bg-slate-900 rounded-full"></div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">实战演练 (Praktek)</h3>
            </div>
            
            <div className="space-y-3">
                {SCENARIOS.map((scenario, index) => {
                const isExpanded = expandedId === scenario.id;
                const isCustom = scenario.id === 'custom';
                const colors = ['bg-orange-100 text-orange-600', 'bg-blue-100 text-blue-600', 'bg-pink-100 text-pink-600', 'bg-purple-100 text-purple-600', 'bg-cyan-100 text-cyan-600'];
                const theme = colors[index % colors.length];

                return (
                    <div key={scenario.id} className="relative group">
                        <div className={`relative bg-white rounded-2xl transition-all duration-300 overflow-hidden ${isExpanded ? 'shadow-xl shadow-slate-200 ring-1 ring-slate-200 scale-[1.02] z-10' : 'shadow-sm border border-slate-100 hover:border-slate-300'}`}>
                            <button onClick={() => handleScenarioClick(scenario.id)} className="w-full flex items-center p-4 text-left">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl mr-4 shrink-0 ${theme}`}>{scenario.icon}</div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-bold text-slate-800 truncate flex items-center gap-2">{scenario.title} {isCustom && <span className="text-[9px] bg-slate-800 text-white px-1.5 py-0.5 rounded font-bold uppercase">Free</span>}</h3>
                                    <p className="text-xs text-slate-400 truncate mt-0.5 font-medium">{scenario.description}</p>
                                </div>
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${isExpanded ? 'bg-slate-900 text-white rotate-90' : 'bg-slate-50 text-slate-300'}`}><ChevronRight size={14} strokeWidth={3} /></div>
                            </button>
                            <div className={`bg-slate-50 border-t border-slate-100 transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}>
                                <div className="p-4">
                                    {isCustom && (
                                        <div className="mb-4 space-y-2">
                                            <div className="relative">
                                                <input type="text" value={customTopic} onChange={(e) => setCustomTopic(e.target.value)} onClick={(e) => e.stopPropagation()} placeholder="输入你想聊的话题..." className="w-full p-3 pl-10 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none text-sm font-bold" />
                                                <MessageCircle size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            </div>
                                            {savedTopics.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {savedTopics.map((topic, idx) => (
                                                    <div key={idx} className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold border cursor-pointer ${topicToDelete === topic ? 'bg-red-50 text-red-500 border-red-200' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`} onClick={(e) => { if (topicToDelete !== topic) { e.stopPropagation(); setCustomTopic(topic); } }}>
                                                        {topicToDelete === topic ? (
                                                            <><span>删除?</span><button onClick={(e) => handleDeleteClick(e, topic)} className="bg-red-100 p-0.5 rounded"><Check size={8}/></button><button onClick={() => setTopicToDelete(null)} className="bg-slate-100 p-0.5 rounded text-slate-500"><X size={8}/></button></>
                                                        ) : (
                                                            <><span className="max-w-[100px] truncate">{topic}</span><button onClick={(e) => handleDeleteClick(e, topic)} className="text-slate-300 hover:text-red-400"><Trash2 size={10} /></button></>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                            )}
                                        </div>
                                    )}
                                    <div className="grid grid-cols-3 gap-2">
                                        {renderDifficultyButton(scenario, 'BEGINNER', '初级', 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100', <Star className="fill-emerald-500 text-emerald-500 w-5 h-5" />)}
                                        {renderDifficultyButton(scenario, 'INTERMEDIATE', '中级', 'bg-blue-50 text-blue-600 hover:bg-blue-100', <Zap className="fill-blue-500 text-blue-500 w-5 h-5" />)}
                                        {renderDifficultyButton(scenario, 'ADVANCED', '高级', 'bg-purple-50 text-purple-600 hover:bg-purple-100', <Trophy className="fill-purple-500 text-purple-500 w-5 h-5" />)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
                })}
            </div>
        </div>

      </div>
    </div>
  );
};

export default ScenarioSelector;
