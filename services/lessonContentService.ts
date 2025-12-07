
import { LEARNING_MODULES } from "../constants";

// High Frequency Words (Neutral Priority, Count towards Limit)
export const HIGH_FREQ_WORDS = [
    "di", "ke", "dari", "lagi", "sudah", "belum", 
    "sini", "sana", "ayo", "yuk", "oke", 
    "saya", "kamu", "dia", "mau", "bisa", 
    "baik", "tidak", "apa"
];

export interface LessonScript {
    intro: { id: string; cn: string };
    vocabBatches: {
        words: string[]; // Max 3
        meanings: string[];
    }[];
    sentences: {
        id: string;
        cn: string;
        highlightWords: string[];
    }[];
}

// Helper to find module words
const getModule = (id: string) => LEARNING_MODULES.find(m => m.id === id);

// Fixed Content Generation for Part 1 (M1 - M25)
export const getFixedLessonContent = (moduleId: string): LessonScript => {
    const module = getModule(moduleId);
    if (!module) return { intro: {id:'', cn:''}, vocabBatches: [], sentences: [] };

    const words = module.words;
    
    // 1. Generate Intro
    const intro = {
        id: `Halo! Hari ini kita belajar kata: ${words.join(', ')}.`,
        cn: `你好！今天我们学习单词：${words.join(', ')}。`
    };

    // 2. Generate Vocab Batches (Groups of 3)
    const vocabBatches = [];
    for (let i = 0; i < words.length; i += 3) {
        vocabBatches.push({
            words: words.slice(i, i + 3),
            meanings: [] 
        });
    }

    // 3. Generate Fixed Sentences (Contextual usage of core words)
    let sentences: { id: string; cn: string; highlightWords: string[] }[] = [];

    switch (moduleId) {
        case 'M1': // Selamat, Terima kasih, Maaf
            sentences = [
                { id: "Selamat pagi, apa kabar?", cn: "早上好，你好吗？", highlightWords: ["Selamat"] },
                { id: "Terima kasih ya.", cn: "谢谢呀。", highlightWords: ["Terima kasih"] },
                { id: "Maaf, saya tidak bisa.", cn: "对不起，我不行。", highlightWords: ["Maaf"] }
            ];
            break;
        case 'M2': // Saya, Anda, Ya, Tidak
            sentences = [
                { id: "Saya mau makan.", cn: "我想吃饭。", highlightWords: ["Saya"] },
                { id: "Apakah Anda bisa?", cn: "您能行吗？", highlightWords: ["Anda"] },
                { id: "Ya, tidak apa-apa.", cn: "是的，没关系。", highlightWords: ["Ya", "Tidak"] }
            ];
            break;
        case 'M3': // Mau, Makan, Minum, Pergi, Datang
            sentences = [
                { id: "Saya mau makan nasi.", cn: "我想吃米饭。", highlightWords: ["Mau", "Makan"] },
                { id: "Ayo minum kopi.", cn: "来喝咖啡吧。", highlightWords: ["Minum"] },
                { id: "Dia pergi ke sana.", cn: "他去那里。", highlightWords: ["Pergi"] }
            ];
            break;
        case 'M4': // Uang, Berapa, Beli, Tolong, Ada
            sentences = [
                { id: "Ada uang berapa?", cn: "有多少钱？", highlightWords: ["Ada", "Uang", "Berapa"] },
                { id: "Saya mau beli ini.", cn: "我想买这个。", highlightWords: ["Beli"] },
                { id: "Tolong bantu saya.", cn: "请帮帮我。", highlightWords: ["Tolong"] }
            ];
            break;
        case 'M5': // Jalan, Rumah, Kantor, Di, Ke, Dari, Ini, Itu
            sentences = [
                { id: "Rumah saya di sana.", cn: "我家在那里。", highlightWords: ["Rumah", "Di"] },
                { id: "Saya ke kantor ini.", cn: "我去这个办公室。", highlightWords: ["Ke", "Kantor", "Ini"] },
                { id: "Jalan dari mana?", cn: "从哪条路走？", highlightWords: ["Jalan", "Dari"] }
            ];
            break;
        case 'M6': // Sakit, Lelah, Baik, Buruk, Besar, Kecil, Lama, Baru
            sentences = [
                { id: "Saya merasa lelah.", cn: "我觉得累。", highlightWords: ["Lelah"] },
                { id: "Rumah ini besar.", cn: "这房子很大。", highlightWords: ["Besar"] },
                { id: "Kabar baik atau buruk?", cn: "好消息还是坏消息？", highlightWords: ["Baik", "Buruk"] }
            ];
            break;
        case 'M7': // Sekarang, Hari, Tahun, Benar, Salah, Sudah, Belum
            sentences = [
                { id: "Sekarang hari apa?", cn: "今天是星期几？", highlightWords: ["Sekarang", "Hari"] },
                { id: "Itu benar, bukan salah.", cn: "那是对的，不是错的。", highlightWords: ["Benar", "Salah"] },
                { id: "Sudah makan atau belum?", cn: "吃过了还是没吃？", highlightWords: ["Sudah", "Belum"] }
            ];
            break;
        case 'M8': // Suka, Tidak suka, Senang, Sedih, Tahu, Lihat, Dengar, Pikir, Mahu, Murah
            sentences = [
                { id: "Saya suka melihat itu.", cn: "我喜欢看那个。", highlightWords: ["Suka", "Lihat"] },
                { id: "Jangan sedih, harus senang.", cn: "别难过，要开心。", highlightWords: ["Sedih", "Senang"] },
                { id: "Saya pikir itu murah.", cn: "我想那个很便宜。", highlightWords: ["Pikir", "Murah"] }
            ];
            break;
        case 'M9': // Dan, Atau, Tapi, Karena, Untuk, Dengan, Semua, Hanya, Lagi, Dulu
            sentences = [
                { id: "Saya dan kamu.", cn: "我和你。", highlightWords: ["Dan"] },
                { id: "Ini untuk semua orang.", cn: "这是给所有人的。", highlightWords: ["Untuk", "Semua"] },
                { id: "Saya mau lagi.", cn: "我还要。", highlightWords: ["Lagi"] }
            ];
            break;
        case 'M10': // Akan, Harus, Bisa, Minta, Memberi, Terima, Jual, Tolong, Bicara, Tanya
            sentences = [
                { id: "Saya akan bicara.", cn: "我会说话。", highlightWords: ["Akan", "Bicara"] },
                { id: "Harus tanya dulu.", cn: "必须先问。", highlightWords: ["Harus", "Tanya"] },
                { id: "Tolong terima ini.", cn: "请收下这个。", highlightWords: ["Tolong", "Terima"] }
            ];
            break;
        case 'M11': // Satu, Dua, Tiga, Sepuluh, Ratus, Ribu, Juta, Banyak, Sedikit, Besok, Kemarin
            sentences = [
                { id: "Satu, dua, tiga.", cn: "一，二，三。", highlightWords: ["Satu", "Dua", "Tiga"] },
                { id: "Harganya sepuluh ribu.", cn: "价格是一万。", highlightWords: ["Sepuluh", "Ribu"] },
                { id: "Besok ada banyak orang.", cn: "明天有很多人。", highlightWords: ["Besok", "Banyak"] }
            ];
            break;
        case 'M12': // Orang, Teman, Keluarga, Anak, Ayah, Ibu, Mobil, Kereta, Tiket, Kunci, Jawab
            sentences = [
                { id: "Ini keluarga saya.", cn: "这是我的家人。", highlightWords: ["Keluarga"] },
                { id: "Ayah dan Ibu pergi.", cn: "爸爸和妈妈走了。", highlightWords: ["Ayah", "Ibu"] },
                { id: "Kunci mobil di mana?", cn: "车钥匙在哪？", highlightWords: ["Kunci", "Mobil"] }
            ];
            break;
        case 'M13': // Apa, Siapa, Kapan, Bagaimana, Mana, Setiap, Bahkan, Kurang, Lebih, Paling, Juga, Sejak
            sentences = [
                { id: "Siapa nama kamu?", cn: "你叫什么名字？", highlightWords: ["Siapa"] },
                { id: "Kapan kita pergi?", cn: "我们什么时候走？", highlightWords: ["Kapan"] },
                { id: "Ini paling bagus.", cn: "这个最好。", highlightWords: ["Paling"] }
            ];
            break;
        case 'M14': // Duduk, Berdiri, Cepat, Lambat, Lari, Tulis, Baca, Buka, Tutup, Tarik, Dorong, Tunggu
            sentences = [
                { id: "Silakan duduk.", cn: "请坐。", highlightWords: ["Duduk"] },
                { id: "Buka pintu, jangan tutup.", cn: "开门，别关。", highlightWords: ["Buka", "Tutup"] },
                { id: "Tolong tulis ini.", cn: "请写下这个。", highlightWords: ["Tulis"] }
            ];
            break;
        case 'M15': // Guru, Dokter, Petani, Pedagang, Bank, Pasar, Polisi, Presiden, Negara, Kota
            sentences = [
                { id: "Ayah saya dokter.", cn: "我爸爸是医生。", highlightWords: ["Dokter"] },
                { id: "Pergi ke pasar.", cn: "去市场。", highlightWords: ["Pasar"] },
                { id: "Kota ini indah.", cn: "这座城市很美。", highlightWords: ["Kota"] }
            ];
            break;
        case 'M16': // Mengajar, Belajar, Mengerti, Membantu, Mencoba, Memimpin, Menjual, Membeli, Menemukan, Mencari
            sentences = [
                { id: "Saya sedang belajar.", cn: "我正在学习。", highlightWords: ["Belajar"] },
                { id: "Saya mengerti.", cn: "我明白了。", highlightWords: ["Mengerti"] },
                { id: "Mencoba makanan baru.", cn: "尝试新食物。", highlightWords: ["Mencoba"] }
            ];
            break;
        case 'M17': // Harapan, Kekuatan, Kesempatan, Alasan, Masalah, Keputusan, Perasaan, Kenyataan, Mimpi, Tujuan
            sentences = [
                { id: "Apa alasan kamu?", cn: "你的理由是什么？", highlightWords: ["Alasan"] },
                { id: "Tidak ada masalah.", cn: "没问题。", highlightWords: ["Masalah"] },
                { id: "Ini mimpi saya.", cn: "这是我的梦想。", highlightWords: ["Mimpi"] }
            ];
            break;
        case 'M18': // Mulai, Selesai, Ubah, Ganti, Tinggal, Tiba, Kembali, Terus, Berhenti, Lanjut
            sentences = [
                { id: "Kapan mulai?", cn: "什么时候开始？", highlightWords: ["Mulai"] },
                { id: "Sudah selesai.", cn: "已经结束了。", highlightWords: ["Selesai"] },
                { id: "Jangan berhenti.", cn: "别停。", highlightWords: ["Berhenti"] }
            ];
            break;
        case 'M19': // Bersih, Kotor, Indah, Jelek, Warna, Merah, Biru, Hijau, Kuning, Putih
            sentences = [
                { id: "Langit warna biru.", cn: "天空是蓝色的。", highlightWords: ["Warna", "Biru"] },
                { id: "Baju merah itu indah.", cn: "那件红衣服很美。", highlightWords: ["Merah", "Indah"] },
                { id: "Kamar ini bersih.", cn: "这房间很干净。", highlightWords: ["Bersih"] }
            ];
            break;
        case 'M20': // Waktu, Tempat, Kehidupan, Dunia, Hukum, Agama, Budaya, Pengalaman, Pengetahuan
            sentences = [
                { id: "Tidak ada waktu.", cn: "没有时间。", highlightWords: ["Waktu"] },
                { id: "Tempat ini bagus.", cn: "这个地方很好。", highlightWords: ["Tempat"] },
                { id: "Belajar budaya baru.", cn: "学习新文化。", highlightWords: ["Budaya"] }
            ];
            break;
        case 'M21': // Atas, Bawah, Depan, Belakang, Kiri, Kanan, Tengah, Sini, Sana, Sekitar
            sentences = [
                { id: "Lihat ke atas.", cn: "往上看。", highlightWords: ["Atas"] },
                { id: "Jalan ke depan.", cn: "往前走。", highlightWords: ["Depan"] },
                { id: "Belok kiri.", cn: "左转。", highlightWords: ["Kiri"] }
            ];
            break;
        case 'M22': // Lebih, Kurang, Penuh, Kosong, Cuma, Tadi, Besok, Nanti, Hampir, Seluruh
            sentences = [
                { id: "Kurang lebih sama.", cn: "差不多一样。", highlightWords: ["Kurang", "Lebih"] },
                { id: "Gelas ini penuh.", cn: "这杯子满了。", highlightWords: ["Penuh"] },
                { id: "Sampai jumpa nanti.", cn: "回头见。", highlightWords: ["Nanti"] }
            ];
            break;
        case 'M23': // Meskipun, Tanpa, Lebih baik, Paling bagus, Terlalu, Jelas, Mungkin, Pasti, Hanya, Juga
            sentences = [
                { id: "Itu terlalu mahal.", cn: "那太贵了。", highlightWords: ["Terlalu"] },
                { id: "Mungkin dia lupa.", cn: "也许他忘了。", highlightWords: ["Mungkin"] },
                { id: "Ini lebih baik.", cn: "这个更好。", highlightWords: ["Lebih baik"] }
            ];
            break;
        case 'M24': // Gembira, Kecewa, Marah, Takut, Nyaman, Sulit, Mudah, Biasa, Asing, Sering
            sentences = [
                { id: "Saya sangat gembira.", cn: "我非常高兴。", highlightWords: ["Gembira"] },
                { id: "Jangan marah.", cn: "别生气。", highlightWords: ["Marah"] },
                { id: "Ini tidak sulit.", cn: "这不难。", highlightWords: ["Sulit"] }
            ];
            break;
        case 'M25': // Sebentar, Lama, Singkat, Awal, Akhir, Sesudah, Sebelum, Kemudian, Bahkan, Daripada
            sentences = [
                { id: "Tunggu sebentar.", cn: "等一会儿。", highlightWords: ["Sebentar"] },
                { id: "Cuci tangan sebelum makan.", cn: "饭前洗手。", highlightWords: ["Sebelum"] },
                { id: "Lebih baik ini daripada itu.", cn: "这个比那个好。", highlightWords: ["Daripada"] }
            ];
            break;
        default:
            // Fallback Generator
            sentences = words.slice(0, 3).map(w => ({
                id: `Saya belajar ${w}.`, 
                cn: `我正在学习 ${w}。`,
                highlightWords: [w]
            }));
            break;
    }

    return { intro, vocabBatches, sentences };
};
