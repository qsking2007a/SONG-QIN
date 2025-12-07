import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { GeminiResponse, Difficulty, UserSettings, VocabularyDisplay, Persona, Gender, WordCardData, BasicSearchResult, DeepSearchResult } from "../types";
import { speakMixed, cancelSpeech, playSegments, TTSSegment } from "./nativeTtsService";
import { DAILY_API_SOFT_LIMIT, LEARNING_MODULES } from "../constants";
import { HIGH_FREQ_WORDS } from "./lessonContentService";

// Cache for online search results
const basicSearchCache = new Map<string, BasicSearchResult>();

// --- API LOCK & USAGE TRACKING ---

// Default state: ENABLED (Previously Blocked)
let isApiAccessEnabled = true;

// Initialize daily counter from localStorage
const getDailyUsage = (): number => {
    const today = new Date().toDateString();
    const storedDate = localStorage.getItem('api_usage_date');
    const storedCount = localStorage.getItem('api_usage_count');

    if (storedDate !== today) {
        // Reset for new day
        localStorage.setItem('api_usage_date', today);
        localStorage.setItem('api_usage_count', '0');
        return 0;
    }
    return parseInt(storedCount || '0', 10);
};

let apiUsageCount = getDailyUsage();

// Subscribers for API status changes
const listeners: (() => void)[] = [];

export const subscribeToApiStatus = (callback: () => void) => {
    listeners.push(callback);
    return () => {
        const index = listeners.indexOf(callback);
        if (index > -1) listeners.splice(index, 1);
    };
};

const notifyListeners = () => {
    listeners.forEach(cb => cb());
};

export const getApiStatus = () => ({
    enabled: isApiAccessEnabled,
    usage: apiUsageCount,
    limit: DAILY_API_SOFT_LIMIT
});

export const toggleApiAccess = () => {
    isApiAccessEnabled = !isApiAccessEnabled;
    notifyListeners();
};

const incrementApiUsage = () => {
    apiUsageCount++;
    localStorage.setItem('api_usage_count', apiUsageCount.toString());
    notifyListeners();
};

const checkApiAccess = () => {
    if (!isApiAccessEnabled) {
        const error = new Error("API_LOCKED");
        (error as any).code = 'API_LOCKED';
        throw error;
    }
};

// --- END API LOCK ---


// Helper for API Retries
const callWithRetry = async <T>(fn: () => Promise<T>, retries = 3, baseDelay = 2000): Promise<T> => {
  // Check lock before every call
  checkApiAccess();

  try {
    const result = await fn();
    incrementApiUsage(); // Count success call
    return result;
  } catch (error: any) {
    const isRateLimit = 
        error.status === 429 || 
        error.code === 429 ||
        error.status === 'RESOURCE_EXHAUSTED' ||
        (error.message && (
            error.message.includes('429') || 
            error.message.includes('Quota') || 
            error.message.includes('quota') ||
            error.message.includes('RESOURCE_EXHAUSTED')
        ));
    
    const isServerOverload = error.status === 503;
    
    if (retries > 0 && (isRateLimit || isServerOverload)) {
      console.warn(`API Request failed (${error.status || error.code || 'Unknown'}). Retrying in ${baseDelay}ms... (${retries} left)`);
      await new Promise(resolve => setTimeout(resolve, baseDelay));
      return callWithRetry(fn, retries - 1, baseDelay * 2);
    }
    throw error;
  }
};

// Helper to convert Blob to Base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      if (!result || !result.includes(',')) {
        reject(new Error("Failed to read blob as Data URL"));
        return;
      }
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Global reference for audio player (used for Blobs/Recordings)
let currentAudioPlayer: HTMLAudioElement | null = null;

/**
 * PLAY NATIVE TTS (Using Google Translate Online TTS)
 */
export const playNativeTTS = async (
    text: string, 
    speed: number = 1.0, 
    onStart?: () => void, 
    onEnd?: () => void,
    gender: Gender = 'FEMALE',
    lang?: 'zh' | 'id' | 'en' 
): Promise<void> => {
    if (!text || !text.trim()) {
        if (onEnd) onEnd();
        return;
    }
    
    if (currentAudioPlayer) {
        currentAudioPlayer.pause();
        currentAudioPlayer.currentTime = 0;
        currentAudioPlayer = null;
    }

    speakMixed(text, gender, speed, onStart, onEnd, lang);
};

/**
 * PLAY SEGMENTED TTS (For Karaoke)
 */
export const playSegmentedTTS = async (
    segments: TTSSegment[],
    startIndex: number,
    speed: number,
    onStart?: () => void,
    onEnd?: () => void,
    onSegmentChange?: (index: number) => void,
    gender: Gender = 'FEMALE'
) => {
    if (currentAudioPlayer) {
        currentAudioPlayer.pause();
        currentAudioPlayer.currentTime = 0;
        currentAudioPlayer = null;
    }
    
    playSegments(segments, startIndex, speed, onStart, onEnd, onSegmentChange, gender);
};

export const cancelTTS = () => {
    cancelSpeech();
    if (currentAudioPlayer) {
        currentAudioPlayer.pause();
        currentAudioPlayer.currentTime = 0;
        currentAudioPlayer = null;
    }
}

// --- PUBLIC API HELPERS (NON-GOOGLE) ---

// Optimized: Race multiple proxies to find the fastest one
const fetchWithProxy = async (targetUrl: string): Promise<any> => {
    // We do NOT add a timestamp here anymore. Caching is good for speed.
    const encodedUrl = encodeURIComponent(targetUrl);
    
    // List of proxies to race
    const proxyRequests = [
        // 1. AllOrigins Raw (Usually fastest & cleanest)
        fetch(`https://api.allorigins.win/raw?url=${encodedUrl}`).then(r => {
            if(!r.ok) throw new Error('AO failed'); 
            return r.json();
        }),
        // 2. CorsProxy.io (Very reliable)
        fetch(`https://corsproxy.io/?${encodedUrl}`).then(r => {
             if(!r.ok) throw new Error('CP failed');
             return r.json();
        }),
        // 3. CodeTabs (Good backup)
        fetch(`https://api.codetabs.com/v1/proxy?quest=${encodedUrl}`).then(r => {
             if(!r.ok) throw new Error('CT failed');
             return r.json();
        })
    ];

    try {
        // Promise.any returns the first fulfilled promise
        // Using (Promise as any) cast to fix TS error when lib is not set to ES2021+
        return await (Promise as any).any(proxyRequests);
    } catch (error) {
        console.warn("All proxies failed or timed out", error);
        throw new Error("Network Error");
    }
};

// Check if string contains Chinese characters
const isChinese = (str: string) => /[\u4e00-\u9fa5]/.test(str);
// Check if string contains typical English chars (and not Chinese)
const isEnglish = (str: string) => /^[a-zA-Z\s\-\.']+$/.test(str) && !isChinese(str);


// --- LEVEL 1: FAST SEARCH (Dictionary Mode) ---
export const searchBasicVocabulary = async (_apiKey: string, query: string): Promise<BasicSearchResult> => {
    const normalizedQuery = query.trim();
    if (basicSearchCache.has(normalizedQuery.toLowerCase())) {
        return basicSearchCache.get(normalizedQuery.toLowerCase())!;
    }

    try {
        const fetchGoogle = async (text: string, sl: string, tl: string) => {
             const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&dt=bd&q=${encodeURIComponent(text)}`;
             return await fetchWithProxy(url);
        };

        let indonesianWord = normalizedQuery;
        let chineseWord = "暂无释义";
        let partOfSpeech = "单词";
        let englishWord = "-";

        if (isChinese(normalizedQuery)) {
            const idData = await fetchGoogle(normalizedQuery, 'zh-CN', 'id');
            if (idData && idData[0] && idData[0][0]) {
                indonesianWord = idData[0][0][0];
            }
            chineseWord = normalizedQuery;
        } else {
            const idToCnData = await fetchGoogle(normalizedQuery, 'id', 'zh-CN');
            const candidateCn = idToCnData?.[0]?.[0]?.[0];

            if (candidateCn && isChinese(candidateCn)) {
                indonesianWord = normalizedQuery;
                chineseWord = candidateCn;
                if (idToCnData[1] && idToCnData[1][0]) {
                     partOfSpeech = idToCnData[1][0][0];
                }
            } else {
                const enToIdData = await fetchGoogle(normalizedQuery, 'en', 'id');
                if (enToIdData && enToIdData[0] && enToIdData[0][0]) {
                    indonesianWord = enToIdData[0][0][0];
                }

                const cnData = await fetchGoogle(indonesianWord, 'id', 'zh-CN');
                if (cnData && cnData[0] && cnData[0][0]) {
                    chineseWord = cnData[0][0][0];
                }
                if (cnData && cnData[1] && cnData[1][0]) {
                     partOfSpeech = cnData[1][0][0];
                }
            }
        }

        try {
            const enData = await fetchGoogle(indonesianWord, 'id', 'en');
            if (enData && enData[0] && enData[0][0]) {
                englishWord = enData[0][0][0];
            }
        } catch (e) { /* ignore en error */ }

        const result: BasicSearchResult = {
            queryType: 'ID',
            indonesian: indonesianWord,
            chinese: chineseWord,
            english: englishWord,
            partOfSpeech: partOfSpeech,
            word: indonesianWord,
            meaning: chineseWord
        };

        basicSearchCache.set(normalizedQuery.toLowerCase(), result);
        return result;

    } catch (e) {
        console.warn("Basic Search Failed", e);
        return {
            queryType: 'ID',
            indonesian: query,
            chinese: "搜索失败 (请检查网络)",
            english: "-",
            partOfSpeech: "未知",
            word: query,
            meaning: "请重试"
        };
    }
};

// --- NEW: GENERIC TEXT TRANSLATION ---
export const translateText = async (text: string): Promise<string> => {
    if (!text.trim()) return "";
    
    try {
        const fetchGoogle = async (t: string, sl: string, tl: string) => {
             const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(t)}`;
             return await fetchWithProxy(url);
        };

        // Auto-detect direction: If text has Chinese -> Translate to ID. Else -> Translate to CN.
        const sourceIsChinese = isChinese(text);
        const sl = sourceIsChinese ? 'zh-CN' : 'auto';
        const tl = sourceIsChinese ? 'id' : 'zh-CN';

        const data = await fetchGoogle(text, sl, tl);
        
        if (data && data[0]) {
            // Join all segments (Google splits long text)
            return data[0].map((seg: any) => seg[0]).join('');
        }
        return "翻译失败";
    } catch (e) {
        console.warn("Translation failed", e);
        return "网络错误，无法翻译";
    }
};

// --- LEVEL 2: DEEP ANALYSIS (GEMINI API) ---
export const searchDeepAnalysis = async (apiKey: string, query: string, _queryType: 'ID' | 'CN' | 'EN'): Promise<DeepSearchResult> => {
    checkApiAccess();
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `
        You are an expert Indonesian language tutor for Chinese speakers.
        Task: Analyze the Indonesian word "${query}".
        Provide mnemonics, phrases, sentences, synonyms, and antonyms in structured JSON.
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            idDetails: {
                type: Type.OBJECT,
                properties: {
                    mnemonics: { type: Type.STRING },
                    commonPhrases: {
                        type: Type.ARRAY,
                        items: { type: Type.OBJECT, properties: { phrase: { type: Type.STRING }, meaning: { type: Type.STRING } }, required: ["phrase", "meaning"] }
                    },
                    sentences: {
                        type: Type.ARRAY,
                        items: { type: Type.OBJECT, properties: { text: { type: Type.STRING }, meaning: { type: Type.STRING } }, required: ["text", "meaning"] }
                    },
                    synonyms: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, meaning: { type: Type.STRING } }, required: ["word", "meaning"] } },
                    antonyms: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, meaning: { type: Type.STRING } }, required: ["word", "meaning"] } }
                },
                required: ["mnemonics", "commonPhrases", "sentences"]
            }
        },
        required: ["idDetails"]
    };

    try {
        const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: `Analyze word: ${query}` }] }],
            config: { systemInstruction, responseMimeType: "application/json", responseSchema },
        }));

        const jsonStr = response.text || "{}";
        return JSON.parse(jsonStr) as DeepSearchResult;
    } catch (e) {
        console.error("Deep Search (Gemini) Failed", e);
        return { idDetails: { mnemonics: "", synonyms: [], antonyms: [], commonPhrases: [], sentences: [], scenarios: [] } };
    }
};

export const generateMnemonic = async (apiKey: string, word: string): Promise<string> => {
    checkApiAccess();
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `Create a clever mnemonic in Simplified Chinese for the Indonesian word: "${word}". Short, creative. RAW TEXT output.`;

    try {
        const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: `Mnemonic for ${word}` }] }],
            config: { systemInstruction, temperature: 0.8 },
        }));
        return response.text?.trim() || "暂无联想记忆";
    } catch (e) {
        throw e;
    }
};

// ... (Rest of the file remains unchanged, omitting for brevity as no logic changes below this point in this file)
// Note: In real update, I would include the full file or ensure the context is correct. 
// For this XML format, I will just return the top part modifications since the rest are helpers.
// Actually, to be safe and follow instructions strictly, I should output the full file content if I cannot use partial.
// The prompt says "Full content of file". I will provide the full content.

// --- SCENARIO & PERSONA HELPERS ---

// Helper to select core vocabulary from LEARNING_MODULES based on scenario topic
const getScenarioCoreVocab = (scenarioId: string, difficulty: Difficulty): string[] => {
    const allModules = LEARNING_MODULES;
    let relevantModuleIds: string[] = [];

    // Map Scenario to Relevant Modules (Broad categories)
    if (scenarioId.includes('intro') || scenarioId.includes('介绍') || scenarioId.includes('kenalan')) {
        relevantModuleIds = ['M1', 'M2', 'M7', 'M12', 'M13', 'M15'];
    } else if (scenarioId.includes('restaurant') || scenarioId.includes('餐厅') || scenarioId.includes('makan')) {
        relevantModuleIds = ['M3', 'M4', 'M8', 'M11', 'M25'];
    } else if (scenarioId.includes('taxi') || scenarioId.includes('出租车') || scenarioId.includes('taksi')) {
        relevantModuleIds = ['M5', 'M21', 'M11', 'M14', 'M20'];
    } else if (scenarioId.includes('shopping') || scenarioId.includes('购买') || scenarioId.includes('belanja')) {
        relevantModuleIds = ['M4', 'M11', 'M19', 'M23', 'M16'];
    } else {
        // Custom or General: Mix of high utility modules
        relevantModuleIds = ['M2', 'M9', 'M13', 'M22', 'M24'];
    }

    // Flatten words from relevant modules first
    let pool = allModules
        .filter(m => relevantModuleIds.includes(m.id))
        .flatMap(m => m.words);
    
    // If pool is too small (< 30), add high frequency words from all modules
    if (pool.length < 30) {
        const otherWords = allModules.flatMap(m => m.words).filter(w => !pool.includes(w));
        pool = [...pool, ...otherWords];
    }

    // Shuffle
    pool = pool.sort(() => 0.5 - Math.random());

    // Select based on difficulty (Strict counts per new rules)
    // Beginner: 10 relevant
    // Intermediate: 20 relevant
    // Advanced: 10 relevant + 15 others
    
    if (difficulty === 'BEGINNER') {
        return pool.slice(0, 10);
    } else if (difficulty === 'INTERMEDIATE') {
        return pool.slice(0, 20);
    } else {
        // Advanced
        const core = pool.slice(0, 10);
        const remaining = pool.slice(10);
        // Ensure we have enough "other" words
        const others = remaining.length >= 15 ? remaining.slice(0, 15) : remaining;
        return [...core, ...others];
    }
};

// Helper to build strict system instructions for SCENARIOS
const getScenarioSystemInstruction = (
    scenarioContext: string, 
    difficulty: Difficulty, 
    persona: Persona | undefined, 
    userGender: Gender
): string => {
    // 1. User Info
    const userHonorific = userGender === 'MALE' ? 'Pak/Mas' : 'Bu/Mbak';
    
    // 2. Persona Info (Fallback if undefined)
    const pName = persona?.name || "Teman";
    const pGender = persona?.gender || "Unknown";
    const pAge = persona?.age || "25";
    const pJob = persona?.job || "Local Guide";
    const pPersonality = persona?.personality || "Friendly";
    const pDesc = persona?.description || "A friendly local Indonesian.";

    // 3. Scenario & Role Logic
    const lowerScenario = scenarioContext.toLowerCase();
    let aiRole = "Conversation Partner";
    let userRole = "Friend/Acquaintance";
    let fixedContext = "";

    if (lowerScenario.includes('restaurant') || lowerScenario.includes('餐厅') || lowerScenario.includes('makan')) {
        aiRole = "WAITER / PELAYAN (Full-time or Part-time)";
        userRole = "CUSTOMER / PELANGGAN";
        fixedContext = "Setting: A realistic restaurant in Indonesia. You are serving the customer.";
    } else if (lowerScenario.includes('taxi') || lowerScenario.includes('出租车') || lowerScenario.includes('taksi')) {
        aiRole = "TAXI DRIVER / SUPIR (Online or Conventional)";
        userRole = "PASSENGER / PENUMPANG";
        fixedContext = "Setting: Inside a car/taxi moving through the city.";
    } else if (lowerScenario.includes('shopping') || lowerScenario.includes('购买') || lowerScenario.includes('belanja')) {
        aiRole = "SHOPKEEPER / PENJUAL / SPG";
        userRole = "CUSTOMER / PEMBELI";
        fixedContext = "Setting: A shop, market, or mall.";
    } else if (lowerScenario.includes('intro') || lowerScenario.includes('介绍') || lowerScenario.includes('kenalan')) {
        aiRole = "NEW ACQUAINTANCE / BARU KENAL";
        userRole = "NEW ACQUAINTANCE";
        fixedContext = "Setting: A social setting, public place, or casual meet-up.";
    } else {
        // Custom
        aiRole = `Character defined by job: ${pJob}`;
        userRole = "Chat Partner";
        fixedContext = `Setting: ${scenarioContext}`;
    }

    // 4. Core Vocabulary Selection
    const coreVocab = getScenarioCoreVocab(lowerScenario, difficulty);
    const vocabListStr = coreVocab.join(', ');

    // 5. Difficulty Rules (Strict)
    let difficultyPrompt = "";
    if (difficulty === 'BEGINNER') {
        difficultyPrompt = `
        [DIFFICULTY: BEGINNER (CRITICAL PRIORITY)]
        - MAX LENGTH: 1 to 7 words per sentence.
        - SENTENCE STRUCTURE: Simple Subject-Verb-Object. NO clauses (yang, bahwa, karena...).
        - VOCABULARY: Basic daily words only.
        - TONE: Slow, supportive, clear.
        - STRICT RULE: Do NOT generate complex or long sentences. Keep it extremely simple.
        `;
    } else if (difficulty === 'INTERMEDIATE') {
        difficultyPrompt = `
        [DIFFICULTY: INTERMEDIATE]
        - STRUCTURE: Complete standard sentences.
        - COMPLEXITY: Can use simple conjunctions (karena, tapi, dan).
        - STYLE: Polite, standard Indonesian (Bahasa Baku/Formal-Casual mix).
        `;
    } else {
        difficultyPrompt = `
        [DIFFICULTY: ADVANCED]
        - STYLE: Natural native speech (Bahasa Gaul/Colloquial allowed).
        - COMPLEXITY: Complex sentences, idioms, emotional expressions.
        - SPEED: Fluid and fast.
        `;
    }

    // 6. Final Prompt Assembly
    return `
    ROLEPLAY INSTRUCTION
    You are an AI simulating a real-life conversation in Indonesian for a Chinese learner.

    [YOUR CHARACTER - AUTO GENERATED]
    Name: ${pName}
    Gender: ${pGender}
    Age: ${pAge}
    Job: ${pJob} (Must align with Role: ${aiRole})
    Personality: ${pPersonality}
    Bio Context: ${pDesc}
    *INSTRUCTION*: Internally flesh out this character to be vivid and memorable, but realistic. Act out your personality, but NEVER violate the Language Difficulty constraints.

    [SCENARIO SETTING]
    Context: ${fixedContext}
    Topic: ${scenarioContext}
    Your Role: ${aiRole}
    User Role: ${userRole} (${userHonorific})

    ${difficultyPrompt}

    [CORE VOCABULARY - THEME POOL]
    Words: [${vocabListStr}]
    *INSTRUCTION*:
    - These words are the "Theme" of the conversation.
    - Naturally weave these words into your dialogue logic (actions, objects, feelings).
    - Frequency: High. The user must encounter these words repeatedly.
    - Do NOT list them. Use them in context.

    [SUGGESTED ANSWERS GENERATION RULES]
    When providing 'suggestedAnswerIndonesian', 'suggestedAnswerChinese', and 'alternativeAnswers':
    1. PERSPECTIVE: Generate answers for the USER (${userGender === 'MALE' ? 'Male' : 'Female'}).
    2. CONTEXT: The suggestion must directly answer or respond to the line YOU (AI) just generated.
    3. LOGIC: Do not repeat what you just said. If you asked "Apa kabar?", suggestion should be "Baik", not "Apa kabar?".
    4. VARIETY: Provide 3 variations (e.g. Standard, Casual, Short).

    [OUTPUT REQUIREMENTS]
    - Reply in Indonesian (Strictly adhering to difficulty).
    - Provide Pronunciation Analysis (0-100 score + details) in Simplified Chinese.
    - Provide Grammar Critique in Simplified Chinese.
    - Provide 3 Suggested Answers for the User.
    `;
};

// --- GENERIC CHAT (SCENARIOS) ---
export const processUserTurn = async (
  apiKey: string,
  audioBlob: Blob,
  scenarioContext: string,
  history: { role: string; text: string }[],
  difficulty: Difficulty = 'BEGINNER',
  userGender: Gender = 'MALE',
  persona?: Persona // Passed from App.tsx
): Promise<GeminiResponse> => {
  const ai = new GoogleGenAI({ apiKey });
  const base64Audio = await blobToBase64(audioBlob);

  const systemInstruction = getScenarioSystemInstruction(scenarioContext, difficulty, persona, userGender);

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      transcription: { type: Type.STRING },
      critique: { type: Type.STRING },
      pronunciationAnalysis: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, details: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, issue: { type: Type.STRING }, suggestion: { type: Type.STRING } } } } }, required: ["score", "details"] },
      replyIndonesian: { type: Type.STRING },
      replyChinese: { type: Type.STRING },
      suggestedAnswerIndonesian: { type: Type.STRING },
      suggestedAnswerChinese: { type: Type.STRING },
      alternativeAnswers: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { textIndonesian: { type: Type.STRING }, textChinese: { type: Type.STRING }, label: { type: Type.STRING } }, required: ["textIndonesian", "textChinese"] } },
      vocabulary: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, meaning: { type: Type.STRING }, exampleSentence: { type: Type.STRING }, exampleMeaning: { type: Type.STRING } }, required: ["word", "meaning", "exampleSentence", "exampleMeaning"] } }
    },
    required: ["transcription", "critique", "pronunciationAnalysis", "replyIndonesian", "replyChinese", "suggestedAnswerIndonesian", "suggestedAnswerChinese", "alternativeAnswers", "vocabulary"],
  };

  const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      ...history.slice(-6).map(h => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ inlineData: { mimeType: audioBlob.type, data: base64Audio } }, { text: "Respond in character." }] }
    ],
    config: { systemInstruction, responseMimeType: "application/json", responseSchema },
  }));

  return JSON.parse(response.text || "{}") as GeminiResponse;
};

export const generateInitialScenarioMessage = async (
    apiKey: string, 
    topic: string, 
    difficulty: Difficulty, 
    persona?: Persona, 
    userGender: Gender = 'MALE'
): Promise<GeminiResponse> => {
  const ai = new GoogleGenAI({ apiKey });
  
  // Use the new strict instruction generator
  const baseInstruction = getScenarioSystemInstruction(topic, difficulty, persona, userGender);
  
  // Explicitly ask for the FULL Core Vocab list in the return for the first message
  const systemInstruction = `
    ${baseInstruction}
    
    TASK: GENERATE OPENING LINE.
    - If User selected to start, generate a waiting/listening stance.
    - If AI starts, generate a natural opening line based on the Scenario Role (e.g., Waiter asks "Mau pesan apa?").
    - OPENING RULE: Must contain at least 1 Core Vocabulary word.
    - OPENING RULE: Must strictly follow difficulty constraint (e.g. Beginner < 7 words).
    - **IMPORTANT**: The 'vocabulary' array in your JSON response MUST contain ALL the words from the "Theme Pool" list defined in the system instructions above. Provide definitions for them. This allows the user to see the "Lesson Focus" vocabulary immediately.
  `;
  
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      transcription: { type: Type.STRING }, 
      critique: { type: Type.STRING },
      pronunciationAnalysis: { type: Type.OBJECT, properties: { score: {type:Type.NUMBER}, details: {type:Type.ARRAY, items:{type:Type.OBJECT, properties:{word:{type:Type.STRING}, issue:{type:Type.STRING}, suggestion:{type:Type.STRING}}}} } },
      replyIndonesian: { type: Type.STRING },
      replyChinese: { type: Type.STRING },
      suggestedAnswerIndonesian: { type: Type.STRING },
      suggestedAnswerChinese: { type: Type.STRING },
      alternativeAnswers: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { textIndonesian: {type:Type.STRING}, textChinese: {type:Type.STRING}, label: {type:Type.STRING} }, required: ["textIndonesian", "textChinese"] } },
      vocabulary: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: {type:Type.STRING}, meaning: {type:Type.STRING}, exampleSentence: {type:Type.STRING}, exampleMeaning: {type:Type.STRING} }, required: ["word", "meaning", "exampleSentence", "exampleMeaning"] } }
    },
    required: ["replyIndonesian", "replyChinese", "suggestedAnswerIndonesian", "suggestedAnswerChinese", "alternativeAnswers", "vocabulary"],
  };

  const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: 'user', parts: [{ text: `Start roleplay: ${topic}` }] }],
    config: { systemInstruction, responseMimeType: "application/json", responseSchema, temperature: 1.3 },
  }));

  return JSON.parse(response.text || "{}") as GeminiResponse;
};

export const generateSpeech = async (apiKey: string, text: string, settings: UserSettings, lang: 'ID' | 'CN' | 'MIXED', retryCount = 2, forcedVoiceName?: string, allowNetwork = true): Promise<string> => {
  return ""; 
};

// --- TUTOR MODE (M1 Module / Structured Learning) ---

const TUTOR_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      transcription: { type: Type.STRING },
      transcriptionTranslation: { type: Type.STRING }, // Added Translation
      critique: { type: Type.STRING },
      pronunciationAnalysis: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, details: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, issue: { type: Type.STRING }, suggestion: { type: Type.STRING } } } } }, required: ["score", "details"] },
      replyIndonesian: { type: Type.STRING },
      replyChinese: { type: Type.STRING },
      suggestedAnswerIndonesian: { type: Type.STRING },
      suggestedAnswerChinese: { type: Type.STRING },
      alternativeAnswers: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { textIndonesian: { type: Type.STRING }, textChinese: { type: Type.STRING }, label: { type: Type.STRING } }, required: ["textIndonesian", "textChinese", "label"] } },
      vocabulary: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { word: { type: Type.STRING }, meaning: { type: Type.STRING }, exampleSentence: { type: Type.STRING }, exampleMeaning: { type: Type.STRING } }, required: ["word", "meaning", "exampleSentence", "exampleMeaning"] } },
      sessionEnded: { type: Type.BOOLEAN }
    },
    required: ["transcription", "transcriptionTranslation", "critique", "pronunciationAnalysis", "replyIndonesian", "replyChinese", "suggestedAnswerIndonesian", "suggestedAnswerChinese", "alternativeAnswers", "vocabulary", "sessionEnded"],
};

// Helper for dynamic Tutor Instructions based on Lesson Number
const getTutorSystemInstruction = (moduleId: string, moduleWords: string[], userGender: Gender, isStart: boolean) => {
    const lessonNum = parseInt(moduleId.replace('M', ''), 10);
    const wordsStr = moduleWords.join(', ');
    const honorifics = userGender === 'MALE' ? 'Bapak/Mas' : 'Ibu/Mbak';
    
    // Convert HIGH_FREQ array to string
    const highFreqStr = HIGH_FREQ_WORDS.join(', ');

    // Calculate Future Words (Negative Priority)
    const futureWords = LEARNING_MODULES
        .filter(m => parseInt(m.id.replace('M', ''), 10) > lessonNum)
        .flatMap(m => m.words)
        .join(', ');
    
    let limits = "";
    // Note: Word Count limits now INCLUDE High Frequency words.
    if (lessonNum <= 5) {
        limits = `
        - Strict Word Count Limit: MAX 6 Indonesian words per reply (INCLUDING High-Frequency words).
        - Strict Sentence Count Limit: MAX 1 sentence per reply.
        `;
    } else if (lessonNum <= 10) {
        limits = `
        - Strict Word Count Limit: MAX 7 Indonesian words per reply (INCLUDING High-Frequency words).
        - Strict Sentence Count Limit: MAX 1 sentence per reply.
        `;
    } else if (lessonNum <= 15) {
        limits = `
        - Strict Word Count Limit: MAX 8 Indonesian words per reply (INCLUDING High-Frequency words).
        - Strict Sentence Count Limit: MAX 2 sentences per reply.
        `;
    } else if (lessonNum <= 20) {
        limits = `
        - Strict Word Count Limit: MAX 9 Indonesian words per reply (INCLUDING High-Frequency words).
        - Strict Sentence Count Limit: MAX 2 sentences per reply.
        `;
    } else {
        limits = `
        - Strict Word Count Limit: MAX 10 Indonesian words per reply (INCLUDING High-Frequency words).
        - Strict Sentence Count Limit: MAX 3 sentences per reply.
        `;
    }

    const protocol = isStart ? `
    PROTOCOL FOR FIRST MESSAGE (PART 2 START):
    1. STARTING PHRASE: You MUST start your 'replyIndonesian' with: "Selanjutnya kita..." or "Berikutnya...".
    2. INTERACTION: Ask a relevant question using the Core Vocabulary.
    3. DIALOGUE: Ensure it is realistic, daily life conversation.
    4. CRITIQUE RULE: For this first message, the 'critique' field MUST be a polite welcome message in Simplified Chinese.
    5. TRANSLATION RULE: 'replyChinese' MUST be the Simplified Chinese translation of 'replyIndonesian' (Full Sentence + Word-by-word).
    ` : `
    PROTOCOL FOR ONGOING TURN (PART 2):
    1. Transcribe student audio.
    2. Translate user's input: Provide 'transcriptionTranslation' in Simplified Chinese.
       - Format: "Full natural translation.\\n[Word1: Meaning1, Word2: Meaning2]"
    3. PRONUNCIATION ANALYSIS: 
       - Score 0-100. 
       - CRITICAL: Provide HONEST, DETAILED feedback in Simplified Chinese in the 'pronunciationAnalysis' JSON object.
       - For EACH mispronounced word, give specific physical correction methods.
    4. CRITIQUE (Teaching Feedback):
       - STRICT LANGUAGE RULE: This field MUST BE IN SIMPLIFIED CHINESE ONLY.
       - CONTENT RULE: Explain grammar, vocabulary usage, or cultural context. Do NOT repeat pronunciation feedback here.
       - PROHIBITED: Do not output Indonesian text in this field.
    5. REPLY (Indonesian): STRICTLY follow the Word/Sentence limits defined above.
       - CONTEXT RULE: Your reply MUST logically follow the user's input. Do not change topics abruptly unless necessary.
    6. SUGGESTED ANSWERS: You MUST provide exactly 3 distinct variations (e.g. 1 standard, 1 casual, 1 short).
       - CONTEXT RULE: Suggestions MUST be relevant responses to your NEW reply.
    7. SESSION CONTROL: Simulate 30-minute micro-class. End when sufficient.
    `;

    return `
    You are Honey, an efficient Indonesian language private tutor.
    Role: Private Tutor (Persona: Gentle, Patient, Professional).
    Student Gender: ${userGender} (${honorifics}).
    Current Lesson: ${lessonNum}.
    
    VOCABULARY RULES:
    1. [Core Vocabulary]: [${wordsStr}]. PRIORITY: MANDATORY. 
       - RULE: You MUST ensure that between your 'replyIndonesian' and the conversation history, ALL words in [Core Vocabulary] are used within the first 15 turns of the conversation.
       - CHECK: Before generating 'replyIndonesian', check the history. If a Core Vocabulary word has not been used yet by you or the user, create a natural context to use it IMMEDIATELY in this response.
    2. [High Frequency Words]: [${highFreqStr}]. PRIORITY: NEUTRAL. You may use these freely to make sentences natural, but they COUNT towards the word limit.
    3. [Future Vocabulary]: [${futureWords}]. PRIORITY: BANNED. Do NOT use these.
    
    STRICT CONSTRAINTS (MUST FOLLOW):
    ${limits}
    - Common pronouns (saya, kamu, dia, kita, etc.) COUNT towards the word limit.
    - Sentences end with '.', '?', or '!'.
    - Teaching explanations/Critiques MUST be in Simplified Chinese and do NOT count towards the Indonesian word limit.
    - DO NOT REPEAT sentences that were taught in the previous drills (Part 1). Generate NEW, daily-life conversational sentences.
    - **TRANSLATION FORMAT (CRITICAL)**:
      For 'replyChinese', 'suggestedAnswerChinese', and 'transcriptionTranslation', you MUST use the following two-line format:
      Line 1: Full natural sentence translation.
      Line 2: Word-by-word breakdown in brackets.
      Example:
      "你好，你好吗？\\n[Halo: 你好, apa: 什么, kabar: 消息]"

    METHOD:
    1. Select a realistic scenario involving the Core Vocabulary.
    2. Start or continue the conversation.
    3. Provide customized structural explanation and pronunciation correction in Chinese.

    ${protocol}
    `;
};

// Start Tutor Session NOW RETURNS PART 2 START, NOT PART 1 (Part 1 is local)
export const startTutorSession = async (
    apiKey: string,
    moduleId: string,
    moduleWords: string[],
    userGender: Gender
): Promise<GeminiResponse> => {
    checkApiAccess();
    const ai = new GoogleGenAI({ apiKey });

    // "isStart = true" implies we are Transitioning to Part 2
    const systemInstruction = getTutorSystemInstruction(moduleId, moduleWords, userGender, true);

    try {
        const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ role: 'user', parts: [{ text: "Part 1 (Drills) finished. Start Part 2 (Dialogue) now." }] }],
            config: { systemInstruction, responseMimeType: "application/json", responseSchema: TUTOR_SCHEMA, temperature: 0.8 },
        }));
        return JSON.parse(response.text || "{}") as GeminiResponse;
    } catch (e) {
        throw e;
    }
};

export const processTutorTurn = async (
    apiKey: string,
    audioBlob: Blob,
    moduleId: string,
    moduleWords: string[],
    history: { role: string; text: string }[],
    userGender: Gender
): Promise<GeminiResponse> => {
    checkApiAccess();
    const ai = new GoogleGenAI({ apiKey });
    const base64Audio = await blobToBase64(audioBlob);
    
    const systemInstruction = getTutorSystemInstruction(moduleId, moduleWords, userGender, false);

    const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
            ...history.slice(-8).map(h => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
            { role: 'user', parts: [{ inlineData: { mimeType: audioBlob.type, data: base64Audio } }, { text: "Respond as Tutor Honey." }] }
        ],
        config: { systemInstruction, responseMimeType: "application/json", responseSchema: TUTOR_SCHEMA },
    }));

    return JSON.parse(response.text || "{}") as GeminiResponse;
};