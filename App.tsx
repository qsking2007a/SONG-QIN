
import React, { useState, useEffect, useRef } from 'react';
import { Settings, ArrowLeft, Volume2, BookOpen, Mic, AlertCircle, Sparkles, Play, Pause, ChevronDown, ChevronUp, RefreshCcw, UserCircle, MessageCircle, Users, Power, Lock, Star, Maximize2, Minimize2, Copy, ArrowLeftRight, Lightbulb, Globe, History, RefreshCw, RotateCcw, Loader2, PauseCircle, Languages, X } from 'lucide-react';
import { AppScreen, ChatMessage, Scenario, UserSettings, VocabularyItem, Difficulty, VocabularyDisplay, VocabSource, Persona, Gender, CustomCategory } from './types';
import { DEFAULT_SETTINGS, SCENARIOS, LEARNING_MODULES, HONEY_PERSONA, WORD_TRANSLATIONS } from './constants';
import { isDue } from './utils/srsLogic';
import SettingsModal from './components/SettingsModal';
import ScenarioSelector from './components/ScenarioSelector';
import AudioRecorder, { AudioRecorderHandle } from './components/AudioRecorder';
import VocabularyList from './components/VocabularyList';
import TTSTool from './components/TTSTool';
import PersonaModal from './components/PersonaModal';
import CharacterPicker from './components/CharacterPicker';
import StructuredLearning from './components/StructuredLearning';
import { processUserTurn, generateInitialScenarioMessage, playNativeTTS, cancelTTS, toggleApiAccess, translateText } from './services/geminiService';
import { generateLocalPersona } from './services/localPersonaService';

// Helper to convert URL to Base64 (for offline caching)
const downloadImageAsBase64 = async (url: string): Promise<string> => {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result as string;
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.warn("Image download failed:", url, error);
        return url; // Fallback to original URL if download fails
    }
};

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>(AppScreen.HOME);
  const [currentScenario, setCurrentScenario] = useState<Scenario | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('BEGINNER');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  // Track expanded pronunciation details
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  // Track expanded suggested answers (3 variations)
  const [expandedAnswerIds, setExpandedAnswerIds] = useState<Set<string>>(new Set());

  // Saved Personas State - Initialized BEFORE currentPersona
  const [savedPersonas, setSavedPersonas] = useState<Persona[]>(() => {
    try {
        const saved = localStorage.getItem('user_personas');
        let parsed = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(parsed)) parsed = [];

        const otherPersonas = parsed.filter((p: Persona) => p.id !== HONEY_PERSONA.id);
        const existingHoney = parsed.find((p: Persona) => p.id === HONEY_PERSONA.id);
        
        let honeyToUse = HONEY_PERSONA;
        if (existingHoney && existingHoney.avatarUrl?.startsWith('data:')) {
            honeyToUse = existingHoney;
        }

        return [honeyToUse, ...otherPersonas];
    } catch { 
        return [HONEY_PERSONA]; 
    }
  });

  // Persona State - Initialize from LocalStorage or Default
  const [currentPersona, setCurrentPersona] = useState<Persona | null>(() => {
      try {
          const lastId = localStorage.getItem('last_active_persona_id');
          if (lastId) {
              const found = savedPersonas.find(p => p.id === lastId);
              if (found) return found;
          }
          // Default to first available or Honey
          return savedPersonas[0] || HONEY_PERSONA;
      } catch {
          return HONEY_PERSONA;
      }
  }); 

  const [previewPersona, setPreviewPersona] = useState<Persona | null>(null); // The persona being viewed in modal
  
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState(false);
  const [personaViewSource, setPersonaViewSource] = useState<'SETTINGS' | 'CHAT'>('CHAT'); // Track where persona modal was opened from

  const [isGeneratingPersona, setIsGeneratingPersona] = useState(false);
  const [isCharacterPickerOpen, setIsCharacterPickerOpen] = useState(false);

  // Persona History for Undo/Redo in Generator
  const [personaHistory, setPersonaHistory] = useState<Persona[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // API Lock Modal State
  const [showApiLockModal, setShowApiLockModal] = useState(false);
  
  // TTS Import Flow State
  const [pendingTTSImport, setPendingTTSImport] = useState(false);
  
  // EXTRACT TO NOTEBOOK FLOW STATE
  const [extractedVocabBuffer, setExtractedVocabBuffer] = useState<VocabularyDisplay[]>([]);

  // Scenario Vocab Modal State
  const [showScenarioVocab, setShowScenarioVocab] = useState(false);
  const [expandedVocabWord, setExpandedVocabWord] = useState<string | null>(null);

  // Refresh Menu State
  const [showRefreshMenu, setShowRefreshMenu] = useState(false);

  // Review Mode States
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<ChatMessage[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reRecordId, setReRecordId] = useState<string | null>(null);
  const [isRecordingSpecific, setIsRecordingSpecific] = useState(false); // Track if specifically recording for re-record

  // --- NAVIGATION STATE FOR LEARNING MODULE ---
  const [returnToLearningWithModal, setReturnToLearningWithModal] = useState(false);
  const [vocabSearchTerm, setVocabSearchTerm] = useState<string | undefined>(undefined);
  const [autoDeepSearch, setAutoDeepSearch] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);

  // NEW: Context Switching Lock to prevent Cross-Pollination of history
  const [isContextSwitching, setIsContextSwitching] = useState(false);

  // --- SELECTION TRANSLATION STATES ---
  const [showTranslateBtn, setShowTranslateBtn] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [translateBtnPos, setTranslateBtnPos] = useState({ top: 0, left: 0 });
  const [showTranslationModal, setShowTranslationModal] = useState(false);
  const [translationResult, setTranslationResult] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  // Audio Recorder Ref
  const audioRecorderRef = useRef<AudioRecorderHandle>(null);

  // --- HYDRATE HONEY IMAGES (Offline Cache) ---
  useEffect(() => {
    const hydrateHoney = async () => {
        const honey = savedPersonas.find(p => p.id === HONEY_PERSONA.id);
        if (!honey) return;

        let newAvatar = honey.avatarUrl;
        let newBody = honey.fullBodyUrl;
        let hasChanges = false;

        if (newAvatar && newAvatar.startsWith('http')) {
            try {
                const base64 = await downloadImageAsBase64(newAvatar);
                if (base64.startsWith('data:')) {
                    newAvatar = base64;
                    hasChanges = true;
                }
            } catch (e) { console.error("Failed to cache Honey avatar"); }
        }

        if (newBody && newBody.startsWith('http')) {
            try {
                const base64 = await downloadImageAsBase64(newBody);
                 if (base64.startsWith('data:')) {
                    newBody = base64;
                    hasChanges = true;
                }
            } catch (e) { console.error("Failed to cache Honey body"); }
        }

        if (hasChanges) {
            setSavedPersonas(prev => prev.map(p => 
                p.id === HONEY_PERSONA.id 
                ? { ...p, avatarUrl: newAvatar, fullBodyUrl: newBody }
                : p
            ));
        }
    };
    setTimeout(hydrateHoney, 1000);
  }, []); 

  // --- SELECTION LISTENER ---
  useEffect(() => {
      const handleSelectionChange = () => {
          if (screen !== AppScreen.CHAT) {
              setShowTranslateBtn(false);
              return;
          }

          const selection = window.getSelection();
          if (!selection || selection.isCollapsed) {
              setShowTranslateBtn(false);
              return;
          }

          const text = selection.toString().trim();
          if (!text) {
              setShowTranslateBtn(false);
              return;
          }

          // Check if selection is within a chat bubble
          const anchorNode = selection.anchorNode;
          const parent = anchorNode?.parentElement;
          if (!parent?.closest('.chat-text-container')) {
              setShowTranslateBtn(false);
              return;
          }

          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          
          setSelectedText(text);
          setTranslateBtnPos({
              top: rect.top - 50, // Position above text
              left: rect.left + (rect.width / 2) - 50 // Center horizontally
          });
          setShowTranslateBtn(true);
      };

      // Debounce slightly to improve performance on mobile selection drag
      let timeout: any;
      const onSelectionChange = () => {
          clearTimeout(timeout);
          timeout = setTimeout(handleSelectionChange, 200);
      };

      document.addEventListener('selectionchange', onSelectionChange);
      
      // Also listen to scroll to hide button if scrolling away
      const onScroll = () => setShowTranslateBtn(false);
      window.addEventListener('scroll', onScroll, true);

      return () => {
          document.removeEventListener('selectionchange', onSelectionChange);
          window.removeEventListener('scroll', onScroll, true);
          clearTimeout(timeout);
      };
  }, [screen]);

  const handleTranslateSelection = async () => {
      if (!selectedText) return;
      
      setShowTranslateBtn(false);
      setIsTranslating(true);
      setShowTranslationModal(true);
      setTranslationResult('');

      try {
          const result = await translateText(selectedText);
          setTranslationResult(result);
      } catch (e) {
          setTranslationResult("翻译失败，请重试");
      } finally {
          setIsTranslating(false);
          // Clear selection after triggering
          window.getSelection()?.removeAllRanges();
      }
  };

  // Initialize vocabulary from localStorage
  const [vocabList, setVocabList] = useState<VocabularyItem[]>(() => {
    try {
      const saved = localStorage.getItem('user_vocabulary');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((item: any) => item && typeof item === 'object' && item.word && typeof item.word === 'string')
            .map((item: any) => ({
                word: item.word,
                meaning: item.meaning || '',
                exampleSentence: item.exampleSentence || '',
                exampleMeaning: item.exampleMeaning || '',
                sources: Array.isArray(item.sources) ? item.sources : ['CHAT'], 
                scenarioId: item.scenarioId || undefined,
                nextReview: typeof item.nextReview === 'number' ? item.nextReview : Date.now(),
                interval: typeof item.interval === 'number' ? item.interval : 0,
                repetition: typeof item.repetition === 'number' ? item.repetition : 0,
                easeFactor: typeof item.easeFactor === 'number' ? item.easeFactor : 2.5,
                failureCount: typeof item.failureCount === 'number' ? item.failureCount : 0,
                createdAt: item.createdAt || undefined,
                isFocus: !!item.isFocus,
                customCategoryIds: Array.isArray(item.customCategoryIds) ? item.customCategoryIds : []
        }));
      }
      return [];
    } catch (e) { return []; }
  });

  // --- CUSTOM CATEGORIES STATE ---
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(() => {
      try {
          const saved = localStorage.getItem('user_custom_categories');
          return saved ? JSON.parse(saved) : [];
      } catch { return []; }
  });

  useEffect(() => {
      localStorage.setItem('user_custom_categories', JSON.stringify(customCategories));
  }, [customCategories]);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [savedTopics, setSavedTopics] = useState<string[]>([]);
  
  const [playingId, setPlayingId] = useState<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const apiKey = process.env.API_KEY || '';

  const handleApiError = (e: any) => {
      if (e.message === 'API_LOCKED' || e.code === 'API_LOCKED') {
          setShowApiLockModal(true);
          return true;
      }
      return false;
  };

  useEffect(() => {
    localStorage.setItem('user_vocabulary', JSON.stringify(vocabList));
  }, [vocabList]);

  useEffect(() => {
    localStorage.setItem('user_personas', JSON.stringify(savedPersonas));
  }, [savedPersonas]);

  // Persist Current Persona ID
  useEffect(() => {
      if (currentPersona) {
          localStorage.setItem('last_active_persona_id', currentPersona.id);
      }
  }, [currentPersona]);

  useEffect(() => {
    const saved = localStorage.getItem('custom_topics');
    if (saved) {
      try { setSavedTopics(JSON.parse(saved)); } catch (e) {}
    }
  }, []);

  const getStorageKey = (scenario: Scenario, level: Difficulty, personaId?: string) => {
    const baseId = scenario.id === 'custom' ? scenario.title : scenario.id;
    const pId = personaId || 'default_user';
    return `chat_history_${baseId}_${level}_${pId}`;
  };

  const getUniqueScenarioId = (scenario: Scenario) => scenario.id;

  useEffect(() => {
    if (isContextSwitching) return;
    // Check we have a valid persona loaded before saving to avoid writing to 'default_user'
    if (currentScenario && messages.length > 0 && currentPersona) {
      const storageKey = getStorageKey(currentScenario, difficulty, currentPersona.id);
      const historyToSave = messages
        .filter(m => m.id !== 'loading' && m.id !== 'error')
        .map(m => ({
          ...m,
          audioUrlIndonesian: undefined,
          audioUrlSuggested: undefined,
          isLoadingAudio: false
        }));

      if (historyToSave.length > 0) {
        localStorage.setItem(storageKey, JSON.stringify(historyToSave));
      }
    }
  }, [messages, currentScenario, difficulty, isContextSwitching, currentPersona]);

  const mergeVocabulary = (newItems: VocabularyDisplay[], source: VocabSource, scenarioId?: string, targetCustomCategoryId?: string) => {
    setVocabList(prev => {
      const map = new Map<string, VocabularyItem>(prev.map(i => [i.word.toLowerCase(), i]));
      const now = Date.now();

      newItems.forEach(newItem => {
        if (!newItem || !newItem.word) return;
        const key = newItem.word.toLowerCase();
        if (map.has(key)) {
          const existing = map.get(key)!;
          if (!existing.sources.includes(source)) {
            existing.sources.push(source);
          }
          if (scenarioId && (!existing.scenarioId || existing.scenarioId !== scenarioId)) {
             existing.scenarioId = scenarioId;
          }
          if (newItem.isFocus !== undefined) {
             existing.isFocus = newItem.isFocus;
          }
          if (targetCustomCategoryId) {
              const currentIds = existing.customCategoryIds || [];
              if (!currentIds.includes(targetCustomCategoryId)) {
                  existing.customCategoryIds = [...currentIds, targetCustomCategoryId];
              }
          }
        } else {
          map.set(key, {
            ...newItem,
            sources: [source],
            nextReview: now,
            interval: 0,
            repetition: 0,            
            easeFactor: 2.5,
            failureCount: 0,
            scenarioId: scenarioId, 
            createdAt: undefined,
            isFocus: newItem.isFocus || false,
            customCategoryIds: targetCustomCategoryId ? [targetCustomCategoryId] : []
          });
        }
      });
      return Array.from(map.values());
    });
  };

  useEffect(() => {
    SCENARIOS.forEach(scenario => {
        if (scenario.id === 'custom') return;
        Object.values(scenario.levels).forEach(level => {
            if (level.vocabulary) {
                mergeVocabulary(level.vocabulary, 'SCENARIO', scenario.id);
            }
        });
    });

    LEARNING_MODULES.forEach(module => {
        const moduleVocab: VocabularyDisplay[] = module.words.map(w => ({
            word: w,
            meaning: WORD_TRANSLATIONS[w] || `[课程] ${module.title}`, 
            exampleSentence: '',
            exampleMeaning: ''
        }));
        mergeVocabulary(moduleVocab, 'LEARNING');
    });
  }, []);

  const dueCount = vocabList.filter(i => i && isDue(i)).length;

  useEffect(() => {
    if (screen === AppScreen.CHAT) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, screen, expandedIds, expandedAnswerIds, isProcessing]); 

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      cancelTTS();
    };
  }, [screen]);

  const handleSaveVocabFromTTS = (newItems: VocabularyDisplay[]) => {
      mergeVocabulary(newItems, 'TTS');
  };

  const handleDeleteVocab = (word: string) => {
     setVocabList(prev => prev.filter(item => item.word !== word));
  };

  const handleClearCategory = (categoryId: string) => {
      setVocabList(prev => {
          let updatedList = [...prev];
          if (categoryId === 'focus') {
              return updatedList.map(item => ({ ...item, isFocus: false }));
          }
          if (customCategories.some(c => c.id === categoryId)) {
              return updatedList.map(item => ({
                  ...item,
                  customCategoryIds: item.customCategoryIds?.filter(id => id !== categoryId)
              }));
          }
          if (categoryId === 'history' || categoryId === 'tts') {
              const targetSource = categoryId === 'history' ? 'CHAT' : 'TTS';
              updatedList = updatedList.map(item => ({
                  ...item,
                  sources: item.sources.filter(s => s !== targetSource)
              })).filter(item => item.sources.length > 0); 
              return updatedList;
          }
          return updatedList;
      });
  };

  const handleReloadCategory = (categoryId: string) => {
      if (categoryId === 'chat' || categoryId === 'all') {
          SCENARIOS.forEach(scenario => {
            if (scenario.id === 'custom') return;
            Object.values(scenario.levels).forEach(level => {
                if (level.vocabulary) {
                    mergeVocabulary(level.vocabulary, 'SCENARIO', scenario.id);
                }
            });
        });
      }
      if (categoryId === 'learning' || categoryId === 'all') {
         LEARNING_MODULES.forEach(module => {
            const moduleVocab: VocabularyDisplay[] = module.words.map(w => ({
                word: w,
                meaning: WORD_TRANSLATIONS[w] || `[课程] ${module.title}`, 
                exampleSentence: '',
                exampleMeaning: ''
            }));
            mergeVocabulary(moduleVocab, 'LEARNING');
        });
      }
  };
  
  const handleAddCustomCategory = (name: string) => {
      const newCat: CustomCategory = {
          id: `custom_${Date.now()}`,
          name: name.slice(0, 10),
          createdAt: Date.now()
      };
      setCustomCategories(prev => [...prev, newCat]);
      return newCat.id;
  };

  const handleDeleteCustomCategory = (id: string) => {
      setCustomCategories(prev => prev.filter(c => c.id !== id));
      setVocabList(prev => prev.map(item => ({
          ...item,
          customCategoryIds: item.customCategoryIds?.filter(cid => cid !== id)
      })));
  };

  const handleRenameCustomCategory = (id: string, newName: string) => {
      setCustomCategories(prev => prev.map(c => 
          c.id === id ? { ...c, name: newName.slice(0, 10) } : c
      ));
  };
  
  const handleNavigateToImport = () => {
      setPendingTTSImport(true);
      setScreen(AppScreen.TTS);
  };

  const handleNavigateToCreateNotebook = (words: VocabularyDisplay[]) => {
      setExtractedVocabBuffer(words);
      setScreen(AppScreen.VOCABULARY);
  };

  const handleFinalizeNotebook = (notebookName: string) => {
      if (!notebookName.trim() || extractedVocabBuffer.length === 0) return;
      const newCatId = handleAddCustomCategory(notebookName);
      mergeVocabulary(extractedVocabBuffer, 'TTS', undefined, newCatId);
      setExtractedVocabBuffer([]);
  };
  
  const handleDeleteTopic = (topicToDelete: string) => {
    const newTopics = savedTopics.filter(t => t !== topicToDelete);
    setSavedTopics(newTopics);
    localStorage.setItem('custom_topics', JSON.stringify(newTopics));
    const prefix = `chat_history_${topicToDelete}`;
    Object.keys(localStorage).forEach(key => {
        if (key.startsWith(prefix)) {
            localStorage.removeItem(key);
        }
    });
  };

  const handleDeletePersona = (id: string) => {
    if (id === HONEY_PERSONA.id) return;
    
    // If deleting the active persona, switch to Honey immediately
    if (currentPersona && currentPersona.id === id) {
        setCurrentPersona(HONEY_PERSONA);
    }
    
    setSavedPersonas(prev => prev.filter(p => p.id !== id));
  };

  const handleCreatePersona = async (gender: Gender, scenarioTitle: string, customDetails?: any) => {
    setIsGeneratingPersona(true);
    let finalScenarioTitle = scenarioTitle;
    if (scenarioTitle === "在自定义场景寻找角色" || scenarioTitle === "寻找角色" || scenarioTitle === "自定义角色") {
        if (savedTopics.length > 0) {
            finalScenarioTitle = savedTopics[0] || scenarioTitle;
        }
    }

    try {
        await new Promise(r => setTimeout(r, 600)); 
        const newPersona = generateLocalPersona(gender, finalScenarioTitle, customDetails);
        setSavedPersonas(prev => [newPersona, ...prev]);
    } catch (e: any) {
        console.error("Failed to create persona", e);
        alert("创建角色失败，请重试");
    } finally {
        setIsGeneratingPersona(false);
    }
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

  const manageBlobPlayback = (url: string, id: string) => {
    if (playingId === id) {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
        setPlayingId(null);
      }
      return;
    }
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
    }
    cancelTTS();
    const audio = new Audio(url);
    audio.onended = () => setPlayingId(null);
    currentAudioRef.current = audio;
    setPlayingId(id);
    audio.play().catch(e => console.error("Playback failed", e));
  };

  const playTTS = async (text: string, type: 'MODEL' | 'SUGGESTION' | 'VOCAB' | 'VOCAB_EXAMPLE' | 'USER', contextId: string) => {
    let uniqueId: string;
    if (type === 'MODEL' || type === 'SUGGESTION') {
      uniqueId = `${contextId}_${type}`;
    } else {
      uniqueId = contextId; 
    }
    
    if (playingId === uniqueId) {
        cancelTTS();
        setPlayingId(null);
        return;
    }
    
    if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
    }

    setPlayingId(uniqueId);
    
    const voiceGender = (type === 'MODEL' && currentPersona) ? currentPersona.gender : 
                        (type === 'USER') ? settings.userGender :
                        settings.gender;

    playNativeTTS(
        text, 
        settings.speed, 
        undefined, 
        () => setPlayingId(null),
        voiceGender
    );
  };

  const initializeChatSession = async (
    scenario: Scenario, 
    level: Difficulty, 
    forceRefresh: boolean, 
    userStarts: boolean = false,
    targetPersonaId?: string
  ) => {
    setIsRefreshing(true);
    setShowRefreshMenu(false);
    
    if (!forceRefresh) {
      setMessages([]); 
    }
    
    if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
        setPlayingId(null);
    }
    cancelTTS();

    const pid = targetPersonaId || currentPersona?.id;
    const storageKey = getStorageKey(scenario, level, pid);
    const uniqueScenarioId = getUniqueScenarioId(scenario);

    if (!forceRefresh) {
         const savedHistory = localStorage.getItem(storageKey);
         if (savedHistory) {
            try {
                const parsed = JSON.parse(savedHistory);
                if (parsed.length > 0) {
                    setMessages(parsed);
                    setIsRefreshing(false);
                    setIsContextSwitching(false);
                    return;
                }
            } catch (e) { console.error("Failed to parse history", e); }
         }
    }

    if (forceRefresh) {
        localStorage.removeItem(storageKey);
    }

    if (userStarts) {
      const msgId = `init_${Date.now()}`;
      // Use preview if available (during switch), else current
      // Logic fix: Ensure we find the RIGHT persona object
      let activeP = savedPersonas.find(p => p.id === pid) || previewPersona || currentPersona;
      
      const pName = activeP?.name || 'AI';
      const userStartLine = activeP?.suggestedUserStart || `Halo ${pName}, apa kabar?`;
      const userStartLineCN = activeP?.suggestedUserStartChinese || `你好 ${pName}，你好吗？`;

      setMessages([{
        id: msgId,
        role: 'model',
        textIndonesian: `Halo, saya ${pName}. Saya siap. Silakan mulai percakapan.`,
        textChinese: '你好，我准备好了。请开始对话。',
        suggestedAnswerIndonesian: userStartLine,
        suggestedAnswerChinese: userStartLineCN,
        alternativeAnswers: [{ textIndonesian: userStartLine, textChinese: userStartLineCN, label: '建议 (Saran)' }],
        vocabulary: [] 
      }]);
      setIsRefreshing(false);
      setIsContextSwitching(false);
      return;
    }

    let topic = scenario.title;
    if (scenario.id !== 'custom') {
        topic = `${scenario.title} (${scenario.description})`;
    }

    if (scenario.id === 'custom') {
        if (!savedTopics.includes(topic)) {
        const newTopics = [topic, ...savedTopics];
        setSavedTopics(newTopics);
        localStorage.setItem('custom_topics', JSON.stringify(newTopics));
        }
    }

    setMessages([{
    id: 'loading',
    role: 'model',
    textIndonesian: 'Sedang menyiapkan skenario...',
    textChinese: 'AI 正在生成核心词汇与开场...',
    isLoadingAudio: false
    }]);

    try {
        const targetP = savedPersonas.find(p => p.id === targetPersonaId) || currentPersona;
        
        const response = await generateInitialScenarioMessage(apiKey, topic, level, targetP || undefined, settings.userGender);
        
        if (response.vocabulary && response.vocabulary.length > 0) {
            mergeVocabulary(response.vocabulary, 'CHAT', uniqueScenarioId);
        }

        const msgId = `init_${Date.now()}`;
        setMessages([{
            id: msgId,
            role: 'model',
            textIndonesian: response.replyIndonesian,
            textChinese: response.replyChinese,
            suggestedAnswerIndonesian: response.suggestedAnswerIndonesian,
            suggestedAnswerChinese: response.suggestedAnswerChinese,
            alternativeAnswers: response.alternativeAnswers,
            vocabulary: response.vocabulary
        }]);

        setTimeout(() => playTTS(response.replyIndonesian, 'MODEL', msgId), 500);

    } catch (e: any) {
        if (handleApiError(e)) {
            setMessages(prev => prev.filter(m => m.id !== 'loading'));
            return;
        }
        
        if (scenario.id !== 'custom') {
            const levelContent = scenario.levels[level];
            const msgId = 'init_fallback';
            setMessages([{
                id: msgId,
                role: 'model',
                textIndonesian: levelContent.message,
                textChinese: levelContent.messageTranslation,
                suggestedAnswerIndonesian: levelContent.suggestedAnswer,
                suggestedAnswerChinese: levelContent.suggestedAnswerTranslation || '可以参考这个回答',
                alternativeAnswers: levelContent.alternativeAnswers,
                vocabulary: levelContent.vocabulary
            }]);
            setTimeout(() => playTTS(levelContent.message, 'MODEL', msgId), 500);
        } else {
            setMessages([{
                id: 'error',
                role: 'model',
                textIndonesian: 'Maaf, terjadi kesalahan.',
                textChinese: '生成场景失败，请重试。'
            }]);
        }
    } finally {
        setIsRefreshing(false);
        setIsContextSwitching(false);
    }
  };

  const createDefaultPersona = (gender: 'MALE' | 'FEMALE'): Persona => {
    if (gender === 'FEMALE') return HONEY_PERSONA;
    // DO NOT GENERATE RANDOM ID HERE IF WE WANT PERSISTENCE
    // We should try to find an existing male persona or reuse a static one if possible?
    // For now, if we must generate one, let's keep it simple.
    // Ideally, the user should have created one.
    
    // To fix the "Lost History" issue, we return a Stable ID if this is a fallback
    // But different users want different personas.
    // The "Loss" happened because App re-render reset state.
    // With `useState` initializer fixed, this function is only called if NO personas exist or we explicitly want a default.
    const baseId = `default_king_${gender}`; 
    return {
        id: baseId,
        gender: 'MALE',
        name: "KING",
        age: 21,
        job: "大学生 (Mahasiswa)",
        personality: "活泼开朗 (Ceria)",
        voiceName: "Fenrir",
        description: "Young male student, 21 years old, indonesian, wearing casual t-shirt, friendly smile",
        suggestedUserStart: "Halo King, boleh kenalan?",
        suggestedUserStartChinese: "你好King，可以认识一下吗？"
    };
  };

  const handleGeneratePersona = async () => {
    if (!currentScenario) return;
    setIsGeneratingPersona(true);
    try {
        await new Promise(r => setTimeout(r, 600));
        const data = generateLocalPersona(settings.gender, currentScenario.title);
        setPersonaHistory(prev => [...prev, data]);
        setHistoryIndex(prev => prev + 1);
        setCurrentPersona(data); // Immediate update for generator flow is fine as it's separate from chat flow
    } catch (e: any) {
        console.error("Failed to generate persona", e);
        const defaultP = createDefaultPersona(settings.gender);
        setCurrentPersona(defaultP);
    } finally {
        setIsGeneratingPersona(false);
    }
  };

  const handleSelectScenario = async (scenario: Scenario, level: Difficulty) => {
    setIsContextSwitching(true);
    setMessages([]);
    setCurrentScenario(scenario);
    setDifficulty(level);
    setScreen(AppScreen.CHAT);
    setPersonaHistory([]);
    setHistoryIndex(-1);
    setPreviewPersona(null); // Clear preview

    // IMPORTANT: Use the persisted currentPersona if available
    let personaToUse = currentPersona;
    if (!personaToUse) {
        // Fallback: This path should rarely happen now with fixed init
        personaToUse = createDefaultPersona(settings.gender);
        setCurrentPersona(personaToUse);
        // Save this new default to list if not present
        setSavedPersonas(prev => [...prev, personaToUse!]);
    }

    const storageKey = getStorageKey(scenario, level, personaToUse.id);
    const hasHistory = localStorage.getItem(storageKey);

    // Always attempt to resume if history exists
    initializeChatSession(scenario, level, false, false, personaToUse.id);
  };
  
  const handleUserIconClick = () => {
    setIsCharacterPickerOpen(true);
  };

  // --- MODIFIED CONFIRM LOGIC TO SUPPORT SWITCHING ---
  const handleConfirmPersona = (starter: 'AI' | 'USER') => {
    setIsPersonaModalOpen(false);
    
    // Determine target persona (Preview takes precedence during switch)
    const targetPersona = previewPersona || currentPersona;
    if (!targetPersona) return;

    if (currentScenario && difficulty) {
        // Check if we are actually switching to a new persona
        const isSwitching = targetPersona.id !== currentPersona?.id;

        if (isSwitching) {
             setIsContextSwitching(true); // Lock auto-save for old persona
             setCurrentPersona(targetPersona); // Switch active state
             setPreviewPersona(null); // Clear preview
             setMessages([]); // Clear visual state immediately
             
             requestAnimationFrame(() => {
                const userStarts = starter === 'USER';
                // Force refresh = FALSE (try to load history for new persona first)
                initializeChatSession(currentScenario, difficulty, false, userStarts, targetPersona.id);
             });
        } else {
             // Same persona, just closing modal or restarting current
             // If messages are empty, maybe we need to init?
             if (messages.length === 0) {
                 requestAnimationFrame(() => {
                    const userStarts = starter === 'USER';
                    initializeChatSession(currentScenario, difficulty, false, userStarts, targetPersona.id);
                 });
             }
             setPreviewPersona(null);
        }
    }
  };

  const handleRefreshOption = (type: 'REVIEW' | 'UPDATE') => {
      setShowRefreshMenu(false);
      setReRecordId(null);
      if (!currentScenario || !currentPersona) return;

      if (type === 'UPDATE') {
          setIsReviewMode(false);
          setReviewQueue([]);
          // REFRESH CHAT
          if (currentScenario && difficulty && currentPersona) {
            setVocabList(prev => prev.map(item => {
                if (!item.createdAt) {
                    return { ...item, createdAt: Date.now() };
                }
                return item;
            }));
            const storageKey = getStorageKey(currentScenario, difficulty, currentPersona.id);
            localStorage.removeItem(storageKey);
            setMessages([]);
            setIsRefreshing(true);
            requestAnimationFrame(() => {
                initializeChatSession(currentScenario, difficulty, true, false, currentPersona.id);
            });
          }
      } else {
          const storageKey = getStorageKey(currentScenario, difficulty, currentPersona.id);
          const savedHistory = localStorage.getItem(storageKey);
          
          if (savedHistory) {
              const parsed = JSON.parse(savedHistory) as ChatMessage[];
              const aiMessages = parsed.filter(m => m.role === 'model' && m.id !== 'loading' && m.id !== 'error');
              if (aiMessages.length === 0) {
                  alert("暂无有效的复习内容，请先对话。");
                  return;
              }
              setReviewQueue(aiMessages);
              setIsReviewMode(true);
              setMessages([]);
              setReviewIndex(0);
              const firstMsg = aiMessages[0];
              setMessages([firstMsg]);
              setTimeout(() => playTTS(firstMsg.textIndonesian, 'MODEL', firstMsg.id), 500);
          } else {
              alert("暂无历史记录。");
          }
      }
  };

  const handleBackToHome = () => {
    setScreen(AppScreen.HOME);
    setCurrentScenario(null);
  };

  const handleOpenTTS = () => setScreen(AppScreen.TTS);
  const handleOpenVocab = () => setScreen(AppScreen.VOCABULARY);
  const handleOpenLearning = () => setScreen(AppScreen.LEARNING);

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

  const handleRecordingComplete = async (blob: Blob) => {
    if (!currentScenario || isProcessing) return;

    if (isReviewMode) {
        const audioUrl = URL.createObjectURL(blob);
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

    if (reRecordId) {
        setMessages(prev => prev.map(m => 
            m.id === reRecordId ? { ...m, audioUrlIndonesian: audioUrl } : m
        ));
        setReRecordId(null); 
        setIsRecordingSpecific(false);
        return;
    }

    const userMsgId = `user_${Date.now()}`;
    setIsProcessing(true);
    setMessages(prev => [...prev, {
        id: userMsgId,
        role: 'user',
        textIndonesian: '...', 
        textChinese: '',
        audioUrlIndonesian: audioUrl
    }]);

    const history = messages.filter(m => m.id !== 'loading' && !m.id.startsWith('init_')).slice(-6).map(m => ({
        role: m.role,
        text: m.role === 'user' ? (m.textIndonesian || m.textChinese) : m.textIndonesian
    }));

    try {
        const response = await processUserTurn(
            apiKey, 
            blob, 
            currentScenario.description, 
            history,
            difficulty,
            settings.userGender,
            currentPersona || undefined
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

    } catch (e: any) {
        if (handleApiError(e)) return;
        setMessages(prev => prev.filter(m => m.id !== userMsgId));
        alert("对话失败，请重试");
    } finally {
        setIsProcessing(false);
    }
  };

  const renderScenarioVocabModal = () => {
    if (!showScenarioVocab) return null;

    let vocabListToShow: VocabularyDisplay[] = messages.flatMap(m => m.vocabulary || []);
    const unique = new Map();
    vocabListToShow.forEach(v => unique.set(v.word, v));
    vocabListToShow = Array.from(unique.values());

    if (vocabListToShow.length === 0 && currentScenario && difficulty && currentScenario.id !== 'custom') {
        vocabListToShow = currentScenario.levels[difficulty].vocabulary || [];
    }

    return (
      <div 
        className="absolute inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => setShowScenarioVocab(false)} 
      >
        <div 
            className="bg-slate-50 w-full shadow-2xl max-h-[85vh] h-auto flex flex-col animate-in slide-in-from-bottom duration-300 rounded-t-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()} 
        >
            <div 
                className="p-4 border-b border-slate-200 flex justify-between items-center bg-white cursor-pointer shrink-0"
                onClick={() => setShowScenarioVocab(false)}
            >
                <div className="flex items-center gap-2">
                    <Star size={20} className="text-amber-500 fill-amber-500" />
                    <h3 className="font-bold text-slate-800 text-lg">核心单词 (Kosakata Inti)</h3>
                </div>
                <button onClick={() => setShowScenarioVocab(false)} className="p-1 rounded-full bg-slate-100 text-slate-400">
                    <Minimize2 size={20} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 bg-slate-50">
                {vocabListToShow.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                        <BookOpen size={48} className="mx-auto mb-2 opacity-20" />
                        <p>暂无重点词汇</p>
                    </div>
                ) : (
                    <div className="grid gap-2">
                        {vocabListToShow.map((wordObj, idx) => {
                            const isExpanded = expandedVocabWord === wordObj.word;
                            return (
                                <div key={idx} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden transition-all">
                                    <div 
                                        className="p-3 bg-gradient-to-r from-indigo-50/50 to-white flex justify-between items-center cursor-pointer hover:bg-indigo-50"
                                        onClick={() => setExpandedVocabWord(isExpanded ? null : wordObj.word)}
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <h3 className="text-base font-black text-indigo-700 truncate min-w-[30%]">
                                                {wordObj.word}
                                            </h3>
                                            <p className="text-sm font-medium text-slate-600 truncate flex-1">
                                                {wordObj.meaning}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    playNativeTTS(wordObj.word, settings.speed);
                                                }}
                                                className="p-1.5 rounded-full text-indigo-400 hover:bg-indigo-100 hover:text-indigo-600 transition-colors"
                                            >
                                                <Volume2 size={16} />
                                            </button>
                                            {isExpanded ? <Minimize2 size={16} className="text-slate-400" /> : <Maximize2 size={16} className="text-slate-300" />}
                                        </div>
                                    </div>
                                    {isExpanded && (
                                        <div className="p-3 pt-0 bg-slate-50/30 border-t border-slate-100 animate-in slide-in-from-top-1">
                                            <div className="space-y-3 pt-3">
                                                {wordObj.exampleSentence && (
                                                    <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-sm">
                                                        <div className="flex items-start gap-2 mb-1">
                                                            <button 
                                                                onClick={() => playNativeTTS(wordObj.exampleSentence!, settings.speed)}
                                                                className="mt-0.5 text-emerald-600 shrink-0 hover:bg-emerald-50 rounded-full p-1 transition-colors"
                                                            >
                                                                <Volume2 size={12} />
                                                            </button>
                                                            <p className="text-xs text-slate-700 italic font-medium leading-relaxed">"{wordObj.exampleSentence}"</p>
                                                        </div>
                                                        <p className="text-[10px] text-slate-500 pl-7">{wordObj.exampleMeaning}</p>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end">
                                                <button className="text-[10px] font-bold text-indigo-500 flex items-center gap-1 hover:text-indigo-700 opacity-50 cursor-not-allowed">
                                                    <Globe size={10} /> 网络搜索 (Cari Online)
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
                <button onClick={() => setShowScenarioVocab(false)} className="w-full mt-4 py-3 bg-white border border-slate-200 text-slate-500 font-bold rounded-xl shadow-sm hover:bg-slate-50 transition-all active:scale-95 text-sm">
                    关闭 (Tutup)
                </button>
                <div className="h-4"></div>
            </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-slate-50 overflow-hidden shadow-2xl flex flex-col">
       {/* Translation Button */}
       {showTranslateBtn && (
           <button 
                onClick={handleTranslateSelection}
                className="fixed z-50 px-4 py-2 bg-slate-900 text-white rounded-full shadow-xl font-bold text-sm flex items-center gap-2 animate-in fade-in zoom-in duration-200 active:scale-95 hover:bg-black"
                style={{ top: Math.max(20, translateBtnPos.top), left: Math.max(10, Math.min(window.innerWidth - 110, translateBtnPos.left)) }}
           >
                <Languages size={16} className="text-emerald-400" />
                翻译 / Terjemahkan
           </button>
       )}

       {/* Translation Modal */}
       {showTranslationModal && (
           <div className="absolute inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
               <div 
                    className="bg-white rounded-2xl w-full max-w-xs shadow-2xl p-5 flex flex-col gap-4 animate-in zoom-in-95 duration-200 relative overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
               >
                   <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
                   
                   <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                       <h3 className="font-black text-slate-800 flex items-center gap-2">
                           <Globe size={18} className="text-indigo-600" />
                           翻译结果
                       </h3>
                       <button onClick={() => setShowTranslationModal(false)} className="p-1 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
                           <X size={20} />
                       </button>
                   </div>

                   <div className="space-y-4">
                       <div className="bg-slate-50 p-3 rounded-xl text-sm text-slate-600 border border-slate-100 font-medium italic">
                           "{selectedText}"
                       </div>
                       
                       <div className="flex justify-center">
                           <ArrowDownIcon className="text-slate-300" />
                       </div>

                       <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 min-h-[3rem] flex items-center justify-center">
                           {isTranslating ? (
                               <div className="flex items-center gap-2 text-indigo-400 text-sm font-bold">
                                   <Loader2 size={16} className="animate-spin" />
                                   正在翻译...
                               </div>
                           ) : (
                               <p className="text-center font-bold text-slate-800 text-lg leading-relaxed">
                                   {translationResult}
                               </p>
                           )}
                       </div>
                   </div>

                   <button 
                       onClick={() => setShowTranslationModal(false)}
                       className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-black transition-colors active:scale-95 shadow-lg shadow-slate-200"
                   >
                       关闭 (Tutup)
                   </button>
               </div>
           </div>
       )}

       <SettingsModal 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)}
          settings={settings}
          onUpdateSettings={setSettings}
          savedPersonas={savedPersonas}
          onDeletePersona={handleDeletePersona}
          onCreatePersona={handleCreatePersona}
          onSelectPersona={(persona) => {
              setPreviewPersona(persona);
              setPersonaViewSource('SETTINGS');
              setIsPersonaModalOpen(true);
          }}
          isCreatingPersona={isGeneratingPersona}
       />
       
       <PersonaModal
          isOpen={isPersonaModalOpen}
          onClose={() => setIsPersonaModalOpen(false)}
          persona={previewPersona || currentPersona}
          onConfirm={handleConfirmPersona}
          showActions={screen === AppScreen.CHAT}
       />

       <CharacterPicker 
          isOpen={isCharacterPickerOpen}
          onClose={() => setIsCharacterPickerOpen(false)}
          savedPersonas={savedPersonas}
          currentGender={currentPersona?.gender || settings.gender}
          onSelectPersona={(persona) => {
              if (persona) {
                  setPreviewPersona(persona);
                  setPersonaViewSource('CHAT');
                  setIsPersonaModalOpen(true);
              }
          }}
          onGenerateNew={handleGeneratePersona}
       />
       
       {showApiLockModal && (
          <div className="absolute inset-0 z-[100] bg-black/50 flex items-center justify-center p-6">
             <div className="bg-white rounded-2xl p-6 text-center shadow-2xl">
                <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">API 限流 (Limit API)</h3>
                <p className="text-sm text-slate-500 mb-6">今日 API 使用次数已达上限。请明天再来，或在设置中解锁。</p>
                <button onClick={() => setShowApiLockModal(false)} className="bg-slate-800 text-white px-6 py-2 rounded-xl font-bold">关闭</button>
             </div>
          </div>
       )}

       {screen === AppScreen.HOME && (
          <ScenarioSelector 
             onSelect={handleSelectScenario}
             savedTopics={savedTopics}
             onDeleteTopic={handleDeleteTopic}
             onOpenTTS={handleOpenTTS}
             onOpenSettings={() => setIsSettingsOpen(true)}
             vocabList={vocabList}
             onOpenVocabulary={handleOpenVocab}
             onOpenLearning={handleOpenLearning}
             onApiError={handleApiError}
          />
       )}

       {screen === AppScreen.LEARNING && (
          <StructuredLearning 
             activeModuleId={activeModuleId}
             setActiveModuleId={setActiveModuleId}
             onBack={handleBackToHome}
             settings={settings}
             onApiError={handleApiError}
             onOpenWordDetail={(word) => {
                 setVocabSearchTerm(word);
                 setScreen(AppScreen.VOCABULARY);
                 setReturnToLearningWithModal(true);
             }}
             initialShowCoreWords={returnToLearningWithModal}
          />
       )}

       {screen === AppScreen.TTS && (
          <TTSTool 
             onBack={handleBackToHome} 
             settings={settings}
             onSaveVocab={handleSaveVocabFromTTS}
             autoTriggerImport={pendingTTSImport}
             onImportTriggered={() => setPendingTTSImport(false)}
             onExtractToNewNotebook={handleNavigateToCreateNotebook}
          />
       )}

       {screen === AppScreen.VOCABULARY && (
          <VocabularyList 
             items={vocabList} 
             onClose={() => {
                 if (returnToLearningWithModal) {
                     setScreen(AppScreen.LEARNING);
                     setReturnToLearningWithModal(false);
                     setVocabSearchTerm(undefined);
                 } else {
                     handleBackToHome();
                 }
             }}
             onUpdateItem={(item) => mergeVocabulary([item], 'CHAT')}
             settings={settings}
             onDeleteItem={handleDeleteVocab}
             activeScenarioId={currentScenario?.id}
             onSaveVocab={handleSaveVocabFromTTS}
             onApiError={handleApiError}
             onClearCategory={handleClearCategory}
             onReloadCategory={handleReloadCategory}
             onNavigateToImport={handleNavigateToImport}
             customCategories={customCategories}
             onAddCustomCategory={handleAddCustomCategory}
             onDeleteCustomCategory={handleDeleteCustomCategory}
             onRenameCustomCategory={handleRenameCustomCategory}
             extractedBuffer={extractedVocabBuffer}
             onConfirmNewNotebook={handleFinalizeNotebook}
             onClearTempVocab={() => setExtractedVocabBuffer([])}
             initialQuery={vocabSearchTerm}
             autoDeepAnalyze={autoDeepSearch}
          />
       )}

       {screen === AppScreen.CHAT && currentScenario && (
          <div className="flex flex-col h-full relative">
             <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2 overflow-hidden">
                    <button onClick={handleBackToHome} className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors shrink-0">
                        <ArrowLeft className="w-6 h-6 text-slate-500" />
                    </button>
                    <div className="min-w-0">
                        <h2 className="font-bold text-slate-800 truncate">{currentScenario.title}</h2>
                        {currentPersona && (
                            <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                                with {currentPersona.name}
                            </p>
                        )}
                    </div>
                </div>
                
                <div className="flex items-center gap-2">
                    <button onClick={() => setShowRefreshMenu(!showRefreshMenu)} className="p-2 rounded-full text-slate-400 hover:bg-slate-100 relative">
                        <RefreshCcw size={20} />
                    </button>
                    {showRefreshMenu && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowRefreshMenu(false)} />
                            <div className="absolute top-14 right-4 w-40 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                <button onClick={() => handleRefreshOption('REVIEW')} className="w-full text-left px-4 py-3 hover:bg-slate-50 text-xs font-bold text-slate-600 flex items-center gap-2">
                                    <History size={14} className="text-amber-500"/> 复习 (Review)
                                </button>
                                <button onClick={() => handleRefreshOption('UPDATE')} className="w-full text-left px-4 py-3 hover:bg-slate-50 text-xs font-bold text-slate-600 flex items-center gap-2 border-t border-slate-50">
                                    <RefreshCw size={14} className="text-indigo-500"/> 重新开始 (Restart)
                                </button>
                            </div>
                        </>
                    )}

                    <button 
                        onClick={handleUserIconClick}
                        className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 p-0.5 overflow-hidden shadow-sm active:scale-95 transition-transform"
                    >
                        {currentPersona?.avatarUrl ? (
                            <img src={currentPersona.avatarUrl} className="w-full h-full object-cover rounded-full" alt="Avatar" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-indigo-300"><UserCircle size={20} /></div>
                        )}
                    </button>
                </div>
             </div>

             <div className="flex-1 overflow-y-auto custom-scrollbar p-4 bg-slate-50 space-y-4">
                 {messages.length === 0 && isRefreshing && (
                     <div className="flex flex-col items-center justify-center h-full opacity-50">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                     </div>
                 )}
                 {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const isRecordingThis = isRecordingSpecific && reRecordId === msg.id;
                    return (
                        <div key={msg.id} className={`flex flex-col gap-2 mb-6 ${isUser ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                            
                            {!isUser && (
                                <div className="flex items-center gap-2 mb-1 px-1">
                                    <span className="text-xs font-bold text-slate-400">{currentPersona?.name || 'AI'}</span>
                                </div>
                            )}

                            <div className={`max-w-[95%] p-4 rounded-2xl relative shadow-sm ${isUser ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}`}>
                                <div className="mb-2">
                                    <div className="flex items-start gap-2">
                                        <p className="text-lg font-medium leading-relaxed select-text cursor-text chat-text-container">{msg.textIndonesian}</p>
                                        <button 
                                            onClick={() => isUser ? manageBlobPlayback(msg.audioUrlIndonesian!, msg.id) : playTTS(msg.textIndonesian, 'MODEL', msg.id)}
                                            className={`mt-0.5 shrink-0 p-1.5 rounded-full ${isUser ? 'text-emerald-200 hover:text-white' : 'text-slate-400 hover:bg-slate-100 hover:text-indigo-500'}`}
                                        >
                                            {playingId === msg.id ? <Pause size={18} /> : <Volume2 size={18} />}
                                        </button>

                                        {isUser && (
                                            <button 
                                                onClick={() => handleReRecordClick(msg.id)}
                                                className={`p-1.5 rounded-full mt-0.5 shrink-0 transition-all ${
                                                    isRecordingThis ? 'bg-white text-red-500 animate-pulse ring-2 ring-red-300' : 'text-emerald-200 hover:bg-emerald-700'
                                                }`}
                                                title={isRecordingThis ? "停止录音" : "重录"}
                                            >
                                                {isRecordingThis ? <PauseCircle size={18} fill="currentColor" /> : <Mic size={18} />}
                                            </button>
                                        )}
                                    </div>
                                    {msg.textChinese && <p className={`text-sm mt-1 whitespace-pre-wrap select-text cursor-text chat-text-container ${isUser ? 'text-emerald-100' : 'text-slate-500'}`}>{msg.textChinese}</p>}
                                </div>
                                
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
                                          {expandedIds.has(msg.id) ? <ChevronUp size={14} className="text-emerald-100" /> : <ChevronDown size={14} className="text-emerald-100" />}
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
                                
                                {!isUser && msg.critique && (
                                    <div className="mt-2 pt-2 border-t border-slate-100">
                                        <div className="flex items-start gap-1.5 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                                            <Sparkles size={12} className="mt-0.5 shrink-0" />
                                            <span>{msg.critique}</span>
                                        </div>
                                    </div>
                                )}
                            </div>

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
                                        <button onClick={() => playTTS(msg.suggestedAnswerIndonesian!, 'SUGGESTION', msg.id)} className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-500">
                                            <Volume2 size={16} />
                                        </button>
                                        <div>
                                            <p className="text-slate-800 font-medium select-text cursor-text chat-text-container">{msg.suggestedAnswerIndonesian}</p>
                                            <p className="text-xs text-slate-500 mt-0.5 whitespace-pre-wrap select-text cursor-text chat-text-container">{msg.suggestedAnswerChinese}</p>
                                        </div>
                                    </div>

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
                                                                <p className="text-slate-800 text-sm font-medium select-text cursor-text chat-text-container">{alt.textIndonesian}</p>
                                                                {alt.label && (
                                                                    <span className="text-[9px] font-bold text-slate-400 bg-white border border-slate-200 px-1 rounded ml-2 whitespace-nowrap">
                                                                        {alt.label}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] text-slate-500 select-text cursor-text chat-text-container">{alt.textChinese}</p>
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
                <div ref={chatEndRef} />
             </div>

             {renderScenarioVocabModal()}

             <div className="flex flex-col z-20 shrink-0 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                <div className="bg-white p-2 border-t border-slate-100">
                     <AudioRecorder 
                        ref={audioRecorderRef}
                        onRecordingComplete={handleRecordingComplete}
                        isProcessing={isProcessing}
                        disabled={isRecordingSpecific} // Disable main recorder when doing specific re-record
                        size="large"
                     />
                     <div className="text-center text-xs text-slate-400 mt-2 font-medium flex items-center justify-center gap-1">
                         {reRecordId && <Mic size={12} className="text-emerald-500 animate-pulse" />}
                         {isProcessing 
                            ? 'Thinking...' 
                            : reRecordId 
                                ? '正在重录选中单句...' 
                                : '点击录音'}
                     </div>
                </div>
                <button 
                    onClick={() => setShowScenarioVocab(true)}
                    className="w-full h-8 bg-gradient-to-r from-amber-400 to-orange-400 text-white flex items-center justify-center gap-2 text-xs font-bold shadow-sm hover:brightness-110 transition-all cursor-pointer"
                >
                    <ChevronUp size={14} className="animate-bounce" />
                    查看核心单词 (Kosakata Inti)
                </button>
             </div>
          </div>
       )}
    </div>
  );
}

// Arrow Down Icon Component
const ArrowDownIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
    </svg>
);

export default App;
