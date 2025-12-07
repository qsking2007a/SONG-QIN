import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, BookOpen, Volume2, ChevronRight, X, Loader2, Play, Pause, Image as ImageIcon, Download, CheckCircle, WifiOff, Layers, Clock, ChevronDown, Music, Maximize2, Minimize2, MessageCircle, Sparkles, ChevronUp, Mic, Star, Globe, Lightbulb, Copy, ArrowLeftRight, GraduationCap, RotateCcw, History, RefreshCw, Check, PauseCircle, Lock, Zap, TrendingUp, Calendar, Hourglass, AlertTriangle, MonitorPlay, Video, PlayCircle } from 'lucide-react';
import { LEARNING_MODULES, HONEY_PERSONA, SONGS_DATA, MOTIVATIONAL_QUOTES_60, ALPHABET_DATA } from '../constants';
import { playNativeTTS, cancelTTS, startTutorSession, processTutorTurn, searchBasicVocabulary, searchDeepAnalysis, subscribeToApiStatus, getApiStatus } from '../services/geminiService';
import { getFixedLessonContent, LessonScript } from '../services/lessonContentService';
import { checkMissingCards, cacheCard, getCachedCard } from '../utils/db';
import { UserSettings, WordCardData, ChatMessage, GeminiResponse, BasicSearchResult, DeepSearchResult } from '../types';
import AudioRecorder, { AudioRecorderHandle } from './AudioRecorder';
import PersonaModal from './PersonaModal';

interface StructuredLearningProps {
  activeModuleId: string | null;
  setActiveModuleId: (id: string | null) => void;
  onBack: () => void;
  settings: UserSettings;
  onApiError?: (e: any) => boolean;
  onOpenWordDetail?: (word: string) => void;
  initialShowCoreWords?: boolean;
}

const CHAPTERS = [
  { 
    title: "即时沟通 (Komunikasi Instan)", 
    startIndex: 0, 
    endIndex: 8, 
    color: "from-emerald-500 to-teal-500",
    borderColor: "border-emerald-500",
    ringColor: "ring-emerald-500",
    bgSoft: "bg-emerald-50",
    textSoft: "text-emerald-600",
    icon: "💬"
  }, // M1-M8
  { 
    title: "连贯表达 (Ekspresi Lancar)", 
    startIndex: 8, 
    endIndex: 15, 
    color: "from-blue-500 to-indigo-500",
    borderColor: "border-blue-500",
    ringColor: "ring-blue-500",
    bgSoft: "bg-blue-50",
    textSoft: "text-blue-600",
    icon: "🚀"
  }, // M9-M15
  { 
    title: "深度交流 (Diskusi Mendalam)", 
    startIndex: 15, 
    endIndex: 25, 
    color: "from-purple-500 to-fuchsia-500",
    borderColor: "border-purple-500",
    ringColor: "ring-purple-500",
    bgSoft: "bg-purple-50",
    textSoft: "text-purple-600",
    icon: "✨"
  } // M16-M25
];

// Expanded & Elegant Gradient Themes for Lessons
const LESSON_THEMES = [
  { 
    id: 'emerald',
    gradient: 'from-emerald-400 to-teal-500',
    shadow: 'shadow-emerald-200',
    lightBg: 'bg-emerald-50',
    border: 'group-hover:border-emerald-200',
    text: 'text-emerald-600',
    pill: 'bg-emerald-100 text-emerald-700 border-emerald-200'
  },
  { 
    id: 'blue',
    gradient: 'from-blue-400 to-cyan-500',
    shadow: 'shadow-blue-200',
    lightBg: 'bg-blue-50',
    border: 'group-hover:border-blue-200',
    text: 'text-blue-600',
    pill: 'bg-blue-100 text-blue-700 border-blue-200'
  },
  { 
    id: 'violet',
    gradient: 'from-violet-400 to-purple-500',
    shadow: 'shadow-violet-200',
    lightBg: 'bg-violet-50',
    border: 'group-hover:border-violet-200',
    text: 'text-violet-600',
    pill: 'bg-violet-100 text-violet-700 border-violet-200'
  },
  { 
    id: 'rose',
    gradient: 'from-rose-400 to-pink-500',
    shadow: 'shadow-rose-200',
    lightBg: 'bg-rose-50',
    border: 'group-hover:border-rose-200',
    text: 'text-rose-600',
    pill: 'bg-rose-100 text-rose-700 border-rose-200'
  },
  { 
    id: 'amber',
    gradient: 'from-amber-400 to-orange-500',
    shadow: 'shadow-amber-200',
    lightBg: 'bg-amber-50',
    border: 'group-hover:border-amber-200',
    text: 'text-amber-600',
    pill: 'bg-amber-100 text-amber-700 border-amber-200'
  }
];

const ALPHABET_THEMES = [
    { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', gradient: 'from-emerald-500 to-teal-500' },
    { text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', gradient: 'from-blue-500 to-indigo-500' },
    { text: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100', gradient: 'from-purple-500 to-fuchsia-500' },
    { text: 'text-pink-600', bg: 'bg-pink-50', border: 'border-pink-100', gradient: 'from-pink-500 to-rose-500' },
    { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', gradient: 'from-amber-500 to-orange-500' },
];

// --- SESSION PHASE TYPES ---
type LessonPhase = 'FIXED_INTRO' | 'FIXED_VOCAB' | 'FIXED_SENTENCE' | 'TRANSITION' | 'AI_CHAT';
type ViewMode = 'DASHBOARD' | 'LESSON' | 'ALPHABET_GRID' | 'ALPHABET_VIDEO';

const StructuredLearning: React.FC<StructuredLearningProps> = ({ 
    activeModuleId,
    setActiveModuleId,
    onBack, 
    settings, 
    onApiError,
    onOpenWordDetail,
    initialShowCoreWords = false 
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>(activeModuleId ? 'LESSON' : 'DASHBOARD');
  const [expandedChapterIndex, setExpandedChapterIndex] = useState<number | null>(0); // Default open first chapter
  
  // Progress State
  const [lessonProgress, setLessonProgress] = useState<Record<string, boolean>>({});

  // Countdown Timer State (Session - 30m)
  const [timeLeft, setTimeLeft] = useState<number>(1800); 
  const [hasStartedLearning, setHasStartedLearning] = useState(false); // Controls timer start
  
  // GLOBAL Countdown Timer State (176 Hours)
  const [globalTimeLeft, setGlobalTimeLeft] = useState<number>(() => {
      const saved = localStorage.getItem('global_learning_countdown');
      // 176 hours * 60 minutes * 60 seconds
      return saved ? parseInt(saved, 10) : 176 * 60 * 60;
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Track last activity for inactivity pause (1 minute limit)
  const lastActivityTimeRef = useRef<number>(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  
  // Check if pass message already shown for this session to avoid loop/spam
  const hasShownPassMessageRef = useRef(false);

  // Download Manager State
  const [moduleStatus, setModuleStatus] = useState<Record<string, 'ready' | 'missing' | 'checking'>>({});
  
  // --- CHAT / TUTOR STATE ---
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isSessionEnded, setIsSessionEnded] = useState(false); // Lesson Complete
  const [playingId, setPlayingId] = useState<string | null>(null);
  
  // --- PART 1: FIXED CONTENT STATE ---
  const [lessonPhase, setLessonPhase] = useState<LessonPhase>('FIXED_INTRO');
  const [fixedScript, setFixedScript] = useState<LessonScript | null>(null);
  const [fixedStepIndex, setFixedStepIndex] = useState(0);
  
  // --- REFRESH / MENU STATE ---
  const [showRefreshMenu, setShowRefreshMenu] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<ChatMessage[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reRecordId, setReRecordId] = useState<string | null>(null); // Track if we are re-recording a specific message
  const [isRecordingSpecific, setIsRecordingSpecific] = useState(false); // Track if specifically recording for re-record

  // --- EXPANDED DETAILS (Pronunciation & Alternatives) ---
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [expandedAnswerIds, setExpandedAnswerIds] = useState<Set<string>>(new Set());

  // --- API RETRY STATE ---
  const [pendingPart2Start, setPendingPart2Start] = useState(false);

  // Audio Playback Ref for User Recordings
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  // Ref for AudioRecorder to trigger imperatively
  const audioRecorderRef = useRef<AudioRecorderHandle>(null);
  // Video Ref for Alphabet
  const alphabetVideoRef = useRef<HTMLVideoElement>(null);

  // New Stores for Level 1 (Basic) and Level 2 (Deep) data (Optional use in lesson)
  const [basicInfoMap, setBasicInfoMap] = useState<Record<string, BasicSearchResult>>({});
  
  // --- CORE WORDS MODAL STATE ---
  const [showCoreWords, setShowCoreWords] = useState(initialShowCoreWords);
  
  // Persona Modal State
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState(false);

  // --- ALPHABET ANIMATION STATE ---
  const [poppingIcon, setPoppingIcon] = useState<string | null>(null);
  const [activeShadowCard, setActiveShadowCard] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const apiKey = process.env.API_KEY || '';
  const activeModule = LEARNING_MODULES.find(m => m.id === activeModuleId);

  // Calculate Global Stats
  const passedModulesCount = Object.values(lessonProgress).filter(Boolean).length;
  const currentLevel = Math.floor(passedModulesCount / 8) + 1; // Approx logic
  
  // Determine current motivational quote based on global time
  // Map 176 hours range to 60 quotes. 
  // 176h * 60m * 60s = 633600 seconds.
  // 633600 / 60 = 10560 seconds per quote (approx 3 hours per quote change)
  const quoteIndex = Math.min(59, Math.floor((633600 - globalTimeLeft) / 10560));
  const currentQuote = MOTIVATIONAL_QUOTES_60[quoteIndex] || MOTIVATIONAL_QUOTES_60[0];

  useEffect(() => {
      if (activeModuleId) setViewMode('LESSON');
      else if (viewMode === 'LESSON') setViewMode('DASHBOARD');
  }, [activeModuleId]);

  // Handle Initial Show Modal Prop
  useEffect(() => {
      setShowCoreWords(initialShowCoreWords);
  }, [initialShowCoreWords]);

  // --- Handlers for Missing Functions ---
  const toggleChapter = (index: number) => {
    setExpandedChapterIndex(prev => prev === index ? null : index);
  };

  const toggleDetails = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAnswers = (id: string) => {
    setExpandedAnswerIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Format Global Time (HHH:MM:SS)
  const formatGlobalTime = (seconds: number) => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      return `${h.toString().padStart(3,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
  };

  const handleLessonPass = (moduleId: string) => {
      setLessonProgress(prev => {
          if (prev[moduleId]) return prev;
          const newState = { ...prev, [moduleId]: true };
          localStorage.setItem('lesson_progress', JSON.stringify(newState));
          return newState;
      });
      
      // Clear timer
      if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
      }
      localStorage.setItem(`lesson_timer_${moduleId}`, '0');
  };

  const toggleLessonPass = (moduleId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setLessonProgress(prev => {
          const newStatus = !prev[moduleId];
          const newState = { ...prev, [moduleId]: newStatus };
          localStorage.setItem('lesson_progress', JSON.stringify(newState));
          
          if (newStatus) {
              // If manually marking as passed, clear timer
              localStorage.setItem(`lesson_timer_${moduleId}`, '0');
          } else {
              // If un-passing, reset timer to full to allow retaking properly
              localStorage.setItem(`lesson_timer_${moduleId}`, '1800');
          }
          return newState;
      });
  };

  // --- 1. Load Progress on Mount ---
  useEffect(() => {
    try {
        const savedProgress = localStorage.getItem('lesson_progress');
        if (savedProgress) {
            setLessonProgress(JSON.parse(savedProgress));
        }
    } catch (e) {
        console.error("Failed to load lesson progress", e);
    }
  }, []);

  // --- 2. Timer Logic Effect ---
  useEffect(() => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }

    if (activeModuleId) {
        const isPassed = lessonProgress[activeModuleId];
        
        if (isReviewMode) {
            setTimeLeft(1800);
        } else if (isPassed) {
             return;
        } else {
            // Not passed yet
            const storedKey = `lesson_timer_${activeModuleId}`;
            const savedTime = localStorage.getItem(storedKey);
            let initialTime = savedTime ? parseInt(savedTime, 10) : 1800;
            if (initialTime <= 0) initialTime = 1800;
            
            // Check if user already started (less than full time)
            if (initialTime < 1800) {
                setHasStartedLearning(true); // Resume timer if already started
            }
            
            setTimeLeft(initialTime);
            hasShownPassMessageRef.current = false; // Reset on mount if not passed
        }
        
        lastActivityTimeRef.current = Date.now();
        setIsTimerPaused(false);

        // ONLY START TIMER IF STARTED
        if (!isReviewMode && !isPassed && hasStartedLearning) {
            timerRef.current = setInterval(() => {
                const now = Date.now();
                if (now - lastActivityTimeRef.current > 60000) {
                    setIsTimerPaused(true);
                    return;
                }
                setIsTimerPaused(false);

                // 1. Decrement Global Timer
                setGlobalTimeLeft(prev => {
                    const newVal = Math.max(0, prev - 1);
                    localStorage.setItem('global_learning_countdown', newVal.toString());
                    return newVal;
                });

                // 2. Decrement Session Timer
                const storedKey = `lesson_timer_${activeModuleId}`;
                setTimeLeft(prev => {
                    const newVal = prev - 1;
                    localStorage.setItem(storedKey, newVal.toString());

                    if (newVal <= 0) {
                        if (timerRef.current) clearInterval(timerRef.current);
                        handleLessonPass(activeModuleId);
                        
                        // Inject Lesson Passed Message
                        if (!hasShownPassMessageRef.current) {
                            hasShownPassMessageRef.current = true;
                            setMessages(prev => [...prev, {
                                id: `sys_pass_${Date.now()}`,
                                role: 'model',
                                textIndonesian: "🎉 Selamat! Waktu 30 menit sudah habis. Pelajaran ini telah terbuka (Unlocked).",
                                textChinese: "恭喜！30分钟已到，本课已解锁。您可以继续聊天巩固(Lanjut ngobrol)，也可以退出或重修。",
                                vocabulary: []
                            }]);
                        }
                        
                        return 0;
                    }
                    return newVal;
                });
            }, 1000);
        }
    }

    return () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };
  }, [activeModuleId, lessonProgress, isReviewMode, hasStartedLearning]);

  // --- 3. Check Module Status on Mount ---
  useEffect(() => {
    checkAllModulesStatus();
  }, []);

  // --- 4. Initialize or Load Session Logic ---
  useEffect(() => {
    if (activeModule) {
        const loadBasicInfo = async () => {
            const newBasicMap: Record<string, BasicSearchResult> = {};
            await Promise.all(activeModule.words.map(async (word) => {
                try {
                    const result = await searchBasicVocabulary(apiKey, word);
                    newBasicMap[word] = result;
                } catch (e) {
                    console.warn(`Failed to fetch basic info for ${word}`);
                }
            }));
            setBasicInfoMap(newBasicMap);
        };
        loadBasicInfo();

        const storageKey = `sl_session_${activeModule.id}`;
        const savedSession = localStorage.getItem(storageKey);
        
        if (savedSession) {
            try {
                const parsed = JSON.parse(savedSession);
                setMessages(parsed.messages || []);
                setIsSessionEnded(parsed.isSessionEnded || false);
                setLessonPhase(parsed.lessonPhase || 'AI_CHAT'); 
                setIsReviewMode(!!parsed.isReviewMode);
                const script = getFixedLessonContent(activeModule.id);
                setFixedScript(script);
                setFixedStepIndex(parsed.fixedStepIndex || 0);
                setIsSessionActive(true);
            } catch (e) {
                initTutorSession(activeModule.id);
            }
        } else {
            initTutorSession(activeModule.id);
        }

    } else {
        setMessages([]);
        setIsSessionActive(false);
        setIsSessionEnded(false);
        setIsReviewMode(false);
        setReviewQueue([]);
        setReviewIndex(0);
        setReRecordId(null);
        setShowRefreshMenu(false);
        setFixedScript(null);
        setLessonPhase('FIXED_INTRO');
        setFixedStepIndex(0);
        setPendingPart2Start(false); 
        cancelTTS();
        if (currentAudioRef.current) {
            currentAudioRef.current.pause();
            currentAudioRef.current = null;
        }
        setPlayingId(null);
        if (!initialShowCoreWords) setShowCoreWords(false); 
        setExpandedIds(new Set());
        setExpandedAnswerIds(new Set());
        hasShownPassMessageRef.current = false;
    }
  }, [activeModuleId]);

  // --- 5. Persistence Effect ---
  useEffect(() => {
      if (activeModuleId && messages.length > 0) {
          const storageKey = `sl_session_${activeModuleId}`;
          localStorage.setItem(storageKey, JSON.stringify({
              messages: messages.map(m => ({ ...m, audioUrlIndonesian: undefined })), 
              isSessionEnded,
              lessonPhase,
              fixedStepIndex,
              isReviewMode 
          }));
      }
      
      if (activeModuleId && isSessionEnded) {
          handleLessonPass(activeModuleId);
      }
  }, [messages, isSessionEnded, activeModuleId, lessonPhase, fixedStepIndex, isReviewMode]);

  // --- 6. API Status Listener ---
  useEffect(() => {
      const unsubscribe = subscribeToApiStatus(() => {
          const status = getApiStatus();
          if (status.enabled && pendingPart2Start && activeModuleId) {
              startPart2Chat();
          }
      });
      return unsubscribe;
  }, [pendingPart2Start, activeModuleId]);

  // Scroll to bottom
  useEffect(() => {
    if (activeModuleId && messages.length > 0 && !reRecordId) {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeModuleId, reRecordId, expandedIds, expandedAnswerIds, isProcessing]); 

  const checkAllModulesStatus = async () => {
    const status: Record<string, 'ready' | 'missing' | 'checking'> = {};
    for (const mod of LEARNING_MODULES) {
        status[mod.id] = 'checking';
    }
    setModuleStatus(status);

    for (const mod of LEARNING_MODULES) {
        const missing = await checkMissingCards(mod.words);
        setModuleStatus(prev => ({
            ...prev,
            [mod.id]: missing.length === 0 ? 'ready' : 'missing'
        }));
    }
  };

  const isModuleLocked = (index: number): boolean => {
    if (index < 4) return false;
    const previousModules = LEARNING_MODULES.slice(0, index);
    const passedCount = previousModules.reduce((acc, m) => {
        return acc + (lessonProgress[m.id] ? 1 : 0);
    }, 0);
    const totalPrevious = previousModules.length;
    const passRatio = passedCount / totalPrevious;
    return passRatio <= 0.49;
  };

  const handleRefreshOption = (type: 'REVIEW' | 'NEW') => {
      setShowRefreshMenu(false);
      setReRecordId(null);
      if (!activeModule) return;

      if (type === 'NEW') {
          localStorage.removeItem(`sl_session_${activeModule.id}`);
          localStorage.removeItem(`lesson_timer_${activeModule.id}`);
          setMessages([]);
          setIsReviewMode(false);
          setReviewQueue([]);
          setPendingPart2Start(false);
          hasShownPassMessageRef.current = false;
          setHasStartedLearning(false); // Reset timer
          initTutorSession(activeModule.id);
      } else {
          // Keep review mode logic as is
          const storageKey = `sl_session_${activeModule.id}`;
          const saved = localStorage.getItem(storageKey);
          if (saved) {
              const parsed = JSON.parse(saved);
              const originalMessages: ChatMessage[] = parsed.messages || [];
              const aiMessages = originalMessages.filter(m => m.role === 'model' && !m.id.startsWith('sys_pass_'));
              if (aiMessages.length === 0) {
                  alert("暂无有效的复习内容，请先学习。");
                  return;
              }
              setReviewQueue(aiMessages);
              setIsReviewMode(true);
              setIsSessionEnded(false);
              setMessages([]);
              
              const wasAiStarter = originalMessages.length > 0 && originalMessages[0].role === 'model';
              if (wasAiStarter) {
                  const firstMsg = aiMessages[0];
                  setMessages([firstMsg]);
                  setReviewIndex(1);
                  setTimeout(() => playTTS(firstMsg.textIndonesian, 'MODEL', firstMsg.id), 500);
              } else {
                  setReviewIndex(0);
              }
          } else {
              alert("暂无缓存记录，为您开始新课程。");
              initTutorSession(activeModule.id);
          }
      }
  };

  // --- TUTOR LOGIC (TWO PARTS) ---

  const initTutorSession = (moduleId: string) => {
      // 1. Load Fixed Content
      const script = getFixedLessonContent(moduleId);
      setFixedScript(script);
      setLessonPhase('FIXED_INTRO');
      setFixedStepIndex(0);
      setIsSessionEnded(false);
      setIsSessionActive(true);

      // 2. Generate Intro Message (Part 1 Start)
      const introMsg: ChatMessage = {
          id: 'part1_intro',
          role: 'model',
          textIndonesian: script.intro.id,
          textChinese: script.intro.cn,
          suggestedAnswerIndonesian: "Siap.",
          suggestedAnswerChinese: "准备好了。",
          vocabulary: [] 
      };
      
      setMessages([introMsg]);
      setTimeout(() => playTTS(script.intro.id, 'MODEL', 'part1_intro'), 500);
  };

  const advanceFixedLesson = () => {
      if (!fixedScript) return;

      // 1. INTRO -> VOCAB BATCH 1
      if (lessonPhase === 'FIXED_INTRO') {
          setLessonPhase('FIXED_VOCAB');
          setFixedStepIndex(0); // Start with first batch
          sendFixedVocabMessage(0);
          return;
      }

      // 2. VOCAB BATCHES
      if (lessonPhase === 'FIXED_VOCAB') {
          const nextIndex = fixedStepIndex + 1;
          if (nextIndex < fixedScript.vocabBatches.length) {
              setFixedStepIndex(nextIndex);
              sendFixedVocabMessage(nextIndex);
          } else {
              // Done with Vocab, move to Sentences
              setLessonPhase('FIXED_SENTENCE');
              setFixedStepIndex(0);
              sendFixedSentenceMessage(0);
          }
          return;
      }

      // 3. SENTENCES
      if (lessonPhase === 'FIXED_SENTENCE') {
          const nextIndex = fixedStepIndex + 1;
          if (nextIndex < fixedScript.sentences.length) {
              setFixedStepIndex(nextIndex);
              sendFixedSentenceMessage(nextIndex);
          } else {
              // Done with Sentences, move to Transition/Part 2
              startPart2Chat();
          }
          return;
      }
  };

  const sendFixedVocabMessage = (batchIndex: number) => {
      if (!fixedScript) return;
      const batch = fixedScript.vocabBatches[batchIndex];
      const wordsStr = batch.words.join(', ');
      
      const wordsWithMeaning = batch.words.map(w => {
          const info = basicInfoMap[w];
          return `${w} ${info?.chinese || ''}`;
      }).join('，');
      
      const msg: ChatMessage = {
          id: `fixed_vocab_${batchIndex}`,
          role: 'model',
          textIndonesian: `Ikuti saya: ${wordsStr}`,
          textChinese: `跟我读：${wordsWithMeaning}`, 
          critique: `学习单词 (Part 1)`, 
          vocabulary: batch.words.map(w => ({ word: w, meaning: '...', isFocus: true })) 
      };
      
      setIsProcessing(true);
      setTimeout(() => {
          setMessages(prev => [...prev, msg]);
          playTTS(wordsStr, 'MODEL', msg.id);
          setIsProcessing(false);
      }, 600); 
  };

  const sendFixedSentenceMessage = (sentIndex: number) => {
      if (!fixedScript) return;
      const sent = fixedScript.sentences[sentIndex];
      
      const msg: ChatMessage = {
          id: `fixed_sent_${sentIndex}`,
          role: 'model',
          textIndonesian: sent.id,
          textChinese: sent.cn,
          critique: `口语造句练习 (Part 1)`,
      };

      setIsProcessing(true);
      setTimeout(() => {
          setMessages(prev => [...prev, msg]);
          playTTS(sent.id, 'MODEL', msg.id);
          setIsProcessing(false);
      }, 600);
  };

  const startPart2Chat = async () => {
      setLessonPhase('AI_CHAT');
      setIsProcessing(true);
      setPendingPart2Start(false); 
      
      setTimeout(() => {
          chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      try {
          const response = await startTutorSession(
              apiKey, 
              activeModule!.id, 
              activeModule!.words, 
              settings.userGender
          );

          const msg: ChatMessage = {
              id: `part2_start_${Date.now()}`,
              role: 'model',
              textIndonesian: response.replyIndonesian,
              textChinese: response.replyChinese,
              suggestedAnswerIndonesian: response.suggestedAnswerIndonesian,
              suggestedAnswerChinese: response.suggestedAnswerChinese,
              alternativeAnswers: response.alternativeAnswers,
              vocabulary: response.vocabulary,
              critique: response.critique
          };

          setMessages(prev => [...prev, msg]);
          setTimeout(() => playTTS(response.replyIndonesian, 'MODEL', msg.id), 500);

      } catch (e: any) {
          if (onApiError && onApiError(e)) {
              setPendingPart2Start(true);
          } else {
              console.error("Failed to start Part 2", e);
              alert("进入对话模式失败");
          }
      } finally {
          setIsProcessing(false);
      }
  };

  const handleRecordingComplete = async (blob: Blob) => {
    lastActivityTimeRef.current = Date.now();
    setIsTimerPaused(false);
    
    if (!hasStartedLearning) {
        setHasStartedLearning(true);
    }

    if (!activeModule || isProcessing || (isSessionEnded && !reRecordId)) return;
    
    if (isReviewMode) {
        const audioUrl = URL.createObjectURL(blob);
        if (reRecordId) {
            setMessages(prev => prev.map(m => m.id === reRecordId ? { ...m, audioUrlIndonesian: audioUrl } : m));
            setReRecordId(null);
            setIsRecordingSpecific(false);
            return;
        }
        const userMsgId = `user_rev_${Date.now()}`;
        setMessages(prev => [...prev, { id: userMsgId, role: 'user', textIndonesian: 'Review Audio', textChinese: '', audioUrlIndonesian: audioUrl }]);
        if (reviewIndex < reviewQueue.length) {
             const nextAiMsg = reviewQueue[reviewIndex];
             setIsProcessing(true);
             setTimeout(() => {
                 setMessages(prev => [...prev, nextAiMsg]);
                 playTTS(nextAiMsg.textIndonesian, 'MODEL', nextAiMsg.id);
                 setIsProcessing(false);
             }, 800);
             setReviewIndex(prev => prev + 1);
        }
        return;
    }

    const audioUrl = URL.createObjectURL(blob);
    
    // RE-RECORDING IN LESSON (Updated: NO API CALL)
    if (reRecordId) {
        setMessages(prev => prev.map(m => 
            m.id === reRecordId 
            ? { 
                ...m, 
                audioUrlIndonesian: audioUrl,
              } 
            : m
        ));
        
        setReRecordId(null); 
        setIsRecordingSpecific(false);
        return;
    }

    const userMsgId = `user_${Date.now()}`;

    // PART 1 LOGIC
    if (lessonPhase !== 'AI_CHAT') {
        const userMsg: ChatMessage = {
            id: userMsgId,
            role: 'user',
            textIndonesian: "🎤 (Latihan)",
            textChinese: "跟读练习",
            audioUrlIndonesian: audioUrl
        };
        setMessages(prev => [...prev, userMsg]);
        setTimeout(() => {
            advanceFixedLesson();
        }, 800);
        return;
    }

    // PART 2 LOGIC
    setIsProcessing(true);
    setMessages(prev => [...prev, {
        id: userMsgId,
        role: 'user',
        textIndonesian: '...',
        textChinese: '',
        audioUrlIndonesian: audioUrl
    }]);

    const history = messages.filter(m => m.id !== 'loading' && !m.id.startsWith('sys_')).slice(-6).map(m => ({
        role: m.role,
        text: m.role === 'user' ? (m.textIndonesian || m.textChinese) : m.textIndonesian
    }));

    try {
        const response = await processTutorTurn(
            apiKey, 
            blob, 
            activeModule.id,
            activeModule.words, 
            history,
            settings.userGender
        );

        setMessages(prev => prev.map(m => 
            m.id === userMsgId ? { 
                ...m, 
                textIndonesian: response.transcription,
                textChinese: response.transcriptionTranslation || '', 
                pronunciationAnalysis: response.pronunciationAnalysis 
            } : m
        ));

        const modelMsgId = `model_${Date.now()}`;
        const modelMsg: ChatMessage = {
            id: modelMsgId,
            role: 'model',
            textIndonesian: response.replyIndonesian,
            textChinese: response.replyChinese,
            suggestedAnswerIndonesian: response.suggestedAnswerIndonesian,
            suggestedAnswerChinese: response.suggestedAnswerChinese,
            alternativeAnswers: response.alternativeAnswers,
            vocabulary: response.vocabulary,
            critique: response.critique
        };

        setMessages(prev => [...prev, modelMsg]);
        setTimeout(() => playTTS(response.replyIndonesian, 'MODEL', modelMsgId), 500);

        if (response.sessionEnded) {
            setIsSessionEnded(true);
        }

    } catch (e: any) {
        if (onApiError && onApiError(e)) return;
        console.error("Tutor turn failed", e);
        setMessages(prev => prev.filter(m => m.id !== userMsgId));
        alert("对话失败，请重试");
    } finally {
        setIsProcessing(false);
    }
  };

  const playTTS = async (text: string, type: 'MODEL' | 'USER', contextId: string, audioBlobUrl?: string) => {
    let uniqueId = contextId;
    if (type === 'MODEL' && contextId.includes('_sugg')) {
       // Allow distinct playing of suggestions
    }

    if (playingId === uniqueId) {
        if (currentAudioRef.current) {
            currentAudioRef.current.pause();
            currentAudioRef.current = null;
        }
        cancelTTS();
        setPlayingId(null);
        return;
    }
    if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
    }
    cancelTTS();
    setPlayingId(uniqueId);
    
    if (audioBlobUrl) {
        const audio = new Audio(audioBlobUrl);
        currentAudioRef.current = audio;
        audio.onended = () => { setPlayingId(null); currentAudioRef.current = null; };
        audio.onerror = () => { playNativeTTS(text, settings.speed, undefined, () => setPlayingId(null), type === 'MODEL' ? 'FEMALE' : settings.userGender); };
        audio.play();
    } else {
        const gender = type === 'MODEL' ? 'FEMALE' : settings.userGender;
        playNativeTTS(text, settings.speed, undefined, () => setPlayingId(null), gender);
    }
  };

  const handleReRecordClick = (msgId: string) => {
      if (isRecordingSpecific && reRecordId === msgId) {
          if (audioRecorderRef.current) {
              audioRecorderRef.current.stopRecording();
          }
      } else {
          setReRecordId(msgId);
          setIsRecordingSpecific(true);
          setTimeout(() => {
              if (audioRecorderRef.current) {
                  audioRecorderRef.current.startRecording();
              }
          }, 0);
      }
  };

  const renderCoreWordsModal = () => {
    if (!showCoreWords || !activeModule) return null;

    return (
      <div 
        className="absolute inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => setShowCoreWords(false)} 
      >
        <div 
            className="bg-slate-50 w-full shadow-2xl max-h-[85vh] h-auto flex flex-col animate-in slide-in-from-bottom duration-300 rounded-t-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()} 
        >
            <div 
                className="p-4 border-b border-slate-200 flex justify-center items-center bg-white cursor-pointer shrink-0"
                onClick={() => setShowCoreWords(false)}
            >
                <div className="flex items-center gap-2">
                    <Star size={20} className="text-amber-500 fill-amber-500" />
                    <h3 className="font-bold text-slate-800 text-lg">本课重点 (Kosakata Inti)</h3>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 bg-slate-50">
                {activeModule.words.map((word, idx) => {
                    const basicInfo = basicInfoMap[word];
                    return (
                        <div key={idx} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden transition-all mb-2">
                            <div 
                                className="p-3 bg-gradient-to-r from-indigo-50/50 to-white flex justify-between items-center cursor-pointer hover:bg-indigo-50"
                                onClick={() => {
                                    if (onOpenWordDetail) onOpenWordDetail(word);
                                }}
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <h3 className="text-base font-black text-indigo-700 truncate min-w-[30%]">
                                        {word}
                                    </h3>
                                    <p className="text-sm font-medium text-slate-600 truncate flex-1">
                                        {basicInfo?.chinese || '...'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            playNativeTTS(word, settings.speed);
                                        }}
                                        className="p-1.5 rounded-full text-indigo-400 hover:bg-indigo-100 hover:text-indigo-600 transition-colors"
                                    >
                                        <Volume2 size={16} />
                                    </button>
                                    <ChevronRight size={16} className="text-slate-300" />
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div className="h-4"></div>
            </div>
        </div>
      </div>
    );
  };

  const handleLetterClick = (pronounce: string) => {
      // Pause video if playing
      if (alphabetVideoRef.current) {
          alphabetVideoRef.current.pause();
      }
      playNativeTTS(pronounce, 1.0, undefined, undefined, settings.gender, 'id');
  };

  const onCardClick = (item: any) => {
      handleLetterClick(item.pronounce);
      
      // Trigger Shadow Animation
      setActiveShadowCard(item.word);
      setTimeout(() => {
          setActiveShadowCard(null);
      }, 50);
  };

  const handleIconClick = (e: React.MouseEvent, word: string) => {
      e.stopPropagation(); // Prevent button click
      // Pause video if playing
      if (alphabetVideoRef.current) {
          alphabetVideoRef.current.pause();
      }
      
      // Play Word
      playNativeTTS(word, 1.0, undefined, undefined, settings.gender, 'id');
      
      // Animation
      setPoppingIcon(word);
      setTimeout(() => setPoppingIcon(null), 700); // Scale up and down
  };

  const renderAlphabetGridView = () => (
      <div className="flex flex-col h-full bg-slate-50 relative">
          <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center sticky top-0 shrink-0">
              <button 
                  onClick={() => setViewMode('DASHBOARD')}
                  className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                  <ArrowLeft className="w-6 h-6 text-slate-500" />
              </button>
              <h2 className="text-lg font-bold text-slate-800">字母表 (Alfabet)</h2>
              <div className="w-10"></div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
              {/* VIDEO CTA CARD REMOVED */}

              {/* GRID */}
              <div className="grid grid-cols-3 gap-3 pb-8">
                  {/* NEW PLAY BUTTON ITEM - Replaces separate CTA card and takes first position */}
                  {/* RE-STYLED TO MATCH LETTER CARDS */}
                  <button
                      onClick={() => setViewMode('ALPHABET_VIDEO')}
                      className="bg-white hover:bg-slate-50 active:scale-90 transition-all duration-100 rounded-xl p-2 flex flex-col items-center justify-between aspect-square border-2 border-indigo-100 shadow-sm active:shadow-none relative group"
                  >
                        {/* Fake Letter Background */}
                        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                            <div className="absolute -right-2 -bottom-4 text-7xl font-black opacity-5 select-none text-indigo-600">
                                ♫
                            </div>
                        </div>
                        
                        <div className="relative z-10 flex flex-col items-center w-full h-full justify-between">
                            <div className="flex items-center justify-between w-full">
                                <div className="text-xl font-black text-indigo-600">
                                    Lagu
                                </div>
                                <span className="text-[10px] text-slate-400 font-medium">Video</span>
                            </div>
                            
                            <div className="text-4xl text-indigo-500 filter drop-shadow-sm group-hover:scale-110 transition-transform">
                                <PlayCircle size={40} fill="currentColor" className="text-white" />
                            </div>
                            
                            <div className="text-center w-full">
                                <div className="text-xs font-bold text-slate-800 leading-tight truncate px-1">字母歌</div>
                                <div className="text-[9px] text-slate-400 mt-0.5 scale-90">Bernyanyi</div>
                            </div>
                        </div>
                  </button>

                  {ALPHABET_DATA.map((item, idx) => {
                      const theme = ALPHABET_THEMES[idx % ALPHABET_THEMES.length];
                      const isShadowActive = activeShadowCard === item.word;
                      const isPopping = poppingIcon === item.word;
                      
                      return (
                      <button 
                          key={idx}
                          onClick={() => onCardClick(item)}
                          className={`
                              bg-white rounded-xl p-2 flex flex-col items-center justify-between aspect-square border-2 relative group
                              ${theme.border}
                              ${isShadowActive 
                                  ? 'shadow-[0_0_25px_rgba(0,0,0,0.15)] scale-[1.02] duration-0 z-50' // High z-index on click
                                  : isPopping 
                                    ? 'z-50' // High z-index on pop
                                    : 'shadow-sm hover:bg-slate-50 active:scale-95 duration-1000 z-0' // Low z-index otherwise
                              }
                              transition-all ease-out
                          `}
                      >
                          {/* Letter Background Faint - MOVED TO CONTAINER TO CLIP OVERFLOW */}
                          <div className={`absolute inset-0 rounded-xl overflow-hidden pointer-events-none`}>
                              <div className={`absolute -right-2 -bottom-4 text-7xl font-black opacity-5 select-none ${theme.text}`}>
                                  {item.letter}
                              </div>
                          </div>

                          <div className="relative z-10 flex flex-col items-center w-full h-full justify-between">
                              <div className="flex items-center justify-between w-full">
                                  <div className={`text-4xl font-black bg-clip-text text-transparent bg-gradient-to-br ${theme.gradient}`}>
                                      {item.letter}
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-medium">/{item.pronounce}/</span>
                              </div>
                              
                              <div 
                                  onClick={(e) => handleIconClick(e, item.word)}
                                  className={`
                                      text-4xl filter drop-shadow-sm cursor-pointer select-none 
                                      origin-bottom transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] 
                                      ${isPopping ? 'scale-[2.5]' : 'group-hover:scale-110'}
                                  `}
                              >
                                  {item.icon}
                              </div>
                              
                              <div className="text-center w-full">
                                  <div className="text-xs font-bold text-slate-800 leading-tight truncate px-1">{item.word}</div>
                                  <div className="text-[9px] text-slate-400 mt-0.5 scale-90">{item.meaning}</div>
                              </div>
                          </div>
                      </button>
                  )})}
              </div>
          </div>
      </div>
  );

  const renderAlphabetVideoView = () => (
      <div className="fixed inset-0 z-[60] bg-black flex flex-col justify-center items-center">
          <button 
              onClick={() => setViewMode('ALPHABET_GRID')}
              className="absolute top-4 left-4 p-2 bg-white/20 rounded-full text-white hover:bg-white/30 transition-colors z-50 backdrop-blur-md"
          >
              <X size={24} />
          </button>
          
          <video 
              ref={alphabetVideoRef}
              src="https://github.com/qsking2007a/20251202/raw/d4151036dec426e330be19eb95a39b1a18b9e73c/alphabet_song.mp4" 
              controls 
              className="w-full max-h-screen"
              playsInline
              autoPlay
          />
      </div>
  );

  if (viewMode === 'ALPHABET_GRID') {
      return renderAlphabetGridView();
  }

  if (viewMode === 'ALPHABET_VIDEO') {
      return renderAlphabetVideoView();
  }

  // --- RENDER DASHBOARD (When no active module) ---
  if (!activeModule) {
      return (
        <div className="flex flex-col h-full bg-slate-50 relative">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex items-center sticky top-0">
                <button onClick={onBack} className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft className="w-6 h-6 text-slate-500" />
                </button>
                <div className="ml-2">
                    <h2 className="text-xl font-bold text-slate-800">学会印尼语 (Kuasai Bahasa)</h2>
                    <p className="text-xs text-slate-400">88天挑战 (Tantangan 88 Hari)</p>
                </div>
            </div>

            {/* FIXED 176H TIMER ICON - ADDED HERE */}
            <div className="absolute top-[4.5rem] right-4 z-30 pointer-events-none fixed">
                <div className="bg-white rounded-xl shadow-xl shadow-orange-100 border border-orange-100 p-2 flex items-center gap-2">
                    <div className="bg-orange-100 p-1.5 rounded-lg text-orange-500">
                        <Hourglass size={16} />
                    </div>
                    <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase leading-none">Challenge</div>
                        <div className="text-sm font-black text-slate-800 font-mono leading-none mt-0.5">
                            {Math.floor(globalTimeLeft / 3600)}h
                        </div>
                    </div>
                </div>
            </div>

            {/* Dashboard Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
                
                {/* 1. HERO: Big Timer & Motivation (Redesigned) */}
                <div className="w-full bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl p-6 text-white shadow-xl shadow-orange-200 relative overflow-hidden">
                    {/* Decorative Elements */}
                    <div className="absolute top-0 right-0 p-16 bg-white opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                    <div className="absolute bottom-0 left-0 p-12 bg-black opacity-5 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>

                    <div className="relative z-10 text-center flex flex-col items-center">
                        <div className="flex items-center gap-2 opacity-80 mb-2">
                            <Hourglass size={16} className="animate-pulse" />
                            <span className="text-xs font-bold tracking-widest uppercase">倒计时 (Sisa Waktu)</span>
                        </div>
                        
                        {/* THE BIG CLOCK */}
                        <div className="text-6xl font-black tracking-tighter mb-4 font-mono drop-shadow-sm">
                            {formatGlobalTime(globalTimeLeft)}
                        </div>

                        {/* Motivational Quote */}
                        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 w-full border border-white/20">
                            <div className="flex items-start gap-2 justify-center">
                                <Sparkles size={14} className="mt-1 shrink-0 text-yellow-200" />
                                <span className="text-sm font-bold leading-relaxed">
                                    {currentQuote}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Secondary Stats (Weakened/Smaller) */}
                <div className="flex gap-3">
                    <div className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-1">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">进度</div>
                        <div className="text-lg font-black text-slate-700">{passedModulesCount}/25</div>
                    </div>
                    <div className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-1">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">解锁</div>
                        <div className="text-lg font-black text-slate-700">Ch. {currentLevel}</div>
                    </div>
                    <div className="flex-1 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-1">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">状态</div>
                        <div className="text-lg font-black text-emerald-500">Active</div>
                    </div>
                </div>

                {/* 3. Alphabet Song Card (Renamed to 'Alphabet Learning') */}
                <div 
                    onClick={() => setViewMode('ALPHABET_GRID')}
                    className="bg-indigo-600 rounded-2xl p-4 shadow-lg shadow-indigo-200 relative overflow-hidden group cursor-pointer"
                >
                    <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-black/20 to-transparent"></div>
                    <div className="relative z-10 flex items-center justify-between">
                        <div className="text-white">
                            <div className="flex items-center gap-2 mb-1">
                                <Music size={18} className="text-pink-300" />
                                <span className="text-xs font-bold opacity-80 uppercase tracking-wider">发音入门</span>
                            </div>
                            <h3 className="text-xl font-black">字母学习 (Belajar Alfabet)</h3>
                            <p className="text-xs text-indigo-200 mt-1">包含：字母表与发音歌</p>
                        </div>
                        <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm group-hover:scale-110 transition-transform">
                            <Play size={24} className="text-white fill-white ml-1" />
                        </div>
                    </div>
                </div>

                {/* 4. Chapters List (1-25) */}
                <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 px-1">
                        <div className="w-1 h-4 bg-slate-900 rounded-full"></div>
                        <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">课程列表 (Daftar Pelajaran)</h3>
                    </div>

                    {CHAPTERS.map((chapter, cIdx) => {
                        const isExpanded = expandedChapterIndex === cIdx;
                        const chapterModules = LEARNING_MODULES.slice(chapter.startIndex, chapter.endIndex);
                        const passedCount = chapterModules.reduce((acc, m) => acc + (lessonProgress[m.id] ? 1 : 0), 0);
                        const total = chapterModules.length;
                        const progress = Math.round((passedCount / total) * 100);

                        return (
                            <div key={cIdx} className={`bg-white rounded-2xl border transition-all duration-300 overflow-hidden ${isExpanded ? `ring-2 ${chapter.ringColor} border-transparent shadow-md` : 'border-slate-100 shadow-sm'}`}>
                                <button 
                                    onClick={() => toggleChapter(cIdx)}
                                    className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors"
                                >
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 bg-gradient-to-br ${chapter.color} text-white shadow-sm`}>
                                        {chapter.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-bold text-slate-800 truncate">{chapter.title}</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div className={`h-full rounded-full bg-gradient-to-r ${chapter.color}`} style={{ width: `${progress}%` }} />
                                            </div>
                                            <span className="text-xs font-bold text-slate-400 w-8 text-right">{progress}%</span>
                                        </div>
                                    </div>
                                    <ChevronDown size={20} className={`text-slate-300 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                </button>

                                {isExpanded && (
                                    <div className="border-t border-slate-50 bg-slate-50/50 p-4 space-y-3 animate-in slide-in-from-top-2">
                                        {chapterModules.map((module, mIdx) => {
                                            const globalIndex = chapter.startIndex + mIdx;
                                            const isLocked = isModuleLocked(globalIndex);
                                            const isPassed = lessonProgress[module.id];
                                            const theme = LESSON_THEMES[globalIndex % LESSON_THEMES.length];
                                            
                                            return (
                                                <button
                                                    key={module.id}
                                                    onClick={() => !isLocked && setActiveModuleId(module.id)}
                                                    disabled={isLocked}
                                                    className={`
                                                        w-full relative overflow-hidden bg-white rounded-2xl p-4 border transition-all duration-300 group
                                                        ${isLocked 
                                                            ? 'border-slate-100 opacity-60 cursor-not-allowed grayscale' 
                                                            : `border-slate-100 hover:border-transparent hover:shadow-lg ${theme.border} hover:-translate-y-1`
                                                        }
                                                    `}
                                                >
                                                    {!isLocked && (
                                                        <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-0 group-hover:opacity-10 bg-gradient-to-br ${theme.gradient} transition-opacity duration-500 group-hover:scale-150`} />
                                                    )}

                                                    <div className="flex items-start gap-4 relative z-10">
                                                        <div className={`
                                                            w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-sm
                                                            ${isLocked ? 'bg-slate-200 text-slate-400' : `bg-gradient-to-br ${theme.gradient} text-white shadow-${theme.id}-200`}
                                                        `}>
                                                            <span className="text-[9px] font-bold opacity-80 leading-none mb-0.5 tracking-wider">LESSON</span>
                                                            <span className="text-2xl font-black leading-none">{globalIndex + 1}</span>
                                                        </div>

                                                        <div className="flex-1 min-w-0 text-left pt-0.5">
                                                            <div className={`font-bold text-base mb-2 leading-tight ${isLocked ? 'text-slate-400' : 'text-slate-800'}`}>
                                                                {module.title}
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${isLocked ? 'bg-slate-50 text-slate-400 border-slate-200' : `${theme.lightBg} ${theme.text} border-transparent`}`}>
                                                                    <Clock size={10} /> {module.dayCount} Days
                                                                </span>
                                                                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${isLocked ? 'bg-slate-50 text-slate-400 border-slate-200' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                                                                    <BookOpen size={10} /> {module.words.length} Words
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-col items-end justify-center gap-1 z-20">
                                                            {isLocked ? (
                                                                <div className="flex items-center gap-1 text-slate-300">
                                                                    <Lock size={16} />
                                                                    <span className="text-[10px] font-bold">Locked</span>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    onClick={(e) => toggleLessonPass(module.id, e)}
                                                                    className={`
                                                                        px-2.5 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 transition-all shadow-sm
                                                                        ${isPassed 
                                                                            ? `bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-100` 
                                                                            : `bg-slate-50 text-slate-400 border border-slate-200 hover:bg-slate-100 hover:text-slate-500`}
                                                                    `}
                                                                >
                                                                    <div className={`w-2 h-2 rounded-full ${isPassed ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                                                    {isPassed ? '已通过' : '未通过'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                
                <div className="h-10"></div>
            </div>
        </div>
      );
  }

  // --- RENDER LESSON VIEW (Active Module Logic) ---
  return (
        <div className="flex flex-col h-full bg-slate-50 relative">
            <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center sticky top-0">
                <button onClick={() => setActiveModuleId(null)} className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft className="w-6 h-6 text-slate-500" />
                </button>
                <div className="flex flex-col items-center">
                    <h2 className="font-bold text-slate-800">{activeModule.title}</h2>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                        {lessonPhase !== 'AI_CHAT' ? (
                            <span className="flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                                <BookOpen size={10}/> 
                                Part 1: 教学
                                {fixedScript && lessonPhase === 'FIXED_SENTENCE' && <span className="opacity-70 ml-1">({fixedStepIndex + 1}/{fixedScript.sentences.length})</span>}
                            </span>
                        ) : (
                            <span className="flex items-center gap-1 text-pink-600 font-bold bg-pink-50 px-2 py-0.5 rounded-full">
                                <MessageCircle size={10}/> 
                                Part 2: 对话
                            </span>
                        )}
                    </div>
                </div>
                
                <div className="flex items-center gap-2 relative">
                    <button onClick={() => setShowRefreshMenu(!showRefreshMenu)} className="p-1.5 rounded-full bg-slate-50 text-slate-400 hover:text-indigo-500 transition-colors border border-slate-100"><RotateCcw size={18} /></button>
                    
                    {/* Refresh Menu Dropdown */}
                    {showRefreshMenu && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowRefreshMenu(false)} />
                            <div className="absolute top-full right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                <div className="p-1">
                                    <button 
                                        onClick={() => handleRefreshOption('REVIEW')}
                                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 flex items-center gap-2 text-xs font-bold text-slate-600 transition-colors"
                                    >
                                        <History size={14} className="text-amber-500" />
                                        复习 (Review)
                                    </button>
                                    <button 
                                        onClick={() => handleRefreshOption('NEW')}
                                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 flex items-center gap-2 text-xs font-bold text-slate-600 transition-colors"
                                    >
                                        <RefreshCw size={14} className="text-indigo-500" />
                                        重新开始 (Mulai Baru)
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    <div className="w-10 h-10 rounded-full bg-pink-50 border border-pink-100 p-0.5 overflow-hidden" onClick={() => setIsPersonaModalOpen(true)}>
                        <img src={HONEY_PERSONA.avatarUrl} className="w-full h-full object-cover rounded-full" />
                    </div>
                </div>
            </div>
            
            {/* Timer (Hidden if Review or Passed, except when just passed) */}
            {activeModule && !lessonProgress[activeModule.id] && !isReviewMode && (
                <div className="absolute top-[4.5rem] right-4 z-30 animate-in fade-in slide-in-from-right-4 duration-500 pointer-events-none">
                    <div className="w-16 h-16 rounded-full shadow-xl flex flex-col items-center justify-center text-white bg-amber-400 shadow-amber-200 border-4 border-white">
                        <span className="text-[10px] font-medium opacity-80 uppercase">Time</span>
                        <span className="text-sm font-black font-mono">{formatTime(timeLeft)}</span>
                    </div>
                </div>
            )}

            <div className="flex-1 overflow-y-auto px-2 py-4 custom-scrollbar bg-slate-50/50">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full opacity-50">
                        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                        <p className="text-xs text-slate-400 mt-2">加载课程中...</p>
                    </div>
                )}
                {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const isRecordingThis = isRecordingSpecific && reRecordId === msg.id;

                    return (
                        <div key={msg.id} className={`flex flex-col gap-2 mb-6 ${isUser ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 fade-in duration-300`}>
                            {!isUser && (
                                <div className="flex items-center gap-2 mb-1 px-1">
                                    <span className="text-xs font-bold text-pink-400">Honey (Tutor)</span>
                                </div>
                            )}
                            <div className={`max-w-[95%] p-4 rounded-2xl relative shadow-sm ${isUser ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}`}>
                                <div className="mb-2">
                                    <div className="flex items-start gap-2">
                                        <p className="text-lg font-medium leading-relaxed">{msg.textIndonesian}</p>
                                        <button onClick={() => playTTS(msg.textIndonesian, isUser ? 'USER' : 'MODEL', msg.id, msg.audioUrlIndonesian)} className="p-1.5 rounded-full mt-0.5 shrink-0 opacity-50 hover:opacity-100">
                                            {playingId === msg.id ? <Pause size={18} /> : <Volume2 size={18} />}
                                        </button>
                                        
                                        {/* Re-record button (Always available for user in Part 2 or Review) */}
                                        {isUser && (
                                            <button 
                                                onClick={() => handleReRecordClick(msg.id)}
                                                className={`p-1.5 rounded-full mt-0.5 shrink-0 transition-all ${
                                                    isRecordingThis ? 'bg-white text-red-500 animate-pulse ring-2 ring-red-300' : 'opacity-50 hover:opacity-100 hover:bg-emerald-700'
                                                }`}
                                                title={isRecordingThis ? "点击停止录音" : "点击重录这句话"}
                                            >
                                                {isRecordingThis ? <PauseCircle size={18} fill="currentColor" /> : <Mic size={18} />}
                                            </button>
                                        )}
                                    </div>
                                    {/* Updated: Render Chinese Text with multi-line preservation */}
                                    {msg.textChinese && <p className={`text-sm mt-1 whitespace-pre-wrap ${isUser ? 'text-emerald-100' : 'text-slate-500'}`}>{msg.textChinese}</p>}
                                </div>
                                
                                {/* Pronunciation Analysis Dropdown (ONLY For User & Part 2) */}
                                {isUser && msg.pronunciationAnalysis && (
                                   <div className="mt-3 bg-emerald-700/50 rounded-lg p-2 text-sm border border-emerald-500/30">
                                      <div 
                                        onClick={() => toggleDetails(msg.id)}
                                        className="flex items-center justify-between cursor-pointer"
                                      >
                                          <div className="flex items-center gap-2">
                                              <div className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                                                  msg.pronunciationAnalysis.score >= 80 ? 'bg-emerald-400 text-emerald-900' :
                                                  msg.pronunciationAnalysis.score >= 60 ? 'bg-yellow-400 text-yellow-900' :
                                                  'bg-red-400 text-red-900'
                                              }`}>
                                                  {msg.pronunciationAnalysis.score}分
                                              </div>
                                              <span className="text-emerald-100 text-xs">发音分析</span>
                                          </div>
                                          {expandedIds.has(msg.id) ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                      </div>
                                      
                                      {expandedIds.has(msg.id) && msg.pronunciationAnalysis.details.length > 0 && (
                                          <div className="mt-2 space-y-2 pt-2 border-t border-emerald-500/30">
                                              {msg.pronunciationAnalysis.details.map((detail, idx) => (
                                                  <div key={idx} className="bg-black/10 rounded px-2 py-1">
                                                      <span className="font-bold text-white border-b border-dashed border-emerald-300">{detail.word}</span>
                                                      <span className="text-emerald-200 mx-1">→</span>
                                                      <span className="text-emerald-100">{detail.suggestion}</span>
                                                  </div>
                                              ))}
                                          </div>
                                      )}
                                   </div>
                                )}

                                {/* Model Critique (Grammar only, no pronunciation here) */}
                                {!isUser && msg.critique && (
                                    <div className="mt-2 pt-2 border-t border-slate-100">
                                        <div className="flex items-start gap-1.5 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                                            <Sparkles size={12} className="mt-0.5 shrink-0" />
                                            <span>{msg.critique}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            
                            {/* Suggested Answer & Alternatives */}
                            {!isUser && msg.suggestedAnswerIndonesian && (
                                <div className="w-full max-w-[95%] bg-white p-3 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm ml-1 group hover:border-indigo-300 transition-all">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                            <MessageCircle size={10} />
                                            建议回答 (Saran)
                                        </span>
                                        <div className="flex gap-2">
                                            {/* Toggle Alternatives */}
                                            {msg.alternativeAnswers && msg.alternativeAnswers.length > 1 && (
                                                <button 
                                                    onClick={() => toggleAnswers(msg.id)}
                                                    className="text-[10px] text-indigo-500 font-bold hover:bg-indigo-50 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                                                >
                                                    更多回答
                                                    {expandedAnswerIds.has(msg.id) ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Main Suggestion */}
                                    <div className="flex items-start gap-2">
                                        <button onClick={() => playTTS(msg.suggestedAnswerIndonesian!, 'MODEL', `${msg.id}_sugg`)} className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-500">
                                            <Volume2 size={16} />
                                        </button>
                                        <div>
                                            <p className="text-slate-800 font-medium">{msg.suggestedAnswerIndonesian}</p>
                                            {/* Updated: Render multi-line suggestion translation */}
                                            <p className="text-xs text-slate-500 mt-0.5 whitespace-pre-wrap">{msg.suggestedAnswerChinese}</p>
                                        </div>
                                    </div>

                                    {/* Expanded Alternatives */}
                                    {expandedAnswerIds.has(msg.id) && msg.alternativeAnswers && (
                                        <div className="mt-3 pt-2 border-t border-slate-100 space-y-2 animate-in slide-in-from-top-1">
                                            {msg.alternativeAnswers.map((alt, idx) => {
                                                const altKey = `${msg.id}_alt_${idx}`;
                                                return (
                                                    <div key={idx} className="flex items-start gap-2 bg-slate-50 p-2 rounded-lg">
                                                        <button 
                                                            onClick={() => playTTS(alt.textIndonesian, 'MODEL', altKey)}
                                                            className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-500"
                                                        >
                                                            <Volume2 size={14} />
                                                        </button>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-start">
                                                                <p className="text-slate-800 text-sm font-medium">{alt.textIndonesian}</p>
                                                                {alt.label && (
                                                                    <span className="text-[9px] font-bold text-slate-400 bg-white border border-slate-200 px-1 rounded ml-2 whitespace-nowrap">
                                                                        {alt.label}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] text-slate-500">{alt.textChinese}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
                {isProcessing && (
                    <div className="flex justify-start mb-4">
                        <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-slate-400">
                            <span className="text-xs">Honey sedang berpikir... (Connecting)</span>
                            <div className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-bounce" />
                            <div className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-bounce" style={{animationDelay:'150ms'}} />
                            <div className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-bounce" style={{animationDelay:'300ms'}} />
                        </div>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>

            {renderCoreWordsModal()}

            <PersonaModal 
                isOpen={isPersonaModalOpen}
                onClose={() => setIsPersonaModalOpen(false)}
                persona={HONEY_PERSONA}
            />

            <div className="flex flex-col z-20 shrink-0 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                <div className="bg-white p-2 border-t border-slate-100">
                    <AudioRecorder 
                        ref={audioRecorderRef}
                        onRecordingComplete={handleRecordingComplete}
                        isProcessing={isProcessing}
                        disabled={isRecordingSpecific} // Disable main button if recording specific line
                        size="large"
                    />
                    <p className="text-center text-xs text-slate-400 mt-2 font-medium flex items-center justify-center gap-1">
                        {reRecordId && <Mic size={12} className="text-emerald-500 animate-pulse" />}
                        {isProcessing 
                            ? 'Thinking...' 
                            : reRecordId 
                                ? '正在重录选中单句...' 
                                : lessonPhase !== 'AI_CHAT' 
                                    ? '点击录音跟读 (Latihan)' 
                                    : '点击录音对话 (Ngobrol)'}
                    </p>
                </div>
                <button 
                    onClick={() => setShowCoreWords(true)}
                    className="w-full h-8 bg-gradient-to-r from-amber-400 to-orange-400 text-white flex items-center justify-center gap-2 text-xs font-bold shadow-sm hover:brightness-110 transition-all cursor-pointer"
                >
                    <ChevronUp size={14} className="animate-bounce" />
                    查看本课重点 (Kosakata Inti)
                </button>
            </div>
        </div>
      );
};

export default StructuredLearning;