import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Play, Pause, Sparkles, Upload, Repeat, Undo2, Loader2, CheckCircle, Volume2, Square, Info } from 'lucide-react';
import { UserSettings, VocabularyDisplay } from '../types';
import { cancelTTS, playSegmentedTTS } from '../services/geminiService';
import { parseSegments, TTSSegment } from '../services/nativeTtsService';

interface TTSToolProps {
  onBack: () => void;
  settings: UserSettings;
  onSaveVocab?: (items: VocabularyDisplay[]) => void;
  autoTriggerImport?: boolean;
  onImportTriggered?: () => void;
  onExtractToNewNotebook?: (items: VocabularyDisplay[]) => void;
}

interface HistoryState {
  stack: string[];
  index: number;
}

const TTSTool: React.FC<TTSToolProps> = ({ 
  onBack, 
  settings, 
  onSaveVocab,
  autoTriggerImport,
  onImportTriggered,
  onExtractToNewNotebook
}) => {
  const initialText = localStorage.getItem('tts_tool_text') || '';
  const [text, setText] = useState(initialText);
  
  const [historyState, setHistoryState] = useState<HistoryState>(() => ({
    stack: initialText ? ['', initialText] : [''],
    index: initialText ? 1 : 0
  }));

  const lastHistoryRef = useRef(initialText);
  const historyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(null);
  
  const [segments, setSegments] = useState<TTSSegment[]>([]);

  const playLockRef = useRef(false); 
  const isLoopingRef = useRef(isLooping);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // New state for import guidance
  const [showImportGuideModal, setShowImportGuideModal] = useState(false);
  const isAutoImportFlow = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Karaoke mode is active if playing OR if we are paused at a specific segment
  const isKaraokeMode = isPlaying || activeSegmentIndex !== null;
  
  useEffect(() => {
    const current = historyState.stack[historyState.index];
    if (current !== undefined) {
      lastHistoryRef.current = current;
    }
  }, [historyState]);

  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  useEffect(() => {
      const newSegments = parseSegments(text);
      setSegments(newSegments);
      localStorage.setItem('tts_tool_text', text);
      // Only stop if the text actually changed structurally, 
      // but here we just stop to be safe when editing.
      if (isKaraokeMode) stopPlayback();
  }, [text]);

  useEffect(() => {
    return () => {
      stopPlayback();
      if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
    };
  }, []);

  // Handle auto-trigger from parent
  useEffect(() => {
      if (autoTriggerImport) {
          isAutoImportFlow.current = true;
          // Trigger file picker
          if (fileInputRef.current) {
              fileInputRef.current.click();
          }
          // Reset the trigger in parent to avoid loops
          if (onImportTriggered) onImportTriggered();
      }
  }, [autoTriggerImport]);

  const startPlaybackSequence = (fromIndex: number = 0) => {
    if (segments.length === 0 || playLockRef.current) return;
    
    playLockRef.current = true;
    setIsPlaying(true);
    setActiveSegmentIndex(fromIndex);

    playSegmentedTTS(
        segments,
        fromIndex,
        settings.speed,
        () => {
             setIsPlaying(true);
             playLockRef.current = false;
        }, 
        () => {
            if (isLoopingRef.current) {
                setTimeout(() => {
                    startPlaybackSequence(0);
                }, 500);
            } else {
                setIsPlaying(false);
                setActiveSegmentIndex(null); // Clear index when finished naturally
                playLockRef.current = false;
            }
        },
        (index) => {
            setActiveSegmentIndex(index);
        },
        settings.gender // Pass current gender setting
    );
  };

  const handleTogglePlay = () => {
      if (isPlaying) {
          // PAUSE
          playLockRef.current = false;
          cancelTTS();
          setIsPlaying(false);
          // NOTE: We DO NOT clear activeSegmentIndex here. 
          // This allows us to "Resume" from the current highlight.
      } else {
          // PLAY / RESUME
          // If we have an active index, resume from there. Otherwise start from 0.
          const resumeIndex = activeSegmentIndex !== null && activeSegmentIndex < segments.length 
              ? activeSegmentIndex 
              : 0;
          
          startPlaybackSequence(resumeIndex);
      }
  };

  const handleSegmentClick = (index: number) => {
      const seg = segments[index];
      if (seg.isNewline) return;

      // Force stop current stream but keep context to restart immediately
      playLockRef.current = false;
      cancelTTS();
      
      setTimeout(() => {
          startPlaybackSequence(index);
      }, 50);
  };

  // Fully stop and reset to Edit mode
  const stopPlayback = () => {
    playLockRef.current = false; 
    cancelTTS(); 
    setIsPlaying(false);
    setActiveSegmentIndex(null); // This clears the position and exits Karaoke mode
  };

  const handleTextChange = (newText: string) => {
    setText(newText);
    
    if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
    
    historyTimeoutRef.current = setTimeout(() => {
      if (newText !== lastHistoryRef.current) {
        setHistoryState(prev => {
          const newStack = prev.stack.slice(0, prev.index + 1);
          newStack.push(newText);
          if (newStack.length > 20) newStack.shift();
          return {
            stack: newStack,
            index: newStack.length - 1
          };
        });
      }
    }, 1000);
  };

  const handleUndo = () => {
    if (historyState.index > 0) {
      const newIndex = historyState.index - 1;
      const previousText = historyState.stack[newIndex];
      setText(previousText);
      setHistoryState(prev => ({ ...prev, index: newIndex }));
      lastHistoryRef.current = previousText;
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
          const content = ev.target?.result as string;
          if(content) {
              handleTextChange(content);
              // Reset file input value to allow re-importing same file
              if (fileInputRef.current) fileInputRef.current.value = '';
              
              // If this was triggered via the auto-flow, show the guide modal
              if (isAutoImportFlow.current) {
                  setShowImportGuideModal(true);
                  isAutoImportFlow.current = false; // Reset flow
              }
          }
      };
      reader.onerror = () => {
          alert("导入文件失败");
          isAutoImportFlow.current = false;
      };
      reader.readAsText(file);
    } else {
        // Cancelled picker
        isAutoImportFlow.current = false;
    }
  };

  const handleSmartExtract = () => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    setTimeout(() => {
        try {
            const words = text.match(/\b[a-zA-Z]+(?:-[a-zA-Z]+)*\b/g);
            if (!words || words.length === 0) {
                alert("未发现有效单词 (Tidak ada kata)");
                setIsAnalyzing(false);
                return;
            }
            const uniqueMap = new Map<string, string>();
            words.forEach(w => {
                const lower = w.toLowerCase();
                if (lower.length >= 2 && !uniqueMap.has(lower)) {
                    uniqueMap.set(lower, w);
                }
            });
            const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
            const vocab: VocabularyDisplay[] = Array.from(uniqueMap.values()).map(word => {
                const esc = word.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
                const regex = new RegExp(`\\b${esc}\\b`, 'i');
                const example = sentences.find(s => regex.test(s))?.trim() || "";
                return {
                    word: word,
                    meaning: "未翻译 (Belum ada arti)", 
                    exampleSentence: example,
                    exampleMeaning: ""
                };
            });
            
            if (vocab.length > 0) {
                // If the new handler is provided, use it (create notebook flow)
                if (onExtractToNewNotebook) {
                    onExtractToNewNotebook(vocab);
                } else if (onSaveVocab) {
                    // Fallback to old behavior
                    onSaveVocab(vocab);
                    alert(`成功提取 ${vocab.length} 个单词`);
                }
            } else {
                alert("未发现有效单词");
            }
        } catch (e) {
            console.error("Extraction failed", e);
            alert("提取失败");
        } finally {
            setIsAnalyzing(false);
        }
    }, 500);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      
      {/* Header (Fixed) */}
      <div className="bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-500" />
          </button>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-indigo-600" />
            文字转语音
          </h2>
        </div>
        
        <div className="flex items-center gap-2">
           {/* Hidden Input outside button */}
           <input 
               type="file" 
               ref={fileInputRef} 
               accept=".txt" 
               className="hidden" 
               onChange={handleFileImport}
           />
           <button 
             onClick={() => fileInputRef.current?.click()}
             className="p-2 text-slate-500 hover:bg-slate-100 rounded-full"
             title="Import TXT"
           >
             <Upload size={20} />
           </button>
           
           <button 
             onClick={handleUndo}
             disabled={historyState.index <= 0}
             className={`p-2 rounded-full transition-colors ${
               historyState.index > 0 ? 'text-slate-500 hover:bg-slate-100' : 'text-slate-300 cursor-not-allowed'
             }`}
             title="Undo"
           >
             <Undo2 size={20} />
           </button>
        </div>
      </div>

      {/* Content Layout - Fixed Viewport */}
      <div className="flex-1 flex flex-col p-4 gap-4 max-w-2xl mx-auto w-full min-h-0">
        
        {/* Editor Card / Karaoke Display - Grows to fill space */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col relative flex-1 min-h-0">
            {/* Scrollable Container (Inside the fixed card) */}
            <div className="absolute inset-0 p-6 overflow-y-auto">
                {isKaraokeMode ? (
                    /* Karaoke Mode: STRICT whitespace-pre-wrap to preserve layout + SCROLL */
                    <div className="w-full text-lg leading-relaxed text-slate-700 whitespace-pre-wrap font-sans pb-10">
                        {segments.map((seg, idx) => {
                            if (seg.isNewline) {
                                return <br key={idx} />;
                            }
                            return (
                                <span 
                                    key={idx}
                                    onClick={() => handleSegmentClick(idx)}
                                    className={`
                                        cursor-pointer rounded transition-colors duration-200
                                        ${activeSegmentIndex === idx 
                                            ? 'bg-indigo-600 text-white shadow-sm' 
                                            : 'hover:bg-slate-100 hover:text-indigo-600'}
                                    `}
                                >
                                    {seg.text}
                                </span>
                            );
                        })}
                    </div>
                ) : (
                    /* Edit Mode */
                    <textarea
                        value={text}
                        onChange={(e) => handleTextChange(e.target.value)}
                        placeholder="在此输入中文或印尼语文本... (Masukkan teks di sini)"
                        className="w-full h-full resize-none outline-none text-lg text-slate-700 leading-relaxed placeholder:text-slate-300 font-sans"
                        spellCheck={false}
                    />
                )}
            </div>
        </div>

        {/* Playback Controls & Extraction - Fixed at bottom of layout flow */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 shrink-0">
             <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
                {/* Left Group: Loop */}
                <div className="flex items-center gap-3 w-20 justify-start">
                    <button 
                        onClick={() => setIsLooping(!isLooping)}
                        className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                        isLooping ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200' : 'text-slate-400 hover:bg-slate-50'
                        }`}
                        title="循环播放"
                    >
                        <Repeat size={20} />
                        <span className="text-[10px] font-bold">循环播放</span>
                    </button>
                </div>

                {/* Center: Play & Stop */}
                <div className="flex items-center justify-center gap-3">
                    <button
                        onClick={handleTogglePlay}
                        disabled={!text.trim()}
                        className={`
                        h-20 w-20 rounded-full flex items-center justify-center shadow-xl transition-all active:scale-95 transform hover:scale-105
                        ${isPlaying 
                            ? 'bg-amber-400 text-white hover:bg-amber-500' 
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                        `}
                    >
                        {isPlaying ? (
                        <Pause size={36} fill="currentColor" />
                        ) : (
                        <Play size={36} fill="currentColor" className="ml-1" />
                        )}
                    </button>

                    {/* STOP Button - Only visible when we have an active session (Paused or Playing) */}
                    {isKaraokeMode && (
                        <button 
                            onClick={stopPlayback}
                            className="p-3 rounded-full bg-red-50 text-red-500 hover:bg-red-100 transition-colors animate-in fade-in zoom-in duration-200"
                            title="停止 (Stop)"
                        >
                            <Square size={20} fill="currentColor" />
                        </button>
                    )}
                </div>

                {/* Right Group: Extract */}
                <div className="flex items-center justify-end w-20">
                     <button
                        onClick={handleSmartExtract}
                        disabled={isAnalyzing || !text.trim()}
                        title="提取全部单词"
                        className={`
                            flex flex-col items-center gap-1 p-2 rounded-xl transition-all
                            ${isAnalyzing || !text.trim()
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-purple-600 hover:bg-purple-50 hover:text-purple-700'}
                        `}
                    >
                        {isAnalyzing ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
                        <span className="text-[10px] font-bold">提取单词</span>
                    </button>
                </div>
            </div>
            
            <div className="text-center mt-3">
               <p className="text-xs text-slate-400 font-medium">
                  {isPlaying 
                    ? (isLooping ? '循环播放中...' : '正在播放...') 
                    : (activeSegmentIndex !== null ? '已暂停 (点击播放继续)' : '点击播放，或点击文字跳转')}
               </p>
            </div>
        </div>

      </div>

      {/* Import Guidance Modal */}
      {showImportGuideModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-xs w-full mx-4 flex flex-col items-center animate-in zoom-in-95 duration-200 text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                      <Info className="w-6 h-6 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2">文件已导入</h3>
                  <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                      您可以修改文本，或者点击右下角的 <strong className="text-purple-600">提取单词</strong> 按钮将单词保存到单词本中。
                  </p>
                  <button 
                      onClick={() => setShowImportGuideModal(false)}
                      className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                  >
                      知道了 (OK)
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};

export default TTSTool;