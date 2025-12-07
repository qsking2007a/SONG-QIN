
import { Persona, Gender } from "../types";

// Database of Indonesian Names
export const NAMES = {
  MALE: ['Budi', 'Rizky', 'Agus', 'Putra', 'Dimas', 'Eko', 'Fajar', 'Bayu', 'Adi', 'Reza', 'Kevin', 'Diki', 'Hendra', 'Joko', 'Made', 'Wayan'],
  FEMALE: ['Siti', 'Dewi', 'Putri', 'Indah', 'Rina', 'Ayu', 'Sari', 'Lestari', 'Mega', 'Nisa', 'Fitri', 'Dian', 'Ratna', 'Yulia', 'Intan', 'Wulan']
};

// Database of Jobs (Bilingual)
export const JOBS = [
  { id: 'Guru', cn: '老师', en: 'Teacher', uniform: 'teacher outfit' },
  { id: 'Dokter', cn: '医生', en: 'Doctor', uniform: 'doctor white coat' },
  { id: 'Mahasiswa', cn: '大学生', en: 'Student', uniform: 'casual hoodie' },
  { id: 'Pemandu Wisata', cn: '导游', en: 'Tour Guide', uniform: 'safari hat' },
  { id: 'Karyawan', cn: '公司职员', en: 'Office Worker', uniform: 'office suit' },
  { id: 'Pedagang', cn: '商人', en: 'Merchant', uniform: 'batik shirt' },
  { id: 'Seniman', cn: '艺术家', en: 'Artist', uniform: 'colorful clothes' },
  { id: 'Koki', cn: '厨师', en: 'Chef', uniform: 'chef uniform' },
  { id: 'Polisi', cn: '警察', en: 'Police', uniform: 'police uniform' },
  { id: 'Penulis', cn: '作家', en: 'Writer', uniform: 'sweater' },
  { id: 'Musisi', cn: '音乐家', en: 'Musician', uniform: 'leather jacket' },
  { id: 'Arsitek', cn: '建筑师', en: 'Architect', uniform: 'casual shirt' }
];

// Database of Personalities (Bilingual)
export const PERSONALITIES = [
  { id: 'Ramah', cn: '友善 (Ramah)', en: 'Friendly', prompt: 'smiling' },
  { id: 'Lucu', cn: '幽默 (Lucu)', en: 'Funny', prompt: 'laughing' },
  { id: 'Serius', cn: '严肃 (Serius)', en: 'Serious', prompt: 'serious look' },
  { id: 'Ceria', cn: '开朗 (Ceria)', en: 'Cheerful', prompt: 'big smile' },
  { id: 'Tenang', cn: '冷静 (Tenang)', en: 'Calm', prompt: 'calm face' },
  { id: 'Sopan', cn: '礼貌 (Sopan)', en: 'Polite', prompt: 'gentle smile' },
  { id: 'Semangat', cn: '热情 (Semangat)', en: 'Energetic', prompt: 'energetic' }
];

const getRandomElement = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

interface CustomPersonaDetails {
    name: string;
    age: number;
    gender: Gender;
    job: string;
    personality: string;
    bio?: string;
}

export const generateLocalPersona = (gender: Gender, scenarioTitle: string, customDetails?: CustomPersonaDetails): Persona => {
  let name, age, job, personality, voiceName, visualDesc, jobDisplay;

  if (customDetails) {
      // --- CUSTOM MODE ---
      name = customDetails.name;
      age = customDetails.age;
      gender = customDetails.gender; // Use custom gender override
      jobDisplay = customDetails.job;
      personality = customDetails.personality;
      
      // Construct prompt from custom fields
      visualDesc = `cute 3d claymorphism character, ${age}yo Indonesian ${gender.toLowerCase()}, ${customDetails.job}, ${customDetails.personality}, white background`;
      
      // Determine voice based on custom gender
      voiceName = gender === 'MALE' ? 'Fenrir' : 'Kore';
  } else {
      // --- RANDOM MODE ---
      name = getRandomElement(gender === 'MALE' ? NAMES.MALE : NAMES.FEMALE);
      age = getRandomInt(20, 35);
      const jobObj = getRandomElement(JOBS);
      const personalityObj = getRandomElement(PERSONALITIES);
      jobDisplay = `${jobObj.cn} (${jobObj.id})`;
      personality = personalityObj.cn;
      
      visualDesc = `cute 3d claymorphism character, ${age}yo Indonesian ${gender.toLowerCase()}, ${jobObj.en}, ${jobObj.uniform}, ${personalityObj.en}, white background`;
      voiceName = gender === 'MALE' ? 'Fenrir' : 'Kore';
  }

  // 3. Generate Image URLs DIRECTLY (Instant, no API wait)
  const seed = Math.floor(Math.random() * 1000000); 

  // Avatar: 200x200 is sufficient for mobile icons and loads faster
  const avatarPrompt = encodeURIComponent(`close-up headshot icon, ${visualDesc}`);
  
  // Full Body: 250x500 maintains 1:2 ratio but reduces pixel count for speed
  const fullBodyPrompt = encodeURIComponent(`full body standing, visible shoes, ${visualDesc}`);

  // Pollinations.ai URL construction - OPTIMIZED FOR SPEED
  const avatarUrl = `https://image.pollinations.ai/prompt/${avatarPrompt}?width=200&height=200&nologo=true&model=turbo&seed=${seed}`;
  const fullBodyUrl = `https://image.pollinations.ai/prompt/${fullBodyPrompt}?width=250&height=500&nologo=true&model=turbo&seed=${seed}`;

  // 4. Construct Opening Sentences based on Scenario
  let userStart = "";
  let userStartCn = "";

  if (scenarioTitle.includes('Intro') || scenarioTitle.includes('自我介绍')) {
    userStart = `Halo ${name}, boleh kenalan?`;
    userStartCn = `你好 ${name}，可以认识一下吗？`;
  } else if (scenarioTitle.includes('Restaurant') || scenarioTitle.includes('餐厅')) {
    userStart = `Halo ${name}, menu apa yang enak di sini?`;
    userStartCn = `你好 ${name}，这里什么菜好吃？`;
  } else if (scenarioTitle.includes('Taxi') || scenarioTitle.includes('出租车')) {
    userStart = `Pak/Bu ${name}, tolong antar saya ke hotel.`;
    userStartCn = `${name} 师傅/女士，请送我去酒店。`;
  } else if (scenarioTitle.includes('Shopping') || scenarioTitle.includes('购买')) {
    userStart = `Halo ${name}, barang ini harganya berapa?`;
    userStartCn = `你好 ${name}，这个东西多少钱？`;
  } else {
    // Default / Custom
    userStart = `Halo ${name}, apa pendapatmu tentang topik ini?`;
    userStartCn = `你好 ${name}，你对这个话题怎么看？`;
  }

  return {
    id: Date.now().toString(),
    gender,
    name,
    age,
    job: jobDisplay,
    personality: personality,
    voiceName,
    description: customDetails?.bio || visualDesc, // Store Custom Bio if present, else prompt
    scenarioId: scenarioTitle,
    suggestedUserStart: userStart,
    suggestedUserStartChinese: userStartCn,
    avatarUrl: avatarUrl, // Instant URL
    fullBodyUrl: fullBodyUrl // Instant URL
  };
};
