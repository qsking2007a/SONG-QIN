
export enum AppScreen {
  HOME = 'HOME',
  CHAT = 'CHAT',
  SETTINGS = 'SETTINGS',
  VOCABULARY = 'VOCABULARY',
  TTS = 'TTS',
  LEARNING = 'LEARNING'
}

export type Gender = 'MALE' | 'FEMALE';

export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type VocabSource = 'CHAT' | 'TTS' | 'SCENARIO' | 'LEARNING';

// New Interface for User Created Notebooks
export interface CustomCategory {
    id: string;
    name: string;
    createdAt: number;
}

export interface VocabularyItem {
  word: string;
  meaning: string;
  exampleSentence?: string;
  exampleMeaning?: string;
  
  // New Field for Mnemonic
  mnemonic?: string;
  
  // New Field for Focus/Star list
  isFocus?: boolean;

  // New Field for User Custom Notebooks
  customCategoryIds?: string[];

  // Source Tracking
  sources: VocabSource[]; 
  scenarioId?: string; // ID of the scenario where this word was encountered

  // SRS Fields
  nextReview: number; // Timestamp
  interval: number; // Days
  repetition: number; // Count of successful reviews
  easeFactor: number; // Difficulty multiplier (Standard SM-2 start is 2.5)
  failureCount?: number; // Cumulative times user forgot this word

  // History Tracking
  createdAt?: number; // Timestamp of when the word was added
}

export type VocabularyDisplay = Pick<VocabularyItem, 'word' | 'meaning' | 'exampleSentence' | 'exampleMeaning'> & { isFocus?: boolean };

export interface WordCardData extends VocabularyDisplay {
    pronunciation: string; // Phonetic guide
    imageUrl?: string; // Generated image URL
}

export interface LearningModule {
    id: string;
    dayCount: number;
    title: string;
    words: string[];
}

export interface AnswerVariation {
  textIndonesian: string;
  textChinese: string;
  label?: string; // e.g. "Formal", "Casual"
}

export interface LevelContent {
  message: string;
  messageTranslation: string;
  suggestedAnswer: string;
  suggestedAnswerTranslation: string;
  alternativeAnswers?: AnswerVariation[]; // Now supported in static content
  vocabulary: VocabularyDisplay[];
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  icon: string; // Emoji
  levels: Record<Difficulty, LevelContent>;
}

export interface UserSettings {
  gender: Gender; // AI Gender
  userGender: Gender; // User Gender
  speed: number;       // 0.5 - 2.0
}

export interface PronunciationDetail {
  word: string;
  issue: string; // The specific phoneme error
  suggestion: string; // How to fix it in Chinese
}

export interface PronunciationAnalysis {
  score: number; // 0-100
  details: PronunciationDetail[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  textIndonesian: string;
  textChinese: string;
  
  // New Fields for Teaching Mode
  suggestedAnswerIndonesian?: string; 
  suggestedAnswerChinese?: string;
  alternativeAnswers?: AnswerVariation[]; // Array of 3 variations
  vocabulary?: VocabularyDisplay[]; // Store extracted vocab here for display

  transcription?: string; // What the AI heard
  transcriptionTranslation?: string; // Translation of what the user said
  critique?: string; // General feedback
  pronunciationAnalysis?: PronunciationAnalysis; // Detailed phoneme feedback
  
  audioUrlIndonesian?: string; // Blob URL (Used for Model Reply OR User Recording)
  audioUrlSuggested?: string; // Blob URL for the suggested answer
  isLoadingAudio?: boolean;
}

export interface GeminiResponse {
  transcription: string;
  transcriptionTranslation?: string; // Added field
  critique: string;
  pronunciationAnalysis: PronunciationAnalysis;
  replyIndonesian: string;
  replyChinese: string;
  suggestedAnswerIndonesian: string;
  suggestedAnswerChinese: string;
  alternativeAnswers: AnswerVariation[];
  vocabulary: VocabularyDisplay[];
  sessionEnded?: boolean;
}

export interface Persona {
  id: string; // UUID or Timestamp
  gender: Gender; // Explicitly track gender
  scenarioId?: string; // Which scenario context this was created for
  
  name: string;
  age: number;
  job: string;
  personality: string;
  voiceName: string; // The AI selected voice ID
  avatarUrl?: string; // Base64 or Blob URL
  fullBodyUrl?: string; // Base64 or Blob URL
  description: string; // Text description for prompt generation
  
  // Suggestion for User to start conversation
  suggestedUserStart?: string;
  suggestedUserStartChinese?: string;
}

// --- NEW TYPES FOR TWO-LEVEL ONLINE SEARCH ---

// Level 1: Fast Result
export interface BasicSearchResult {
    queryType: 'ID' | 'EN' | 'CN';
    indonesian: string; // Explicit field
    chinese: string;    // Explicit field
    english: string;    // Explicit field
    partOfSpeech?: string;
    word: string; // Keep for compatibility (usually input or main result)
    meaning: string; // Keep for compatibility
}

// Level 2: Deep Analysis (The heavy stuff)
export interface DeepSearchResult {
    // For ID
    idDetails?: {
        mnemonics: string; 
        etymology?: string; 
        // Updated: Synonyms and Antonyms now include meaning (Chinese)
        synonyms: { word: string; meaning: string }[];
        antonyms: { word: string; meaning: string }[];
        scenarios: string[]; 
        commonPhrases: { phrase: string; meaning: string }[];
        sentences: { text: string; meaning: string }[];
    };

    // For CN (Kept for compatibility)
    cnDetails?: {
        synonyms: {
            word: string;
            meaning: string;
            frequency: 'HIGH' | 'MEDIUM' | 'LOW';
            sentence: string;
            sentenceMeaning: string;
        }[];
    };
}

export interface Song {
    id: string;
    title: string;
    artist: string;
    coverColor: string;
    lyrics: string; // Placeholder for now
}
