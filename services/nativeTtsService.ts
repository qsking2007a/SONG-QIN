import { Gender } from "../types";

// SINGLETON AUDIO INSTANCE
const sharedAudio = new Audio();
let currentSpeechId = 0; // Token to invalidate old requests

export interface TTSSegment {
  text: string;
  lang: 'zh' | 'id' | 'en';
  isNewline?: boolean; // New marker for UI layout
}

export const cancelSpeech = () => {
  currentSpeechId++; // Invalidate pending queues
  sharedAudio.pause();
  sharedAudio.currentTime = 0;
  sharedAudio.removeAttribute('src');
};

const getGoogleUrl = (text: string, lang: 'zh' | 'id' | 'en'): string => {
  // CLEANER: Aggressively strip symbols for audio generation to prevent reading "Dot", "Colon" etc.
  
  // 1. Digits followed by dot -> Digit only (List markers)
  // "5." -> "5 ", "5．" -> "5 "
  let safeText = text.replace(/(\d+)\s*[.．]/g, '$1 '); 
  
  // 2. Labels with colon -> Label only
  // "Text:" -> "Text "
  safeText = safeText.replace(/[:：]/g, ' ');

  // 3. Strip other noisy symbols but keep spaces for pauses
  // Removing . ? ! ensures Google doesn't say "Dot" in some contexts, though usually it pauses.
  // User explicitly asked "Don't read symbols".
  safeText = safeText.replace(/[()\[\]"'’<>\-—]/g, ' ');

  const encoded = encodeURIComponent(safeText);
  
  // Google Translate TTS Endpoint
  let targetLang = 'id';
  if (lang === 'zh') targetLang = 'zh-CN';
  else if (lang === 'en') targetLang = 'en';
  
  return `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=${targetLang}&client=tw-ob`;
};

const isChineseChar = (char: string): boolean => {
  return /[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(char);
};

// Helper: Split a single logical string into language chunks
const splitByLanguage = (text: string): TTSSegment[] => {
    const segments: TTSSegment[] = [];
    let currentBuff = '';
    let currentLang: 'zh' | 'id' | null = null;

    for (const char of text) {
        const isCn = isChineseChar(char);
        const charLang = isCn ? 'zh' : 'id';

        if (currentLang === null) {
            currentLang = charLang;
        }

        if (charLang !== currentLang) {
            // Treat whitespace/punctuation as neutral (attach to current)
            if (/[ \t.,!?;:()\[\]"'’．。：]/.test(char)) {
                currentBuff += char;
                continue; 
            }

            if (currentBuff) {
                segments.push({ text: currentBuff, lang: currentLang });
            }
            currentBuff = char;
            currentLang = charLang;
        } else {
            currentBuff += char;
        }
    }
    
    if (currentBuff && currentLang) {
        segments.push({ text: currentBuff, lang: currentLang });
    }
    return segments;
};

// Advanced Parser: Paragraphs -> Logical Sentences (Rules) -> Language Chunks
export const parseSegments = (text: string, forceLang?: 'zh' | 'id' | 'en'): TTSSegment[] => {
    if (!text) return [];

    // 1. Split by Newlines to preserve paragraph structure
    const paragraphs = text.split(/(\n)/); 
    const finalSegments: TTSSegment[] = [];

    for (const para of paragraphs) {
        if (para === '\n') {
            finalSegments.push({ text: '\n', lang: 'id', isNewline: true });
            continue;
        }
        if (!para.trim()) {
            if (para.length > 0) finalSegments.push({ text: para, lang: 'id' });
            continue;
        }

        if (forceLang) {
            finalSegments.push({ text: para, lang: forceLang });
            continue;
        }

        // 2. TOKENIZATION: Split by sentence terminators
        // Added ． (Fullwidth dot) to delimiters
        const rawTokens = para.split(/([.!?。？！．]+)/);
        
        const mergedSentences: string[] = [];
        let buffer = "";

        for (let i = 0; i < rawTokens.length; i++) {
            const token = rawTokens[i];
            
            // Is it a delimiter?
            if (/^[.!?。？！．]+$/.test(token)) {
                
                // CHECK: Is this a "Fake" terminator? (List marker or Label)
                const potentialMarker = buffer.trim() + token; 
                
                // Matches "5.", "5．" -> "5 "
                const isListMarker = /^(\d+|[a-zA-Z])\s*[.．]$/.test(potentialMarker);
                
                // If it IS a list marker, AND there is more text coming...
                if (isListMarker && i < rawTokens.length - 1) {
                    buffer += token;
                } else {
                    // Real terminator
                    buffer += token;
                    mergedSentences.push(buffer);
                    buffer = "";
                }
            } else {
                buffer += token;
            }
        }
        if (buffer) mergedSentences.push(buffer);

        // 3. Process Logical Sentences & Merge Strategy
        for (const sentence of mergedSentences) {
            const langChunks = splitByLanguage(sentence);
            
            // MERGE STRATEGY:
            // If a chunk is a List Marker (e.g. "6."), and the next chunk is a different language (e.g. "在..."),
            // WE CHANGE the marker's language to match the content and MERGE them.
            // This ensures "6.在..." is ONE visual segment and ONE audio request (reading "Liu" not "Enam").
            
            const optimizedChunks: TTSSegment[] = [];
            
            for (let i = 0; i < langChunks.length; i++) {
                const chunk = langChunks[i];
                
                // Check if current chunk is a marker
                const isMarker = /^(\d+|[a-zA-Z])\s*[.．]\s*$/.test(chunk.text);
                
                if (isMarker && i < langChunks.length - 1) {
                    const nextChunk = langChunks[i+1];
                    // Adopt next language and merge
                    nextChunk.text = chunk.text + nextChunk.text;
                    // Skip adding this chunk, let next loop handle the merged one
                    continue; 
                }

                // Normal merge check with previous (if langs match)
                if (optimizedChunks.length > 0) {
                    const prev = optimizedChunks[optimizedChunks.length - 1];
                    if (prev.lang === chunk.lang) {
                        prev.text += chunk.text;
                    } else {
                        optimizedChunks.push(chunk);
                    }
                } else {
                    optimizedChunks.push(chunk);
                }
            }
            
            finalSegments.push(...optimizedChunks);
        }
    }

    return finalSegments;
};

// Core playback logic
export const playSegments = async (
    segments: TTSSegment[],
    startIndex: number,
    speed: number,
    onStart?: () => void,
    onEnd?: () => void,
    onSegmentChange?: (index: number) => void,
    gender: Gender = 'FEMALE' // Added Gender
) => {
    // 1. Cancel previous
    cancelSpeech();

    // 2. Lock ID
    const requestId = ++currentSpeechId;

    if (segments.length === 0 || startIndex >= segments.length) {
        if (onEnd) onEnd();
        return;
    }

    if (onStart) onStart();

    const playNext = async (index: number) => {
        if (requestId !== currentSpeechId) return;

        if (index >= segments.length) {
            if (onEnd) onEnd();
            return;
        }

        const seg = segments[index];

        // SKIP NEWLINES or Empty text
        if (seg.isNewline || !seg.text.trim()) {
            playNext(index + 1);
            return;
        }

        // Notify UI
        if (onSegmentChange) onSegmentChange(index);

        const url = getGoogleUrl(seg.text, seg.lang);
        sharedAudio.src = url;
        
        // APPLY PITCH SHIFT FOR MALE VOICE
        const applySettings = () => {
             if (requestId !== currentSpeechId) return;
             
             const audioEl = sharedAudio as any;
             
             if (gender === 'MALE') {
                 // --- MALE VOICE HACK ---
                 // 1. Disable pitch preservation (so changing rate changes pitch)
                 if ('preservesPitch' in audioEl) audioEl.preservesPitch = false;
                 else if ('mozPreservesPitch' in audioEl) audioEl.mozPreservesPitch = false;
                 else if ('webkitPreservesPitch' in audioEl) audioEl.webkitPreservesPitch = false;
                 
                 // 2. Lower playback rate SIGNIFICANTLY to deepen the voice.
                 // Previous 0.9 was too high (sounded female). 0.82 provides a much deeper male tone.
                 // Note: This inherently slows down speech. It's a physical limitation of native audio element pitching.
                 sharedAudio.playbackRate = speed * 0.82; 
             } else {
                 // --- FEMALE VOICE (DEFAULT) ---
                 // Ensure pitch preservation is ON (default behavior)
                 if ('preservesPitch' in audioEl) audioEl.preservesPitch = true;
                 else if ('mozPreservesPitch' in audioEl) audioEl.mozPreservesPitch = true;
                 else if ('webkitPreservesPitch' in audioEl) audioEl.webkitPreservesPitch = true;
                 
                 sharedAudio.playbackRate = speed;
             }
        };

        const onPlayEnd = () => {
             cleanup();
             playNext(index + 1);
        };

        const onError = (e: Event) => {
             console.warn(`TTS Error segment ${index}`, e);
             cleanup();
             playNext(index + 1);
        };

        const cleanup = () => {
             sharedAudio.removeEventListener('ended', onPlayEnd);
             sharedAudio.removeEventListener('error', onError);
             sharedAudio.removeEventListener('loadedmetadata', applySettings);
        };

        sharedAudio.addEventListener('ended', onPlayEnd);
        sharedAudio.addEventListener('error', onError);
        // Important: apply settings when metadata is loaded
        sharedAudio.addEventListener('loadedmetadata', applySettings);

        try {
            const p = sharedAudio.play();
            if (p !== undefined) await p;
        } catch (e: any) {
            if (requestId !== currentSpeechId) { cleanup(); return; }
            if (e.name === 'AbortError') { cleanup(); return; }
            cleanup();
            playNext(index + 1);
        }
    };

    playNext(startIndex);
};

// Legacy wrapper
export const speakMixed = async (
  text: string,
  gender: Gender,
  speed: number,
  onStart?: () => void,
  onEnd?: () => void,
  forceLang?: 'zh' | 'id' | 'en'
) => {
    const segments = parseSegments(text, forceLang);
    playSegments(segments, 0, speed, onStart, onEnd, undefined, gender);
};