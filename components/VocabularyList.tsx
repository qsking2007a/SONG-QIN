import React, { useState, useMemo, useEffect } from 'react';
import { Book, X, AlignJustify, Check, Clock, Volume2, Pause, Sparkles, Star, History, Trash2, LayoutList, School, Search, Globe, Loader2, Lightbulb, ChevronDown, ChevronUp, Edit3, Save, RefreshCw, MessageCircle, ArrowRight, Quote, Link2, Plus, CheckCircle2, Undo2, RotateCcw, Shuffle, AlertTriangle, Layers, ArrowLeft, Zap, Import, FolderPlus, Folder, MoreHorizontal, Pencil } from 'lucide-react';
import { VocabularyItem, UserSettings, BasicSearchResult, DeepSearchResult, VocabularyDisplay, CustomCategory } from '../types';
import { isDue, calculateNextReview, GRADE, getReviewStatusText } from '../utils/srsLogic';
import { playNativeTTS, cancelTTS, searchBasicVocabulary, searchDeepAnalysis, generateMnemonic } from '../services/geminiService';
import { SCENARIOS } from '../constants';

interface VocabularyListProps {
  items: VocabularyItem[];
  onClose: () => void;
  onUpdateItem: (updatedItem: VocabularyItem) => void;
  settings: UserSettings;
  onDeleteItem: (word: string) => void;
  activeScenarioId?: string;
  onSaveVocab?: (items: VocabularyDisplay[]) => void;
  onApiError?: (e: any) => boolean;
  onClearCategory?: (categoryId: string) => void;
  onReloadCategory?: (categoryId: string) => void;
  onNavigateToImport?: () => void;
  
  // Custom Category Props
  customCategories: CustomCategory[];
  onAddCustomCategory: (name: string) => void;
  onDeleteCustomCategory: (id: string) => void;
  onRenameCustomCategory: (id: string, newName: string) => void;
  
  // Extracted Vocabulary Flow
  extractedBuffer?: VocabularyDisplay[];
  onConfirmNewNotebook?: (name: string) => void;
  onClearTempVocab?: () => void;

  // New Prop for Auto Search
  initialQuery?: string;
  autoDeepAnalyze?: boolean; // Trigger deep search immediately
}

type TabType = 'current' | 'review' | 'library';

// Confirmation Action Types
type ConfirmActionType = 'DELETE_WORD' | 'CLEAR_CATEGORY' | 'RELOAD_CATEGORY' | 'DELETE_CUSTOM_CAT';

export default function VocabularyList({ 
  items = [], 
  onClose, 
  onUpdateItem, 
  settings, 
  onDeleteItem, 
  activeScenarioId,
  onSaveVocab,
  onApiError,
  onClearCategory,
  onReloadCategory,
  onNavigateToImport,
  customCategories,
  onAddCustomCategory,
  onDeleteCustomCategory,
  onRenameCustomCategory,
  extractedBuffer,
  onConfirmNewNotebook,
  onClearTempVocab,
  initialQuery,
  autoDeepAnalyze = false
}: VocabularyListProps) {
  
  // Ensure items is always an array
  const safeItemsProp = useMemo(() => Array.isArray(items) ? items : [], [items]);

  const [activeTab, setActiveTab] = useState<TabType>(activeScenarioId ? 'current' : 'review');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Search State
  const [isSearchingBasic, setIsSearchingBasic] = useState(false);
  const [isSearchingDeep, setIsSearchingDeep] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]); // Stack for history
  
  const [basicResult, setBasicResult] = useState<BasicSearchResult | null>(null);
  const [deepResult, setDeepResult] = useState<DeepSearchResult | null>(null);
  const [searchedMnemonic, setSearchedMnemonic] = useState<string | null>(null); 
  const [isSaved, setIsSaved] = useState(false);
  
  const [playingId, setPlayingId] = useState<string | null>(null);
  
  // Flashcard State
  const [reviewQueue, setReviewQueue] = useState<VocabularyItem[]>([]);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isMixedMode, setIsMixedMode] = useState(false); 
  const [cardDirection, setCardDirection] = useState<'ID_TO_CN' | 'CN_TO_ID'>('ID_TO_CN'); 

  // Session Tracking
  const [sessionReviewedWords, setSessionReviewedWords] = useState<Set<string>>(new Set());
  const [sessionCounts, setSessionCounts] = useState<Map<string, number>>(new Map());

  // Expanded Items State
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  // Mnemonic Editing State
  const [editingMnemonicId, setEditingMnemonicId] = useState<string | null>(null);
  const [mnemonicText, setMnemonicText] = useState('');
  const [isGeneratingMnemonic, setIsGeneratingMnemonic] = useState(false);
  
  // Custom Category Editing State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null); // For rename
  
  // Notebook Creation from Extraction
  const [isNamingNotebook, setIsNamingNotebook] = useState(false);
  
  // Word Assignment State
  const [assignmentWord, setAssignmentWord] = useState<string | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // --- CONFIRMATION MODAL STATE ---
  const [confirmationState, setConfirmationState] = useState<{
      type: ConfirmActionType;
      targetId: string;
      message: string;
  } | null>(null);

  // TRIGGER AUTO SEARCH
  useEffect(() => {
      if (initialQuery) {
          setSearchQuery(initialQuery);
          // Auto search on mount if query provided
          // We pass 'true' to skip history stacking for initial load
          handleOnlineSearch(initialQuery, true).then((result) => {
              // Only trigger deep analysis if requested and basic search succeeded
              if (autoDeepAnalyze && result) {
                  // We need to call handleDeepSearch but it relies on 'basicResult' state
                  // which might not be updated in this closure yet if we just set it.
                  // So we pass the result directly to a helper or rely on effect.
                  // Better approach: Use a dedicated effect for auto-deep
              }
          });
      }
  }, [initialQuery]);

  // AUTO DEEP ANALYZE EFFECT
  useEffect(() => {
      // If autoDeepAnalyze is on, and we have a basic result that matches our query, and no deep result yet
      if (autoDeepAnalyze && basicResult && !deepResult && !isSearchingDeep) {
          handleDeepSearch();
      }
  }, [basicResult, autoDeepAnalyze]);

  // TRIGGER NAMING MODAL IF BUFFER EXISTS
  useEffect(() => {
      if (extractedBuffer && extractedBuffer.length > 0) {
          setIsNamingNotebook(true);
      }
  }, [extractedBuffer]);

  const categories = useMemo(() => {
      // Order: History (Clock) -> Focus (Star) -> All -> Learning -> Scenario
      const list = [
          { id: 'history', label: '', icon: History }, // Icon only
          { id: 'focus', label: '', icon: Star }, // Icon only
          { id: 'all', label: '全部', icon: AlignJustify },
          { id: 'learning', label: '88天', icon: School },
          { id: 'chat', label: '实战', icon: MessageCircle },
      ];
      return list;
  }, []);

  // Filter Items
  const itemsByCategory = useMemo(() => {
      const validItems = safeItemsProp.filter(item => item && typeof item === 'object' && item.word);
      
      const hasSource = (item: VocabularyItem, source: string) => {
          return Array.isArray(item.sources) && item.sources.includes(source as any);
      };

      // Custom Category Filter
      const customCat = customCategories.find(c => c.id === selectedCategory);
      if (customCat) {
          return validItems.filter(item => item.customCategoryIds?.includes(customCat.id));
      }

      if (selectedCategory === 'focus') return validItems.filter(item => item.isFocus);
      if (selectedCategory === 'all') return validItems;
      
      // History: Items from Chat
      if (selectedCategory === 'history') {
          return validItems.filter(item => hasSource(item, 'CHAT'));
      }

      // Scenario (实战): Items from static Scenarios
      if (selectedCategory === 'chat') {
          return validItems.filter(item => hasSource(item, 'SCENARIO'));
      }
      
      if (selectedCategory === 'learning') return validItems.filter(item => hasSource(item, 'LEARNING'));
      
      return validItems;
  }, [safeItemsProp, selectedCategory, customCategories]);

  const finalDisplayItems = useMemo(() => {
    if (!searchQuery.trim()) return itemsByCategory;
    
    // UPDATED: Global Search Logic
    const lowerQ = searchQuery.toLowerCase().trim();
    
    return safeItemsProp.filter(item => {
        if (!item || typeof item !== 'object') return false;
        
        const w = (item.word || '').toLowerCase();
        const m = (item.meaning || '').toLowerCase();
        const ex = (item.exampleSentence || '').toLowerCase();
        const exM = (item.exampleMeaning || '').toLowerCase();
        
        return w.includes(lowerQ) || m.includes(lowerQ) || ex.includes(lowerQ) || exM.includes(lowerQ);
    });
  }, [itemsByCategory, safeItemsProp, searchQuery]);

  const filteredItems = useMemo(() => {
    if (searchQuery.trim()) return finalDisplayItems;
    if (activeTab === 'current') {
        return activeScenarioId 
            ? safeItemsProp.filter(item => item.scenarioId === activeScenarioId)
            : [];
    }
    return finalDisplayItems;
  }, [activeTab, activeScenarioId, safeItemsProp, finalDisplayItems, searchQuery]);
  
  // Initialize Queue
  useEffect(() => {
      if (activeTab === 'review' && !searchQuery) {
          const due = itemsByCategory.filter(item => isDue(item));
          const shuffled = [...due].sort(() => Math.random() - 0.5);
          setReviewQueue(shuffled);
          setSessionReviewedWords(new Set());
          setSessionCounts(new Map()); 
          setIsFlipped(false);
      }
  }, [activeTab, selectedCategory]); 

  const currentCard = reviewQueue[0];
  const dueCount = itemsByCategory.filter(item => isDue(item)).length;

  useEffect(() => {
      if (currentCard && isMixedMode) {
          setCardDirection(Math.random() > 0.5 ? 'CN_TO_ID' : 'ID_TO_CN');
      } else {
          setCardDirection('ID_TO_CN'); 
      }
  }, [currentCard, isMixedMode]);

  useEffect(() => {
      if (!searchQuery) {
          setBasicResult(null);
          setDeepResult(null);
          setSearchedMnemonic(null);
          setIsSaved(false);
      }
  }, [searchQuery]);
  
  useEffect(() => {
      return () => { cancelTTS(); }
  }, []);
  
  // Toast Timer
  useEffect(() => {
      if (toastMessage) {
          const timer = setTimeout(() => setToastMessage(null), 3000);
          return () => clearTimeout(timer);
      }
  }, [toastMessage]);

  // Handlers
  const handleRate = (grade: number) => {
    if (!currentCard) return;

    const currentCount = (sessionCounts.get(currentCard.word) || 0) + 1;
    setSessionCounts(prev => new Map(prev).set(currentCard.word, currentCount));
    
    let updatedItem = calculateNextReview(currentCard, grade);
    let isHardCase = false;
    
    if (grade === GRADE.AGAIN) {
        const currentFailures = (currentCard.failureCount || 0) + 1;
        updatedItem = { ...updatedItem, failureCount: currentFailures };

        if (currentFailures >= 5) {
            updatedItem = { ...updatedItem, isFocus: true };
            isHardCase = true;
        }
    }

    onUpdateItem(updatedItem);
    
    setReviewQueue(prevQueue => {
        const remaining = prevQueue.slice(1); 

        if (isHardCase) {
             setToastMessage(`太难了！"${currentCard.word}" 已自动加入重点本。`);
             return remaining;
        }

        if (grade === GRADE.AGAIN) {
            const insertIndex = Math.min(remaining.length, 3);
            const newQueue = [...remaining];
            newQueue.splice(insertIndex, 0, updatedItem); 
            return newQueue;
        } else {
            if (currentCount < 2) {
                 const insertIndex = Math.min(remaining.length, 3);
                 const newQueue = [...remaining];
                 newQueue.splice(insertIndex, 0, updatedItem);
                 return newQueue;
            } else {
                 setSessionReviewedWords(prev => new Set(prev).add(currentCard.word));
                 return remaining;
            }
        }
    });

    setIsFlipped(false);
  };

  const handleRestartSession = () => {
      if (sessionReviewedWords.size === 0) return;

      const wordsToReset = Array.from(sessionReviewedWords);
      
      wordsToReset.forEach(word => {
          const item = safeItemsProp.find(i => i.word === word);
          if (item) {
              onUpdateItem({
                  ...item,
                  nextReview: Date.now() 
              });
          }
      });

      const newQueue = safeItemsProp
          .filter(i => wordsToReset.includes(i.word))
          .sort(() => Math.random() - 0.5);

      setReviewQueue(newQueue);
      setSessionReviewedWords(new Set());
      setSessionCounts(new Map()); 
      setIsFlipped(false);
  };

  const handleStartRandomSession = () => {
      if (safeItemsProp.length === 0) return;
      const shuffled = [...safeItemsProp].sort(() => Math.random() - 0.5).slice(0, 20);
      setReviewQueue(shuffled);
      setSessionReviewedWords(new Set()); 
      setSessionCounts(new Map());
      setIsFlipped(false);
  };

  const playAudio = (text: string, contextKey: string, lang: 'id' | 'zh' | 'en' = 'id') => {
    if (playingId === contextKey) {
       cancelTTS();
       setPlayingId(null);
       return;
    }
    setPlayingId(contextKey);
    playNativeTTS(text, settings.speed * 0.9, undefined, () => setPlayingId(null), undefined, lang);
  };

  const updateVocabMnemonic = (word: string, mnemonic: string) => {
    const existingItem = safeItemsProp.find(i => i.word.toLowerCase() === word.toLowerCase());
    if (existingItem) {
        onUpdateItem({ ...existingItem, mnemonic });
    }
  };

  const handleToggleFocus = (word: string) => {
      const existing = safeItemsProp.find(i => i.word.toLowerCase() === word.toLowerCase());
      if (existing) {
          onUpdateItem({ ...existing, isFocus: !existing.isFocus });
      } else if (basicResult && basicResult.indonesian.toLowerCase() === word.toLowerCase()) {
          handleSaveToNotebook(true);
      }
  };

  // Toggle membership in a custom category
  const handleToggleCustomCategory = (word: string, categoryId: string) => {
      const existing = safeItemsProp.find(i => i.word.toLowerCase() === word.toLowerCase());
      if (existing) {
          const currentIds = existing.customCategoryIds || [];
          let newIds;
          if (currentIds.includes(categoryId)) {
              newIds = currentIds.filter(id => id !== categoryId);
          } else {
              newIds = [...currentIds, categoryId];
          }
          onUpdateItem({ ...existing, customCategoryIds: newIds });
      }
  };

  const handleOnlineSearch = async (overrideText?: string, isBackNav: boolean = false): Promise<BasicSearchResult | null> => {
    const queryToUse = overrideText || searchQuery;
    if (!queryToUse.trim() || isSearchingBasic) return null;
    
    if (!isBackNav && basicResult && basicResult.indonesian.toLowerCase() !== queryToUse.toLowerCase()) {
         setSearchHistory(prev => [...prev, basicResult.indonesian]);
    }
    
    if (overrideText) setSearchQuery(overrideText);
    
    setBasicResult(null);
    setDeepResult(null);
    setSearchedMnemonic(null); 
    setIsSearchingBasic(true);
    setIsSearchingDeep(false);
    setIsSaved(false);

    try {
        const basic = await searchBasicVocabulary(process.env.API_KEY || '', queryToUse);
        setBasicResult(basic);
        setIsSearchingBasic(false);
        return basic;
    } catch (e: any) {
        if (onApiError && onApiError(e)) {
            // Handled
        } else {
            console.warn("Search failed", e);
        }
        setIsSearchingBasic(false);
        setIsSearchingDeep(false);
        return null;
    }
  };

  const handleDeepSearch = async () => {
      if (!basicResult) return;
      setIsSearchingDeep(true);
      try {
          const res = await searchDeepAnalysis(process.env.API_KEY || '', basicResult.indonesian, 'ID');
          setDeepResult(res);
          if (res.idDetails?.mnemonics) {
              setSearchedMnemonic(res.idDetails.mnemonics);
              updateVocabMnemonic(basicResult.indonesian, res.idDetails.mnemonics);
          }
      } catch (e: any) {
          if (onApiError && onApiError(e)) {
              // Handled by global modal
          } else {
              console.error(e);
          }
      } finally {
          setIsSearchingDeep(false);
      }
  };

  const handleBack = () => {
     if (searchHistory.length === 0) return;
     const previousTerm = searchHistory[searchHistory.length - 1];
     setSearchHistory(prev => prev.slice(0, -1)); 
     handleOnlineSearch(previousTerm, true); 
  };

  const handleClearSearch = () => {
      setSearchQuery('');
      setSearchHistory([]); 
  };

  const handleRefreshMnemonic = async (word: string) => {
      setIsGeneratingMnemonic(true);
      try {
          const newMnemonic = await generateMnemonic(process.env.API_KEY || '', word);
          updateVocabMnemonic(word, newMnemonic);
          setEditingMnemonicId(null);
      } catch (e: any) {
          if (onApiError && onApiError(e)) return;
          console.error(e);
      } finally {
          setIsGeneratingMnemonic(false);
      }
  };

  const handleSaveToNotebook = (withFocus: boolean = false) => {
    if (!basicResult || !onSaveVocab) return;
    
    const newItem: VocabularyDisplay = {
        word: basicResult.indonesian,
        meaning: basicResult.chinese,
        exampleSentence: deepResult?.idDetails?.sentences?.[0]?.text || '',
        exampleMeaning: deepResult?.idDetails?.sentences?.[0]?.meaning || '',
        isFocus: withFocus
    };
    
    onSaveVocab([newItem]);
    setIsSaved(true);
    
    if (searchedMnemonic) {
        setTimeout(() => updateVocabMnemonic(newItem.word, searchedMnemonic), 100);
    }
  };

  const handleFinishRename = () => {
      if (editingCategoryId && newCategoryName.trim()) {
          onRenameCustomCategory(editingCategoryId, newCategoryName);
          setEditingCategoryId(null);
          setNewCategoryName('');
      } else {
          setEditingCategoryId(null);
      }
  };
  
  const handleConfirmNotebookCreation = () => {
      if (newCategoryName.trim() && onConfirmNewNotebook) {
          onConfirmNewNotebook(newCategoryName);
          setNewCategoryName('');
          setIsNamingNotebook(false);
      }
  };

  const handleCancelNotebookCreation = () => {
      if (onClearTempVocab) onClearTempVocab();
      setIsNamingNotebook(false);
      setNewCategoryName('');
  };

  // --- CONFIRMATION HANDLERS ---
  const requestDeleteWord = (word: string) => {
      setConfirmationState({
          type: 'DELETE_WORD',
          targetId: word,
          message: `确定要删除 "${word}" 吗？`
      });
  };

  const requestClearCategory = (catId: string) => {
      setConfirmationState({
          type: 'CLEAR_CATEGORY',
          targetId: catId,
          message: "确定要清空此分类下的所有内容吗？\n(此操作不可恢复)"
      });
  };

  const requestReloadCategory = (catId: string) => {
      setConfirmationState({
          type: 'RELOAD_CATEGORY',
          targetId: catId,
          message: "确定要重新提取此分类的单词吗？\n(将恢复默认单词)"
      });
  };

  const requestDeleteCustomCategory = (id: string) => {
      setConfirmationState({
          type: 'DELETE_CUSTOM_CAT',
          targetId: id,
          message: "确定要删除这个单词本吗？\n(包含的专用单词也将被删除)"
      });
  };

  const confirmAction = () => {
      if (!confirmationState) return;
      const { type, targetId } = confirmationState;

      if (type === 'DELETE_WORD') {
          onDeleteItem(targetId);
      } else if (type === 'CLEAR_CATEGORY') {
          if (onClearCategory) onClearCategory(targetId);
      } else if (type === 'RELOAD_CATEGORY') {
          if (onReloadCategory) onReloadCategory(targetId);
      } else if (type === 'DELETE_CUSTOM_CAT') {
          onDeleteCustomCategory(targetId);
      }

      setConfirmationState(null);
  };

  // Render Helpers
  const renderMnemonicSection = (word: string, currentMnemonic: string | undefined, contextId: string) => {
    const isEditing = editingMnemonicId === contextId;
    return (
        <div className="bg-amber-50 p-3 rounded-lg border border-amber-100 mt-2 relative group animate-in slide-in-from-top-2">
            <div className="flex justify-between items-start mb-1">
                <div className="flex items-center gap-1.5 text-amber-600">
                    <Lightbulb size={12} />
                    <span className="text-[10px] font-bold uppercase">联想记忆 (Jembatan Keledai)</span>
                </div>
                <div className="flex gap-1">
                    {isEditing ? (
                        <button onClick={() => { updateVocabMnemonic(word, mnemonicText); setEditingMnemonicId(null); }} className="p-1 text-emerald-600"><Save size={14}/></button>
                    ) : (
                        <button onClick={() => { setMnemonicText(currentMnemonic || ''); setEditingMnemonicId(contextId); }} className="p-1 text-slate-400 hover:text-amber-600"><Edit3 size={14}/></button>
                    )}
                    <button onClick={() => handleRefreshMnemonic(word)} disabled={isGeneratingMnemonic} className="p-1 text-slate-400 hover:text-amber-600"><RefreshCw size={14} className={isGeneratingMnemonic ? 'animate-spin' : ''}/></button>
                </div>
            </div>
            {isEditing ? (
                <textarea value={mnemonicText} onChange={(e) => setMnemonicText(e.target.value)} className="w-full text-sm p-2 rounded border border-amber-200 outline-none bg-white" rows={2} />
            ) : (
                <p className="text-slate-800 text-sm leading-relaxed">{currentMnemonic || <span className="text-slate-400 italic">点击刷新生成...</span>}</p>
            )}
        </div>
    );
  };

  const renderSearchResult = () => {
    if (!basicResult) return null;
    const existingItem = safeItemsProp.find(i => i.word.toLowerCase() === basicResult.indonesian.toLowerCase());
    const mnemonicToShow = searchedMnemonic || existingItem?.mnemonic;

    return (
        <div className="mt-0 mb-4 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
            {/* Level 1: Basic Info */}
            <div className="p-4 bg-gradient-to-r from-indigo-50 to-white border-b border-indigo-50 relative">
                
                {/* Actions: Vertical Column on Right */}
                <div className="absolute top-3 right-3 flex flex-col gap-2 z-20">
                    
                    {/* Add to Notebook */}
                    <button
                        onClick={() => handleSaveToNotebook(false)}
                        disabled={isSaved || !!existingItem}
                        className={`p-2 rounded-full transition-all shadow-sm border ${
                            isSaved || existingItem
                            ? 'bg-emerald-100 text-emerald-600 border-emerald-200' 
                            : 'bg-white text-indigo-500 border-slate-100 hover:bg-indigo-50 hover:text-indigo-600'
                        }`}
                        title="添加到单词本"
                    >
                        {(isSaved || existingItem) ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                    </button>

                    {/* Level 2: Deep Analysis Button */}
                    <button
                        onClick={handleDeepSearch}
                        disabled={isSearchingDeep}
                        className={`p-2 rounded-full transition-all shadow-sm border ${
                            deepResult
                            ? 'bg-amber-100 text-amber-600 border-amber-200' 
                            : 'bg-white text-slate-400 border-slate-100 hover:text-amber-500 hover:text-amber-500 hover:bg-amber-50'
                        }`}
                        title="详细解释 (Deep Analysis)"
                    >
                        {isSearchingDeep ? (
                            <Loader2 size={18} className="animate-spin text-amber-500" />
                        ) : (
                            <Sparkles size={18} className={deepResult ? 'fill-amber-500 text-amber-500' : ''} />
                        )}
                    </button>

                </div>
                
                <div className="relative z-10 flex justify-between items-start pr-12">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h3 
                                onClick={() => handleOnlineSearch(basicResult.indonesian)}
                                className="text-2xl font-black text-indigo-700 cursor-pointer decoration-indigo-300 underline underline-offset-4 decoration-dotted hover:text-indigo-900 transition-colors"
                                title="点击搜索此词"
                            >
                                {basicResult.indonesian}
                            </h3>
                            <button 
                                onClick={() => playAudio(basicResult.indonesian, 'search_main')}
                                className={`p-1.5 rounded-full transition-colors ${playingId === 'search_main' ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-slate-400 hover:text-indigo-500 shadow-sm border border-slate-100'}`}
                            >
                                {playingId === 'search_main' ? <Pause size={16} /> : <Volume2 size={16} />}
                            </button>
                        </div>
                        <p 
                            onClick={() => handleOnlineSearch(basicResult.chinese)}
                            className="text-lg font-bold text-slate-700 cursor-pointer decoration-slate-300 underline underline-offset-4 decoration-dotted hover:text-indigo-600 transition-colors inline-block"
                            title="点击搜索中文"
                        >
                            {basicResult.chinese}
                        </p>
                        <p className="text-sm font-medium text-slate-400 flex items-center gap-1">
                            <span className="uppercase text-[10px] bg-slate-100 px-1 rounded border border-slate-200">{basicResult.partOfSpeech || '单词'}</span>
                            <span 
                                onClick={() => playAudio(basicResult.english, 'search_en', 'en')}
                                className="cursor-pointer decoration-slate-300 underline underline-offset-2 decoration-dotted hover:text-indigo-500 transition-all"
                                title="点击播放英语发音"
                            >
                                {basicResult.english}
                            </span>
                        </p>
                    </div>
                </div>
            </div>
            
            {/* Manual Mnemonic Display inside Basic Info Card if exists */}
            {mnemonicToShow && (
                <div className="px-4 pb-4">
                     {renderMnemonicSection(basicResult.indonesian, mnemonicToShow, 'search_mn_manual')}
                </div>
            )}

            {/* Level 2: Deep Analysis (RENDER IF DATA EXISTS) */}
            {deepResult?.idDetails && (
                <div className="p-4 space-y-4 pt-2 border-t border-slate-100 bg-slate-50/30">
                    {/* Phrases, Sentences, Synonyms (Keep existing rendering logic) */}
                    {deepResult.idDetails.commonPhrases && deepResult.idDetails.commonPhrases.length > 0 && (
                        <div>
                            <div className="flex items-center gap-1.5 text-slate-400 mb-2">
                                <MessageCircle size={12} />
                                <span className="text-[10px] font-bold uppercase">常用口语 (Frasa)</span>
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                                {deepResult.idDetails.commonPhrases.slice(0, 3).map((phrase, idx) => (
                                    <div key={idx} className="bg-slate-50 p-2 rounded flex items-center justify-between border border-slate-100">
                                        <div className="flex-1">
                                            <div className="text-sm font-medium text-slate-800">{phrase.phrase}</div>
                                            <div className="text-xs text-slate-500">{phrase.meaning}</div>
                                        </div>
                                        <button 
                                            onClick={() => playAudio(phrase.phrase, `search_phrase_${idx}`)}
                                            className={`p-1.5 rounded-full ml-2 transition-colors ${playingId === `search_phrase_${idx}` ? 'bg-indigo-100 text-indigo-600' : 'text-slate-300 hover:text-indigo-500'}`}
                                        >
                                            <Volume2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {/* Sentences */}
                    {deepResult.idDetails.sentences?.length > 0 && (
                          <div>
                              <div className="text-xs font-bold text-slate-400 uppercase mb-2">例句</div>
                              <div className="space-y-2">
                                  {deepResult.idDetails.sentences.slice(0, 2).map((s, idx) => (
                                      <div key={idx} className="bg-white p-2 rounded-lg border border-slate-200 text-sm relative group">
                                          <button 
                                            onClick={() => playAudio(s.text, `search_sent_${idx}`)}
                                            className="absolute right-2 top-2 opacity-50 hover:opacity-100"
                                          >
                                              <Volume2 size={14} className="text-indigo-500" />
                                          </button>
                                          <div className="font-medium text-slate-700 pr-6">{s.text}</div>
                                          <div className="text-slate-500 text-xs mt-1">{s.meaning}</div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}
                </div>
            )}
        </div>
    );
  };

  const renderList = () => (
    <div className="space-y-2 pb-4">
       {filteredItems.length === 0 ? (
          !basicResult && (
              <div className="text-center text-slate-400 mt-10">
                 <Book className="w-12 h-12 mx-auto mb-2 opacity-20" />
                 <p>{searchQuery ? '未找到该单词' : '此分类下暂无单词'}</p>
                 {searchQuery && (
                     <button onClick={() => handleOnlineSearch()} className="mt-4 text-indigo-600 font-bold text-sm flex items-center gap-1 mx-auto"><Globe size={14} />网络搜索 "{searchQuery}"</button>
                 )}
              </div>
          )
       ) : (
         filteredItems.map((item, index) => {
            const wordKey = `list_${index}_${item.word}`;
            const isExpanded = expandedItems.has(wordKey);
            const hasDetails = !!(item.mnemonic || item.exampleSentence);
            
            return (
              <div key={wordKey} className="bg-white p-3.5 rounded-lg shadow-sm border border-slate-100 hover:border-indigo-300 transition-all" onClick={() => setExpandedItems(prev => { const n = new Set(prev); if(n.has(wordKey)) n.delete(wordKey); else n.add(wordKey); return n; })}>
                <div className="flex justify-between items-center gap-3">
                   <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h3 
                              onClick={(e) => { e.stopPropagation(); handleOnlineSearch(item.word); }}
                              className="text-base font-bold text-indigo-700 truncate cursor-pointer hover:underline decoration-indigo-300 decoration-dotted underline-offset-2"
                            >
                              {item.word}
                            </h3>
                            {isDue(item) && <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded">复习</span>}
                        </div>
                        <p className="text-sm text-slate-600 truncate">{item.meaning}</p>
                   </div>
                   <div className="flex items-center gap-2 shrink-0">
                      
                      {/* ASSIGNMENT BUTTON */}
                      <div className="relative">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setAssignmentWord(assignmentWord === item.word ? null : item.word); }}
                            className={`p-2 rounded-full transition-colors ${item.customCategoryIds && item.customCategoryIds.length > 0 ? 'text-indigo-500 bg-indigo-50' : 'text-slate-300 hover:bg-slate-50'}`}
                          >
                            <FolderPlus size={16} />
                          </button>
                          
                          {/* Assignment Popup */}
                          {assignmentWord === item.word && (
                              <div 
                                className="absolute right-0 top-full mt-1 w-48 bg-white border border-slate-100 shadow-xl rounded-xl z-50 p-2 animate-in fade-in zoom-in-95"
                                onClick={(e) => e.stopPropagation()}
                              >
                                  {/* ... Popup Content ... */}
                                  {customCategories.map(cat => (
                                      <button
                                        key={cat.id}
                                        onClick={() => handleToggleCustomCategory(item.word, cat.id)}
                                        className={`w-full text-left px-2 py-1.5 rounded text-xs font-bold flex items-center justify-between ${item.customCategoryIds?.includes(cat.id) ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                      >
                                          <span className="truncate">{cat.name}</span>
                                          {item.customCategoryIds?.includes(cat.id) && <Check size={12} />}
                                      </button>
                                  ))}
                              </div>
                          )}
                          {assignmentWord === item.word && (
                              <div className="fixed inset-0 z-40" onClick={(e) => {e.stopPropagation(); setAssignmentWord(null);}}></div>
                          )}
                      </div>

                      <button 
                        onClick={(e) => { e.stopPropagation(); handleToggleFocus(item.word); }}
                        className={`p-2 rounded-full transition-colors`}
                      >
                         <Star size={18} className={`text-amber-500 ${item.isFocus ? 'fill-amber-500' : ''}`} />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); playAudio(item.word, wordKey); }} className="p-2 rounded-full bg-slate-50 hover:bg-emerald-50 text-emerald-600">
                         {playingId === wordKey ? <Pause size={14} /> : <Volume2 size={14} />}
                      </button>
                      <ChevronDown size={16} className={`text-slate-300 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                   </div>
                </div>
                {isExpanded && (
                    <div className="mt-3 pt-2 border-t border-slate-50 animate-in slide-in-from-top-1 cursor-default" onClick={(e) => e.stopPropagation()}>
                        {item.mnemonic && renderMnemonicSection(item.word, item.mnemonic, `mn_${wordKey}`)}
                        {item.exampleSentence && (
                            <div className="mt-2 bg-slate-50 p-2 rounded text-sm">
                                <div className="flex items-start gap-2">
                                    <button onClick={() => playAudio(item.exampleSentence!, `ex_${wordKey}`)} className="mt-0.5 text-emerald-600"><Volume2 size={12}/></button>
                                    <div><p className="text-slate-800">"{item.exampleSentence}"</p><p className="text-slate-500 text-xs">{item.exampleMeaning}</p></div>
                                </div>
                            </div>
                        )}
                        {/* RESTORED DELETE BUTTON WITH CONFIRMATION */}
                        <button 
                            onClick={() => requestDeleteWord(item.word)} 
                            className="mt-2 text-xs text-red-400 flex items-center gap-1 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors w-full justify-end"
                        >
                            <Trash2 size={12}/> 删除单词 (Hapus)
                        </button>
                    </div>
                )}
              </div>
            );
         })
       )}
    </div>
  );

  const renderCategories = () => {
       const allSystemCats = categories; 
       
       const isCustomCategory = customCategories.some(c => c.id === selectedCategory);
       const showClear = ['focus', 'history', 'tts'].includes(selectedCategory) || isCustomCategory;
       const showRestore = ['all', 'learning', 'chat'].includes(selectedCategory);

       return (
       <div className="flex items-start gap-2 px-4 mb-2 pb-1">
           {/* FIXED LEFT SECTION */}
           <div className="flex flex-col gap-2 shrink-0 border-r border-slate-100 pr-2 mr-1 w-12">
                {/* Row 1: Import (Icon Only) */}
                <div className="h-10 flex items-center justify-center w-full">
                    {onNavigateToImport && (
                        <button 
                                onClick={onNavigateToImport}
                                className="w-10 h-10 rounded-full flex items-center justify-center border border-indigo-200 bg-white text-indigo-600 shadow-sm hover:bg-indigo-50 transition-all active:scale-95"
                                title="导入"
                        >
                                <Import size={20} />
                        </button>
                    )}
                </div>

                {/* Row 2: Actions (Trash / Refresh) */}
                <div className="h-10 flex items-center justify-center w-full">
                    {showClear && onClearCategory && (
                        <button 
                                onClick={() => requestClearCategory(selectedCategory)}
                                className="flex items-center justify-center w-10 h-10 rounded-full border border-red-200 bg-red-50 text-red-500 shadow-sm hover:bg-red-100 transition-all active:scale-95"
                                title="全部清空"
                        >
                                <Trash2 size={18} />
                        </button>
                    )}
                    {showRestore && onReloadCategory && (
                        <button 
                                onClick={() => requestReloadCategory(selectedCategory)}
                                className="flex items-center justify-center w-10 h-10 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm hover:bg-emerald-100 transition-all active:scale-95"
                                title="重新提取"
                        >
                                <RefreshCw size={18} />
                        </button>
                    )}
                </div>
           </div>

           {/* SCROLLABLE RIGHT SECTION */}
           <div className="flex-1 flex flex-col gap-2 min-w-0 overflow-hidden">
                {/* Row 1: System Categories (Including Star & History) */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar h-10">
                    {allSystemCats.map(cat => {
                        const isSelected = selectedCategory === cat.id;
                        
                        // Icon-only styling for Star AND History
                        if (cat.id === 'focus' || cat.id === 'history') {
                             const isHistory = cat.id === 'history';
                             return (
                                <button
                                    key={cat.id}
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`
                                        h-10 w-10 rounded-full flex items-center justify-center transition-all border flex-shrink-0
                                        ${isSelected 
                                            ? (isHistory ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-400 shadow-sm' : 'bg-amber-50 border-amber-300 ring-2 ring-amber-400 shadow-sm')
                                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'}
                                    `}
                                    title={isHistory ? "历史" : "重点"}
                                >
                                    <cat.icon size={20} className={isHistory ? 'text-indigo-500' : 'text-amber-500 fill-amber-500'} />
                                </button>
                             )
                        }

                        return (
                        <button
                                key={cat.id}
                                onClick={() => setSelectedCategory(cat.id)}
                                className={`
                                    h-10 px-3 rounded-full text-xs font-bold whitespace-nowrap transition-all border flex items-center justify-center gap-1.5 flex-shrink-0
                                    ${isSelected 
                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-105' 
                                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300'}
                                `}
                        >
                            {cat.icon && <cat.icon size={12} />}
                            {cat.label}
                        </button>
                        )
                    })}
                </div>

                {/* Row 2: Custom Categories */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar h-10">
                    {customCategories.length === 0 && (
                        <span className="text-xs text-slate-400 italic px-2">暂无自定义本</span>
                    )}
                    
                    {customCategories.map(cat => {
                        const isSelected = selectedCategory === cat.id;
                        const isEditingThis = editingCategoryId === cat.id;

                        if (isEditingThis) {
                             return (
                                <div key={cat.id} className="flex items-center gap-1 animate-in fade-in h-10">
                                    <input 
                                        autoFocus
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        className="w-24 text-xs p-1.5 rounded border border-orange-300 outline-none h-full"
                                        onKeyDown={(e) => e.key === 'Enter' && handleFinishRename()}
                                    />
                                    <button onClick={handleFinishRename} className="p-1 h-full aspect-square flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded border border-emerald-200"><Check size={14} /></button>
                                </div>
                             );
                        }

                        return (
                            <div key={cat.id} className="group relative flex items-center h-10">
                                <button
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`
                                            h-full px-3 rounded-full text-xs font-bold whitespace-nowrap transition-all border flex items-center justify-center gap-1.5 flex-shrink-0
                                            ${isSelected 
                                                ? 'bg-orange-500 text-white border-orange-500 shadow-md pr-1.5' 
                                                : 'bg-white text-slate-500 border-slate-200 hover:border-orange-200'}
                                        `}
                                >
                                    <Folder size={12} />
                                    {cat.name}
                                    
                                    {/* Inline Actions */}
                                    {isSelected && !isEditingThis && (
                                        <div className="flex items-center gap-1 ml-1 pl-1 border-l border-white/20">
                                             <div onClick={(e) => { e.stopPropagation(); setEditingCategoryId(cat.id); setNewCategoryName(cat.name); }} className="p-1 hover:bg-white/20 rounded-full" title="重命名">
                                                <Pencil size={12} />
                                             </div>
                                             <div onClick={(e) => { e.stopPropagation(); requestDeleteCustomCategory(cat.id); }} className="p-1 hover:bg-white/20 rounded-full" title="删除">
                                                <Trash2 size={12} />
                                             </div>
                                        </div>
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
           </div>
       </div>
  )};
  
  const isReverse = cardDirection === 'CN_TO_ID';
  const displayFront = isReverse ? currentCard?.meaning : currentCard?.word;
  const displayBack = isReverse ? currentCard?.word : currentCard?.meaning;
  
  const currentSessionCount = currentCard ? (sessionCounts.get(currentCard.word) || 0) : 0;

  return (
    <div className="flex flex-col h-full bg-slate-50 fixed inset-0 z-50">
        
        {toastMessage && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-slate-800/90 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg z-[60] animate-in fade-in slide-in-from-top-4 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-400" />
                {toastMessage}
            </div>
        )}

        {/* --- CONFIRMATION MODAL --- */}
        {confirmationState && (
            <div className="absolute inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl p-6 flex flex-col gap-4 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                            <AlertTriangle size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">请确认</h3>
                    </div>
                    
                    <p className="text-sm text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                        {confirmationState.message}
                    </p>

                    <div className="flex gap-2 mt-2">
                        <button 
                            onClick={() => setConfirmationState(null)}
                            className="flex-1 py-3 text-slate-500 font-bold bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmAction}
                            className="flex-1 py-3 text-white font-bold bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-md shadow-red-200"
                        >
                            确认
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* --- NAMING MODAL (Auto-triggered) --- */}
        {isNamingNotebook && (
            <div className="absolute inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl p-6 flex flex-col gap-4 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center">
                            <FolderPlus size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">保存到新单词本</h3>
                    </div>
                    
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">单词本名称 (Nama Notebook)</label>
                        <input 
                            autoFocus
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            placeholder="例如: 旅游常用语"
                            className="w-full p-3 bg-slate-50 border-2 border-violet-100 rounded-xl outline-none focus:border-violet-500 font-bold text-slate-700"
                            onKeyDown={(e) => e.key === 'Enter' && handleConfirmNotebookCreation()}
                        />
                        <p className="text-xs text-slate-400 mt-2 text-right">包含 {extractedBuffer?.length || 0} 个单词</p>
                    </div>

                    <div className="flex gap-2 mt-2">
                        <button 
                            onClick={handleCancelNotebookCreation}
                            className="flex-1 py-3 text-slate-500 font-bold bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={handleConfirmNotebookCreation}
                            disabled={!newCategoryName.trim()}
                            className="flex-1 py-3 text-white font-bold bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors disabled:opacity-50 shadow-md shadow-violet-200"
                        >
                            保存
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* HEADER */}
        <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-3">
                <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft className="w-6 h-6 text-slate-500" />
                </button>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Book className="w-5 h-5 text-indigo-600" />
                    单词本 (Kamus)
                </h2>
            </div>
            <div className="w-10"></div>
        </div>

        {!activeScenarioId && (
            <>
                <div className="flex border-b border-slate-100 bg-white shrink-0">
                    <button onClick={() => setActiveTab('review')} className={`flex-1 py-3 text-sm font-bold border-b-2 ${activeTab === 'review' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>今日复习 ({dueCount})</button>
                    <button onClick={() => setActiveTab('library')} className={`flex-1 py-3 text-sm font-bold border-b-2 ${activeTab === 'library' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>完整单词本</button>
                </div>
                <div className="p-4 bg-white border-b border-slate-100 pb-2 shrink-0">
                    <div className="relative mb-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input type="text" placeholder="搜索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleOnlineSearch()} className="w-full pl-9 pr-24 py-2 bg-slate-100 rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                        
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                            {searchQuery && (
                                <button 
                                    onClick={handleClearSearch} 
                                    className="text-red-500 bg-red-50 p-1.5 hover:bg-red-100 rounded-full transition-all shadow-sm border-2 border-red-200 hover:scale-105" 
                                    title="清除"
                                >
                                    <X size={18} strokeWidth={3}/>
                                </button>
                            )}
                            {searchHistory.length > 0 && (
                                <button onClick={handleBack} className="text-indigo-500 p-1 hover:bg-indigo-50 rounded-full" title="返回上一步">
                                    <Undo2 size={16}/>
                                </button>
                            )}
                        </div>
                    </div>
                    
                    {!searchQuery && renderCategories()}
                </div>
            </>
        )}

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
            {searchQuery && (
                <>
                    {renderSearchResult()}
                    {isSearchingBasic && <div className="mt-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin text-indigo-500"/> 正在搜索网络...</div>}
                </>
            )}

            {activeTab === 'review' && !searchQuery ? (
                currentCard ? (
                    <div className="flex flex-col h-full p-4 pb-6">
                        
                        <div 
                            className="bg-white w-full flex-1 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-between relative transition-all cursor-pointer group overflow-hidden"
                            onClick={() => !isFlipped && setIsFlipped(true)}
                        >
                            {/* TOP CONTROL BAR */}
                            <div className="w-full flex justify-between items-start p-4 z-20 shrink-0 bg-gradient-to-b from-white to-transparent pb-6">
                                {/* Left: Stats */}
                                <div className="flex flex-col items-start gap-1 mt-1">
                                    {(currentCard.failureCount || 0) > 0 && (
                                        <div className="flex items-center gap-1 text-[10px] font-bold text-red-300 bg-red-50 px-2 py-0.5 rounded-full">
                                            <AlertTriangle size={10} />
                                            Err: {currentCard.failureCount}/5
                                        </div>
                                    )}
                                    <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 bg-indigo-50 px-2 py-0.5 rounded-full">
                                        <Layers size={10} />
                                        {Math.min(currentSessionCount + 1, 2)}/2
                                    </div>
                                </div>

                                {/* Center: Super Memory Switch */}
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setIsMixedMode(!isMixedMode); }}
                                    className={`
                                        px-2.5 py-1 rounded-full text-[9px] font-black tracking-widest uppercase transition-all shadow-sm
                                        flex items-center gap-1
                                        ${isMixedMode 
                                            ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-violet-200 ring-2 ring-white scale-105' 
                                            : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}
                                    `}
                                >
                                    <Zap size={10} className={isMixedMode ? 'fill-yellow-300 text-yellow-300' : ''} />
                                    {isMixedMode ? 'SUPER ON' : 'SUPER OFF'}
                                </button>

                                {/* Right: Star */}
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleToggleFocus(currentCard.word); }}
                                    className={`p-1 rounded-full transition-colors`}
                                >
                                    <Star size={22} className={`text-amber-500 ${currentCard.isFocus ? 'fill-amber-500' : ''}`} />
                                </button>
                            </div>

                            {/* MAIN CONTENT AREA */}
                            <div className="flex-1 flex flex-col items-center justify-center w-full px-6 overflow-hidden pt-10">
                                <h2 
                                    className={`font-black text-indigo-700 transition-all leading-tight text-center break-words w-full ${isReverse ? 'text-3xl md:text-4xl' : 'text-5xl md:text-6xl'}`}
                                >
                                    {displayFront}
                                </h2>
                            </div>

                            {/* FLIPPED CONTENT (BACK) */}
                            {isFlipped ? (
                                <div className="w-full bg-slate-50/90 border-t border-slate-100 p-5 animate-in slide-in-from-bottom-6 backdrop-blur-sm rounded-b-3xl flex flex-col items-center gap-4">
                                    {/* Answer Text */}
                                    <div className="w-full text-center">
                                        <p className="text-xl text-slate-800 font-bold leading-relaxed break-words">{displayBack}</p>
                                    </div>

                                    {/* Audio Button */}
                                    <button 
                                        onClick={(e) => { 
                                            e.stopPropagation(); 
                                            playAudio(currentCard.word, `review_back_${currentCard.word}`); 
                                        }}
                                        className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center hover:bg-indigo-200 transition-colors shadow-sm shrink-0"
                                    >
                                        <Volume2 size={24} />
                                    </button>

                                    {/* Mnemonic */}
                                    {currentCard.mnemonic && (
                                        <div className="w-full bg-amber-100/50 text-amber-800 text-sm p-3 rounded-lg border border-amber-200 flex items-start gap-2 text-left shadow-sm">
                                            <Lightbulb size={16} className="shrink-0 mt-0.5 text-amber-600" />
                                            <span className="leading-relaxed font-medium">{currentCard.mnemonic}</span>
                                        </div>
                                    )}
                                    
                                    {/* Buttons */}
                                    <div className="grid grid-cols-2 gap-3 w-full">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleRate(GRADE.AGAIN); }} 
                                            className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl bg-white text-red-500 hover:bg-red-50 transition-colors border border-red-100 shadow-sm"
                                        >
                                            <span className="font-bold text-base">忘记 (Lupa)</span>
                                            <span className="text-[10px] opacity-60">稍后重现</span>
                                        </button>
                                        
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleRate(GRADE.EASY); }} 
                                            className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl bg-white text-emerald-600 hover:bg-emerald-50 transition-colors border border-emerald-100 shadow-sm"
                                        >
                                            <span className="font-bold text-base">简单 (Ingat)</span>
                                            <span className="text-[10px] opacity-60">
                                                {currentSessionCount < 1 ? "继续加深" : "完成"}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="pb-8 pt-4 w-full text-center text-slate-300 text-sm font-bold animate-pulse flex justify-center items-center gap-2">
                                    点击卡片查看答案
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 p-8">
                        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                             <Check className="w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-1">今日复习完成!</h3>
                        <p className="text-slate-500 mb-8">Selesai untuk hari ini</p>
                        
                        <div className="w-full max-w-xs space-y-3">
                            {sessionReviewedWords.size > 0 ? (
                                <button 
                                    onClick={handleRestartSession} 
                                    className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-md hover:bg-indigo-700 flex items-center justify-center gap-2 transition-all"
                                >
                                    <RotateCcw size={18} />
                                    再来一轮 (Ulangi)
                                </button>
                            ) : (
                                <button 
                                    onClick={handleStartRandomSession} 
                                    className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-md hover:bg-indigo-700 flex items-center justify-center gap-2 transition-all"
                                >
                                    <Sparkles size={18} />
                                    随机练习20个 (Mulai)
                                </button>
                            )}
                        </div>
                    </div>
                )
            ) : (
                renderList()
            )}
        </div>
    </div>
  );
}