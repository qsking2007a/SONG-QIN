
import { Scenario, UserSettings, LearningModule, Persona, Song } from './types';

// Simplified Voice Mapping
export const VOICE_MAP = {
  MALE: 'Fenrir',
  FEMALE: 'Kore'
};

export const DEFAULT_SETTINGS: UserSettings = {
  gender: 'FEMALE', // AI Gender
  userGender: 'MALE', // User Gender default
  speed: 1.0,
};

// Client-side soft limit for display purposes only
export const DAILY_API_SOFT_LIMIT = 50;

// --- PRESET PERSONA: HONEY ---
// We define the SOURCE URLs here.
// App.tsx will detect if these are URLs (http) or Base64 data.
// If URLs, it will download them once and save the Base64 version to localStorage.
const HONEY_SEED = 9527; // Fixed seed for consistency
const HONEY_AVATAR_URL = `https://image.pollinations.ai/prompt/close-up%20headshot%20icon%2C%20female%20robot%20named%20Honey%2C%209527%20years%20old%2C%20Proxima%20Centauri%20Cognitive%20Healer%2C%20extremely%20gentle%20expression%2C%20soft%20glowing%20eyes%2C%20white%20and%20pastel%20pink%20sleek%20metal%2C%20futuristic%20sci-fi%2C%203d%20claymorphism%20style%2C%20cute%2C%20high%20quality%2C%20white%20background?width=200&height=200&nologo=true&model=turbo&seed=${HONEY_SEED}`;

const HONEY_BODY_URL = `https://image.pollinations.ai/prompt/full%20body%20standing%2C%20visible%20shoes%2C%20female%20robot%20named%20Honey%2C%209527%20years%20old%2C%20Proxima%20Centauri%20Cognitive%20Healer%2C%20extremely%20gentle%20expression%2C%20soft%20glowing%20eyes%2C%20white%20and%20pastel%20pink%20sleek%20metal%2C%20futuristic%20sci-fi%2C%203d%20claymorphism%20style%2C%20cute%2C%20high%20quality%2C%20white%20background?width=250&height=500&nologo=true&model=turbo&seed=${HONEY_SEED}`;

export const HONEY_PERSONA: Persona = {
    id: 'honey_9527_default',
    gender: 'FEMALE',
    name: 'Honey',
    age: 9527,
    job: '比邻星认知疗愈师 (Healer)',
    personality: '极其温和 (Sangat Lembut)',
    voiceName: 'Kore',
    description: 'Female robot named Honey, 9527 years old, Proxima Centauri Cognitive Healer, extremely gentle expression, soft glowing eyes, white and pastel pink sleek metal, futuristic sci-fi, 3d claymorphism style, cute, high quality',
    avatarUrl: HONEY_AVATAR_URL,
    fullBodyUrl: HONEY_BODY_URL,
    suggestedUserStart: 'Halo Honey, saya butuh bantuan.',
    suggestedUserStartChinese: '你好Honey，我需要帮助。'
};

export const LEARNING_MODULES: LearningModule[] = [
  { id: 'M1', dayCount: 2, title: '出门在外，要礼貌', words: ['Selamat', 'Terima kasih', 'Maaf'] },
  { id: 'M2', dayCount: 3, title: '你和我，谁不对？', words: ['Saya', 'Anda', 'Ya', 'Tidak'] },
  { id: 'M3', dayCount: 3, title: '饿肚子，要咋办？', words: ['Mau', 'Makan', 'Minum', 'Pergi', 'Datang'] },
  { id: 'M4', dayCount: 4, title: '多少钱？帮帮我！', words: ['Uang', 'Berapa', 'Beli', 'Tolong', 'Ada'] },
  { id: 'M5', dayCount: 4, title: '这是啥？家在哪？', words: ['Jalan', 'Rumah', 'Kantor', 'Di', 'Ke', 'Dari', 'Ini', 'Itu'] },
  { id: 'M6', dayCount: 4, title: '我很好，我很累', words: ['Sakit', 'Lelah', 'Baik', 'Buruk', 'Besar', 'Kecil', 'Lama', 'Baru'] },
  { id: 'M7', dayCount: 4, title: '每天干活，哪不对？', words: ['Sekarang', 'Hari', 'Tahun', 'Benar', 'Salah', 'Sudah', 'Belum'] },
  { id: 'M8', dayCount: 5, title: '我喜欢，我讨厌', words: ['Suka', 'Tidak suka', 'Senang', 'Sedih', 'Tahu', 'Lihat', 'Dengar', 'Pikir', 'Mahu', 'Murah'] },
  { id: 'M9', dayCount: 3, title: '但是因为，会聊天', words: ['Dan', 'Atau', 'Tapi', 'Karena', 'Untuk', 'Dengan', 'Semua', 'Hanya', 'Lagi', 'Dulu'] },
  { id: 'M10', dayCount: 3, title: '必须明天做的事', words: ['Akan', 'Harus', 'Bisa', 'Minta', 'Memberi', 'Terima', 'Jual', 'Tolong', 'Bicara', 'Tanya'] },
  { id: 'M11', dayCount: 5, title: '买单要会123', words: ['Satu', 'Dua', 'Tiga', 'Sepuluh', 'Ratus', 'Ribu', 'Juta', 'Banyak', 'Sedikit', 'Besok', 'Kemarin'] },
  { id: 'M12', dayCount: 3, title: '家人出门，我开车', words: ['Orang', 'Teman', 'Keluarga', 'Anak', 'Ayah', 'Ibu', 'Mobil', 'Kereta', 'Tiket', 'Kunci', 'Jawab'] },
  { id: 'M13', dayCount: 4, title: '你咋问，我咋答？', words: ['Apa', 'Siapa', 'Kapan', 'Bagaimana', 'Mana', 'Setiap', 'Bahkan', 'Kurang', 'Lebih', 'Paling', 'Juga', 'Sejak'] },
  { id: 'M14', dayCount: 3, title: '坐下站起，学一学', words: ['Duduk', 'Berdiri', 'Cepat', 'Lambat', 'Lari', 'Tulis', 'Baca', 'Buka', 'Tutup', 'Tarik', 'Dorong', 'Tunggu'] },
  { id: 'M15', dayCount: 3, title: '身份地位，要分明', words: ['Guru', 'Dokter', 'Petani', 'Pedagang', 'Bank', 'Pasar', 'Polisi', 'Presiden', 'Negara', 'Kota'] },
  { id: 'M16', dayCount: 3, title: '理解意思，会教人', words: ['Mengajar', 'Belajar', 'Mengerti', 'Membantu', 'Mencoba', 'Memimpin', 'Menjual', 'Membeli', 'Menemukan', 'Mencari'] },
  { id: 'M17', dayCount: 3, title: '愿望实现，感受好', words: ['Harapan', 'Kekuatan', 'Kesempatan', 'Alasan', 'Masalah', 'Keputusan', 'Perasaan', 'Kenyataan', 'Mimpi', 'Tujuan'] },
  { id: 'M18', dayCount: 3, title: '开始结束，变化多', words: ['Mulai', 'Selesai', 'Ubah', 'Ganti', 'Tinggal', 'Tiba', 'Kembali', 'Terus', 'Berhenti', 'Lanjut'] },
  { id: 'M19', dayCount: 4, title: '看颜色，说细节', words: ['Bersih', 'Kotor', 'Indah', 'Jelek', 'Warna', 'Merah', 'Biru', 'Hijau', 'Kuning', 'Putih'] },
  { id: 'M20', dayCount: 3, title: '吹牛逼，要理解', words: ['Waktu', 'Tempat', 'Kehidupan', 'Dunia', 'Hukum', 'Agama', 'Budaya', 'Pengalaman', 'Pengetahuan'] },
  { id: 'M21', dayCount: 3, title: '方向对了，有位置', words: ['Atas', 'Bawah', 'Depan', 'Belakang', 'Kiri', 'Kanan', 'Tengah', 'Sini', 'Sana', 'Sekitar'] },
  { id: 'M22', dayCount: 3, title: '用语强化，更地道', words: ['Lebih', 'Kurang', 'Penuh', 'Kosong', 'Cuma', 'Tadi', 'Besok', 'Nanti', 'Hampir', 'Seluruh'] },
  { id: 'M23', dayCount: 3, title: '连词组句，我看行', words: ['Meskipun', 'Tanpa', 'Lebih baik', 'Paling bagus', 'Terlalu', 'Jelas', 'Mungkin', 'Pasti', 'Hanya', 'Juga'] },
  { id: 'M24', dayCount: 3, title: '女人情绪，多变化', words: ['Gembira', 'Kecewa', 'Marah', 'Takut', 'Nyaman', 'Sulit', 'Mudah', 'Biasa', 'Asing', 'Sering'] },
  { id: 'M25', dayCount: 3, title: '赚钱多，要学会', words: ['Sebentar', 'Lama', 'Singkat', 'Awal', 'Akhir', 'Sesudah', 'Sebelum', 'Kemudian', 'Bahkan', 'Daripada'] },
];

export const WORD_TRANSLATIONS: Record<string, string> = {
  "Selamat": "祝贺/平安", "Terima kasih": "谢谢", "Maaf": "对不起",
  "Saya": "我", "Anda": "您", "Ya": "是/对", "Tidak": "不/不是",
  "Mau": "想要", "Makan": "吃", "Minum": "喝", "Pergi": "去", "Datang": "来",
  "Uang": "钱", "Berapa": "多少", "Beli": "买", "Tolong": "请/帮忙", "Ada": "有",
  "Jalan": "路/走", "Rumah": "家/房子", "Kantor": "办公室", "Di": "在", "Ke": "去/往", "Dari": "从", "Ini": "这", "Itu": "那",
  "Sakit": "生病/痛", "Lelah": "累", "Baik": "好", "Buruk": "坏", "Besar": "大", "Kecil": "小", "Lama": "久/旧", "Baru": "新",
  "Sekarang": "现在", "Hari": "天/日子", "Tahun": "年", "Benar": "对/正确", "Salah": "错", "Sudah": "已经", "Belum": "尚未",
  "Suka": "喜欢", "Tidak suka": "不喜欢", "Senang": "高兴", "Sedih": "难过", "Tahu": "知道", "Lihat": "看", "Dengar": "听", "Pikir": "想/认为", "Mahu": "想要", "Murah": "便宜",
  "Dan": "和", "Atau": "或者", "Tapi": "但是", "Karena": "因为", "Untuk": "为了/给", "Dengan": "和/用", "Semua": "所有", "Hanya": "只有", "Lagi": "再/又", "Dulu": "以前",
  "Akan": "将要", "Harus": "必须", "Bisa": "能/会", "Minta": "请求/要", "Memberi": "给", "Terima": "接受", "Jual": "卖", "Bicara": "说话", "Tanya": "问",
  "Satu": "一", "Dua": "二", "Tiga": "三", "Sepuluh": "十", "Ratus": "百", "Ribu": "千", "Juta": "百万", "Banyak": "多", "Sedikit": "少", "Besok": "明天", "Kemarin": "昨天",
  "Orang": "人", "Teman": "朋友", "Keluarga": "家庭", "Anak": "孩子", "Ayah": "父亲", "Ibu": "母亲", "Mobil": "汽车", "Kereta": "火车", "Tiket": "票", "Kunci": "钥匙", "Jawab": "回答",
  "Apa": "什么", "Siapa": "谁", "Kapan": "什么时候", "Bagaimana": "怎么样", "Mana": "哪", "Setiap": "每个", "Bahkan": "甚至", "Kurang": "少/缺", "Lebih": "更/多", "Paling": "最", "Juga": "也", "Sejak": "自从",
  "Duduk": "坐", "Berdiri": "站", "Cepat": "快", "Lambat": "慢", "Lari": "跑", "Tulis": "写", "Baca": "读", "Buka": "开", "Tutup": "关", "Tarik": "拉", "Dorong": "推", "Tunggu": "等",
  "Guru": "老师", "Dokter": "医生", "Petani": "农民", "Pedagang": "商人", "Bank": "银行", "Pasar": "市场", "Polisi": "警察", "Presiden": "总统", "Negara": "国家", "Kota": "城市",
  "Mengajar": "教", "Belajar": "学习", "Mengerti": "明白", "Membantu": "帮助", "Mencoba": "尝试", "Memimpin": "领导", "Menjual": "销售", "Membeli": "购买", "Menemukan": "发现", "Mencari": "寻找",
  "Harapan": "希望", "Kekuatan": "力量", "Kesempatan": "机会", "Alasan": "理由", "Masalah": "问题", "Keputusan": "决定", "Perasaan": "感觉", "Kenyataan": "现实", "Mimpi": "梦想", "Tujuan": "目标",
  "Mulai": "开始", "Selesai": "完成", "Ubah": "改变", "Ganti": "更换", "Tinggal": "住/留下", "Tiba": "到达", "Kembali": "返回", "Terus": "继续", "Berhenti": "停止", "Lanjut": "继续",
  "Bersih": "干净", "Kotor": "脏", "Indah": "美丽", "Jelek": "丑", "Warna": "颜色", "Merah": "红", "Biru": "蓝", "Hijau": "绿", "Kuning": "黄", "Putih": "白",
  "Waktu": "时间", "Tempat": "地方", "Kehidupan": "生活", "Dunia": "世界", "Hukum": "法律", "Agama": "宗教", "Budaya": "文化", "Pengalaman": "经验", "Pengetahuan": "知识",
  "Atas": "上", "Bawah": "下", "Depan": "前", "Belakang": "后", "Kiri": "左", "Kanan": "右", "Tengah": "中", "Sini": "这里", "Sana": "那里", "Sekitar": "周围",
  "Penuh": "满", "Kosong": "空", "Cuma": "只是", "Tadi": "刚才", "Nanti": "稍后", "Hampir": "几乎", "Seluruh": "整个",
  "Meskipun": "虽然", "Tanpa": "没有/无", "Lebih baik": "更好", "Paling bagus": "最好", "Terlalu": "太", "Jelas": "清楚", "Mungkin": "也许", "Pasti": "肯定",
  "Gembira": "高兴", "Kecewa": "失望", "Marah": "生气", "Takut": "害怕", "Nyaman": "舒适", "Sulit": "困难", "Mudah": "容易", "Biasa": "普通", "Asing": "陌生", "Sering": "经常",
  "Sebentar": "一会儿", "Singkat": "简短", "Awal": "开始/早", "Akhir": "结束/晚", "Sesudah": "之后", "Sebelum": "之前", "Kemudian": "然后", "Daripada": "比起"
};

export const SONGS_DATA: Song[] = [
    { id: 'alphabet', title: '字母歌 (ABC)', artist: 'Lagu Anak', coverColor: 'bg-indigo-400', lyrics: "A B C D E F G..." }
];

// --- 60 MOTIVATIONAL QUOTES (Stored here) ---
export const MOTIVATIONAL_QUOTES_60 = [
    "坚持就是胜利 (Bertahan adalah kemenangan)",
    "每天进步一点点 (Maju sedikit setiap hari)",
    "语言是通往世界的钥匙 (Bahasa adalah kunci dunia)",
    "你比想象中更强 (Kamu lebih kuat dari dugaan)",
    "加油，未来可期 (Semangat, masa depan cerah)",
    "不要停下脚步 (Jangan berhenti melangkah)",
    "相信积累的力量 (Percaya kekuatan akumulasi)",
    "种一棵树最好的时间是现在 (Waktu terbaik mulai sekarang)",
    "失败是成功之母 (Kegagalan ibu kesuksesan)",
    "学习永远不晚 (Belajar tidak pernah terlambat)",
    "勇敢开口说 (Berani bicara)",
    "错误是学习的朋友 (Kesalahan adalah teman belajar)",
    "享受学习的过程 (Nikmati prosesnya)",
    "今天的努力，明天的收获 (Usaha hari ini, panen esok)",
    "保持好奇心 (Tetaplah penasaran)",
    "每一次练习都算数 (Setiap latihan berharga)",
    "你是最棒的 (Kamu yang terbaik)",
    "让印尼语成为习惯 (Jadikan bahasa kebiasaan)",
    "跨越语言的障碍 (Lampaui batasan bahasa)",
    "连接你我他 (Menghubungkan kita semua)",
    "打开新世界的大门 (Buka pintu dunia baru)",
    "梦想从这里起航 (Mimpi mulai dari sini)",
    "不仅是语言，更是文化 (Bukan cuma bahasa, tapi budaya)",
    "自信源于实力 (Percaya diri dari kemampuan)",
    "积少成多 (Sedikit demi sedikit lama-lama menjadi bukit)",
    "即使慢，也要不断前行 (Biar lambat asal selamat)",
    "不要轻言放弃 (Jangan mudah menyerah)",
    "挑战自我 (Tantang dirimu sendiri)",
    "你的潜力无限 (Potensimu tak terbatas)",
    "专注于当下 (Fokus pada saat ini)",
    "为了更好的自己 (Demi diri yang lebih baik)",
    "用语言丈量世界 (Ukur dunia dengan bahasa)",
    "沟通无国界 (Komunikasi tanpa batas)",
    "快乐学习 (Belajar dengan bahagia)",
    "坚持到底 (Bertahan sampai akhir)",
    "每一次发音都在进步 (Setiap ucapan adalah kemajuan)",
    "听懂就是胜利 (Mengerti adalah kemenangan)",
    "说得流利 (Bicara dengan lancar)",
    "像本地人一样思考 (Berpikir seperti warga lokal)",
    "拥抱新知识 (Rangkul pengetahuan baru)",
    "耐心是美德 (Kesabaran adalah kebajikan)",
    "只要功夫深 (Asal tekun pasti bisa)",
    "铁杵磨成针 (Usaha keras tak mengkhianati)",
    "在此刻闪耀 (Bersinar saat ini)",
    "不积跬步无以至千里 (Langkah kecil bawa jauh)",
    "为梦想窒息 (Hiduplah untuk mimpi)",
    "行动胜于空谈 (Tindakan lebih dari kata-kata)",
    "最好的投资是自己 (Investasi terbaik adalah diri sendiri)",
    "知识改变命运 (Pengetahuan ubah nasib)",
    "智慧照亮人生 (Kebijaksanaan terangi hidup)",
    "你可以做到的 (Kamu pasti bisa)",
    "不要害怕犯错 (Jangan takut salah)",
    "从错误中成长 (Tumbuh dari kesalahan)",
    "每一次对话都是机会 (Setiap obrolan adalah peluang)",
    "用心去感受 (Rasakan dengan hati)",
    "语言连接心灵 (Bahasa hubungkan hati)",
    "创造你的奇迹 (Ciptakan keajaibanmu)",
    "永不言弃 (Pantang menyerah)",
    "向着目标奔跑 (Lari menuju tujuan)",
    "成功就在前方 (Kesuksesan ada di depan)"
];

// --- ALPHABET DATA (A-Z) ---
export const ALPHABET_DATA = [
    { letter: 'A', pronounce: 'A', word: 'Apel', icon: '🍎', meaning: '苹果' },
    { letter: 'B', pronounce: 'Be', word: 'Buku', icon: '📚', meaning: '书本' },
    { letter: 'C', pronounce: 'Ce', word: 'Cerry', icon: '🍒', meaning: '樱桃' },
    { letter: 'D', pronounce: 'De', word: 'Donat', icon: '🍩', meaning: '甜甜圈' },
    { letter: 'E', pronounce: 'E', word: 'Es Krim', icon: '🍦', meaning: '冰淇淋' },
    { letter: 'F', pronounce: 'Ef', word: 'Film', icon: '🎞️', meaning: '电影' },
    { letter: 'G', pronounce: 'Ge', word: 'Gitar', icon: '🎸', meaning: '吉他' },
    { letter: 'H', pronounce: 'Ha', word: 'Hadiah', icon: '🎁', meaning: '礼物' },
    { letter: 'I', pronounce: 'I', word: 'Ikan', icon: '🐟', meaning: '鱼' },
    { letter: 'J', pronounce: 'Je', word: 'Jus', icon: '🍹', meaning: '果汁' },
    { letter: 'K', pronounce: 'Ka', word: 'Kue', icon: '🍰', meaning: '蛋糕' },
    { letter: 'L', pronounce: 'El', word: 'Lampu', icon: '💡', meaning: '灯泡' },
    { letter: 'M', pronounce: 'Em', word: 'Mobil', icon: '🚗', meaning: '汽车' },
    { letter: 'N', pronounce: 'En', word: 'Nanas', icon: '🍍', meaning: '菠萝' },
    { letter: 'O', pronounce: 'O', word: 'Obat', icon: '💊', meaning: '药' },
    { letter: 'P', pronounce: 'Pe', word: 'Pelangi', icon: '🌈', meaning: '彩虹' },
    { letter: 'Q', pronounce: 'Ki', word: 'Quran', icon: '📖', meaning: '古兰经' },
    { letter: 'R', pronounce: 'Er', word: 'Roti', icon: '🍞', meaning: '面包' },
    { letter: 'S', pronounce: 'Es', word: 'Sepatu', icon: '👞', meaning: '鞋子' },
    { letter: 'T', pronounce: 'Te', word: 'Topi', icon: '🧢', meaning: '帽子' },
    { letter: 'U', pronounce: 'U', word: 'Uang', icon: '💰', meaning: '钱' },
    { letter: 'V', pronounce: 'Ve', word: 'Vas', icon: '🏺', meaning: '花瓶' },
    { letter: 'W', pronounce: 'We', word: 'Wortel', icon: '🥕', meaning: '胡萝卜' },
    { letter: 'X', pronounce: 'Eks', word: 'Xilofon', icon: '🎹', meaning: '木琴' },
    { letter: 'Y', pronounce: 'Ye', word: 'Yoyo', icon: '🪀', meaning: '悠悠球' },
    { letter: 'Z', pronounce: 'Zet', word: 'Zebra', icon: '🦓', meaning: '斑马' },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'intro',
    title: '自我介绍 (Perkenalan)',
    description: '学习如何介绍自己和简单的寒暄',
    icon: '👋',
    levels: {
      BEGINNER: {
        message: 'Halo! Siapa nama?',
        messageTranslation: '你好！叫什么名字？',
        suggestedAnswer: 'Halo. Nama saya Ali.',
        suggestedAnswerTranslation: '你好。我叫Ali。',
        alternativeAnswers: [
            { textIndonesian: 'Halo. Nama saya Ali.', textChinese: '你好。我叫Ali。', label: '标准 (Standar)' },
            { textIndonesian: 'Halo. Aku Ali.', textChinese: '你好。我是Ali。', label: '休闲 (Santai)' },
            { textIndonesian: 'Saya Ali.', textChinese: '我叫Ali。', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
          { word: 'Halo', meaning: '你好', exampleSentence: 'Halo, apa kabar?', exampleMeaning: '你好，你好吗？' },
          { word: 'Nama', meaning: '名字', exampleSentence: 'Siapa nama kamu?', exampleMeaning: '你叫什么名字？' },
          { word: 'Saya', meaning: '我', exampleSentence: 'Saya dari Indonesia.', exampleMeaning: '我来自印尼。' }
        ]
      },
      INTERMEDIATE: {
        message: 'Halo! Siapa namamu? Dari mana?',
        messageTranslation: '你好！你叫什么名字？是哪里人？',
        suggestedAnswer: 'Halo! Nama saya Ali, dari Cina.',
        suggestedAnswerTranslation: '你好！我叫Ali，来自中国。',
        alternativeAnswers: [
            { textIndonesian: 'Halo! Nama saya Ali, dari Cina.', textChinese: '你好！我叫Ali，来自中国。', label: '标准 (Standar)' },
            { textIndonesian: 'Hai. Aku Ali, asalku Cina.', textChinese: '嗨。我是Ali，来自中国。', label: '休闲 (Santai)' },
            { textIndonesian: 'Saya Ali, orang Cina.', textChinese: '我是Ali，中国人。', label: '直接 (Langsung)' }
        ],
        vocabulary: [
          { word: 'Siapa', meaning: '谁', exampleSentence: 'Siapa itu?', exampleMeaning: '那是谁？' },
          { word: 'Dari mana', meaning: '来自哪里', exampleSentence: 'Kamu datang dari mana?', exampleMeaning: '你从哪里来？' },
          { word: 'Cina', meaning: '中国', exampleSentence: 'Dia belajar di Cina.', exampleMeaning: '他在中国学习。' }
        ]
      },
      ADVANCED: {
        message: 'Selamat siang. Boleh kenalan? Asalnya dari mana ya?',
        messageTranslation: '下午好。认识一下？您是哪里人啊？',
        suggestedAnswer: 'Siang. Tentu, saya Ali, aslinya dari Beijing.',
        suggestedAnswerTranslation: '下午好。当然，我是Ali，老家是北京的。',
        alternativeAnswers: [
            { textIndonesian: 'Siang. Tentu, saya Ali, aslinya dari Beijing.', textChinese: '下午好。当然，我是Ali，老家是北京的。', label: '礼貌 (Sopan)' },
            { textIndonesian: 'Siang. Boleh, aku Ali dari Beijing.', textChinese: '下午好。可以，我是来自北京的Ali。', label: '自然 (Natural)' },
            { textIndonesian: 'Halo. Saya Ali, asal Beijing.', textChinese: '你好。我是Ali，来自北京。', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
          { word: 'Boleh', meaning: '可以', exampleSentence: 'Boleh saya masuk?', exampleMeaning: '我可以进来吗？' },
          { word: 'Kenalan', meaning: '认识/相识', exampleSentence: 'Ayo kita kenalan.', exampleMeaning: '来，我们认识一下。' },
          { word: 'Aslinya', meaning: '原本/老家', exampleSentence: 'Dia aslinya orang Jawa.', exampleMeaning: '他老家是爪哇人。' }
        ]
      }
    }
  },
  {
    id: 'restaurant',
    title: '餐厅点餐 (Pesan Makanan)',
    description: '学习如何在餐厅点餐和用餐礼仪',
    icon: '🍽️',
    levels: {
      BEGINNER: {
        message: 'Mau pesan apa?',
        messageTranslation: '想点什么？',
        suggestedAnswer: 'Nasi goreng satu.',
        suggestedAnswerTranslation: '一份炒饭。',
        alternativeAnswers: [
            { textIndonesian: 'Saya mau nasi goreng satu.', textChinese: '我要一份炒饭。', label: '标准 (Standar)' },
            { textIndonesian: 'Nasi goreng satu.', textChinese: '一份炒饭。', label: '简洁 (Singkat)' },
            { textIndonesian: 'Aku pesan nasi goreng.', textChinese: '我点炒饭。', label: '休闲 (Santai)' }
        ],
        vocabulary: [
          { word: 'Pesan', meaning: '点餐/预订', exampleSentence: 'Saya mau pesan kopi.', exampleMeaning: '我想点咖啡。' },
          { word: 'Makan', meaning: '吃', exampleSentence: 'Ayo makan bersama.', exampleMeaning: '来一起吃饭。' },
          { word: 'Nasi goreng', meaning: '炒饭', exampleSentence: 'Nasi goreng ini enak.', exampleMeaning: '这炒饭很好吃。' }
        ]
      },
      INTERMEDIATE: {
        message: 'Selamat siang. Ini menunya. Mau pesan minum apa dulu?',
        messageTranslation: '中午好。这是菜单。先喝点什么？',
        suggestedAnswer: 'Saya mau es teh manis satu.',
        suggestedAnswerTranslation: '我要一杯甜冰茶。',
        alternativeAnswers: [
            { textIndonesian: 'Saya mau es teh manis satu.', textChinese: '我要一杯甜冰茶。', label: '标准 (Standar)' },
            { textIndonesian: 'Es teh manis aja dulu.', textChinese: '先来杯甜冰茶吧。', label: '口语 (Lisan)' },
            { textIndonesian: 'Minta es teh manis.', textChinese: '要甜冰茶。', label: '直接 (Langsung)' }
        ],
        vocabulary: [
          { word: 'Menu', meaning: '菜单', exampleSentence: 'Boleh lihat menunya?', exampleMeaning: '可以看菜单吗？' },
          { word: 'Minum', meaning: '喝/饮料', exampleSentence: 'Jangan lupa minum air.', exampleMeaning: '别忘了喝水。' },
          { word: 'Es teh', meaning: '冰茶', exampleSentence: 'Siang ini panas, enak minum es teh.', exampleMeaning: '今天中午很热，喝冰茶很爽。' }
        ]
      },
      ADVANCED: {
        message: 'Silakan. Apakah ada alergi makanan tertentu atau mau tingkat kepedasan khusus?',
        messageTranslation: '请。有过敏吗？或者辣度有什么要求？',
        suggestedAnswer: 'Tidak ada alergi. Tolong ayam bakarnya dibuat pedas ya.',
        suggestedAnswerTranslation: '没过敏。烤鸡请做得辣一点。',
        alternativeAnswers: [
            { textIndonesian: 'Tidak ada alergi. Tolong ayam bakarnya dibuat pedas ya.', textChinese: '没过敏。烤鸡请做得辣一点。', label: '详细 (Detail)' },
            { textIndonesian: 'Gak ada alergi kok. Ayamnya pedas ya.', textChinese: '没过敏。鸡肉要辣的。', label: '口语 (Gaul)' },
            { textIndonesian: 'Aman. Saya mau pedas.', textChinese: '没事。我要辣的。', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
          { word: 'Alergi', meaning: '过敏', exampleSentence: 'Saya alergi udang.', exampleMeaning: '我对虾过敏。' },
          { word: 'Pedas', meaning: '辣', exampleSentence: 'Orang Indonesia suka makan pedas.', exampleMeaning: '印尼人喜欢吃辣。' },
          { word: 'Ayam bakar', meaning: '烤鸡', exampleSentence: 'Ayam bakar Taliwang sangat terkenal.', exampleMeaning: 'Taliwang烤鸡非常有名。' }
        ]
      }
    }
  },
  {
    id: 'taxi',
    title: '乘坐出租车 (Naik Taksi)',
    description: '告诉司机目的地和路线',
    icon: '🚕',
    levels: {
      BEGINNER: {
        message: 'Ke mana?',
        messageTranslation: '去哪？',
        suggestedAnswer: 'Ke Hotel.',
        suggestedAnswerTranslation: '去酒店。',
        alternativeAnswers: [
            { textIndonesian: 'Saya mau ke Hotel.', textChinese: '我要去酒店。', label: '标准 (Standar)' },
            { textIndonesian: 'Ke Hotel.', textChinese: '去酒店。', label: '简洁 (Singkat)' },
            { textIndonesian: 'Antar ke Hotel ya.', textChinese: '送去酒店呀。', label: '自然 (Natural)' }
        ],
        vocabulary: [
          { word: 'Ke', meaning: '去/向', exampleSentence: 'Saya pergi ke sekolah.', exampleMeaning: '我去学校。' },
          { word: 'Mana', meaning: '哪', exampleSentence: 'Rumah kamu di mana?', exampleMeaning: '你家在哪？' },
          { word: 'Hotel', meaning: '酒店', exampleSentence: 'Hotel ini bagus.', exampleMeaning: '这家酒店很好。' }
        ]
      },
      INTERMEDIATE: {
        message: 'Mau pergi ke mana, Pak/Bu?',
        messageTranslation: '先生/女士，您要去哪里？',
        suggestedAnswer: 'Tolong ke Hotel Grand ya.',
        suggestedAnswerTranslation: '请去Grand酒店。',
        alternativeAnswers: [
            { textIndonesian: 'Tolong ke Hotel Grand ya.', textChinese: '请去Grand酒店。', label: '标准 (Standar)' },
            { textIndonesian: 'Ke Hotel Grand, Pak.', textChinese: '去Grand酒店，先生。', label: '口语 (Lisan)' },
            { textIndonesian: 'Saya mau ke Hotel Grand.', textChinese: '我要去Grand酒店。', label: '正式 (Formal)' }
        ],
        vocabulary: [
          { word: 'Pergi', meaning: '走/去', exampleSentence: 'Kapan kamu pergi?', exampleMeaning: '你什么时候走？' },
          { word: 'Tolong', meaning: '请/帮忙', exampleSentence: 'Tolong bantu saya.', exampleMeaning: '请帮帮我。' }
        ]
      },
      ADVANCED: {
        message: 'Siang Pak, sesuai aplikasi ya? Lewat tol atau jalan biasa?',
        messageTranslation: '下午好先生，按APP走的对吧？走高速还是普通路？',
        suggestedAnswer: 'Iya. Lewat tol saja biar cepat.',
        suggestedAnswerTranslation: '对。走高速吧，快一点。',
        alternativeAnswers: [
            { textIndonesian: 'Iya. Lewat tol saja biar cepat.', textChinese: '对。走高速吧，快一点。', label: '标准 (Standar)' },
            { textIndonesian: 'Sesuai aplikasi. Tol aja Pak.', textChinese: '按APP。走高速吧。', label: '口语 (Gaul)' },
            { textIndonesian: 'Lewat tol, terima kasih.', textChinese: '走高速，谢谢。', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
            { word: 'Sesuai', meaning: '符合/一致', exampleSentence: 'Ini tidak sesuai janji.', exampleMeaning: '这不符合约定。' },
            { word: 'Lewat', meaning: '经过/通过', exampleSentence: 'Saya lewat jalan ini.', exampleMeaning: '我经过这条路。' },
            { word: 'Tol', meaning: '高速公路', exampleSentence: 'Masuk jalan tol bayar.', exampleMeaning: '进高速公路要付费。' }
        ]
      }
    }
  },
  {
    id: 'shopping',
    title: '购买商品 (Belanja)',
    description: '在商店购买日常用品、衣服或纪念品',
    icon: '🛍️',
    levels: {
      BEGINNER: {
        message: 'Selamat datang. Cari apa?',
        messageTranslation: '欢迎光临。找什么？',
        suggestedAnswer: 'Saya mau beli air.',
        suggestedAnswerTranslation: '我想买水。',
        alternativeAnswers: [
            { textIndonesian: 'Saya mau beli air.', textChinese: '我想买水。', label: '标准 (Standar)' },
            { textIndonesian: 'Cari air.', textChinese: '找水。', label: '简洁 (Singkat)' },
            { textIndonesian: 'Ada air?', textChinese: '有水吗？', label: '询问 (Tanya)' }
        ],
        vocabulary: [
          { word: 'Beli', meaning: '买', exampleSentence: 'Ibu beli sayur di pasar.', exampleMeaning: '妈妈在市场买菜。' },
          { word: 'Air', meaning: '水', exampleSentence: 'Saya haus, minta air.', exampleMeaning: '我渴了，想要水。' },
          { word: 'Berapa', meaning: '多少', exampleSentence: 'Berapa harganya?', exampleMeaning: '价格是多少？' }
        ]
      },
      INTERMEDIATE: {
        message: 'Silakan masuk. Ada yang bisa saya bantu? Cari barang apa?',
        messageTranslation: '请进。有什么能帮您的？找什么商品？',
        suggestedAnswer: 'Saya sedang cari baju batik. Ada ukuran L?',
        suggestedAnswerTranslation: '我正在找巴迪克衬衫。有L号的吗？',
        alternativeAnswers: [
            { textIndonesian: 'Saya sedang cari baju batik. Ada ukuran L?', textChinese: '我正在找巴迪克衬衫。有L号的吗？', label: '标准 (Standar)' },
            { textIndonesian: 'Cari batik ukuran L, ada?', textChinese: '找L号的巴迪克，有吗？', label: '口语 (Lisan)' },
            { textIndonesian: 'Mau lihat baju batik ukuran L.', textChinese: '想看L号的巴迪克衬衫。', label: '直接 (Langsung)' }
        ],
        vocabulary: [
          { word: 'Baju', meaning: '衣服', exampleSentence: 'Baju ini bagus sekali.', exampleMeaning: '这件衣服很好看。' },
          { word: 'Ukuran', meaning: '尺寸', exampleSentence: 'Ukuran sepatu saya 40.', exampleMeaning: '我的鞋码是40。' },
          { word: 'Batik', meaning: '蜡染(印尼国服)', exampleSentence: 'Hari Jumat pakai batik.', exampleMeaning: '星期五穿蜡染衫。' }
        ]
      },
      ADVANCED: {
        message: 'Produk ini sedang promo, Kak. Beli 2 gratis 1. Tertarik ambil paket hemat?',
        messageTranslation: '这个产品正在促销，亲。买二送一。有兴趣拿优惠装吗？',
        suggestedAnswer: 'Wah menarik. Kalau begitu saya ambil paketnya. Bisa bayar pakai QRIS?',
        suggestedAnswerTranslation: '哇很有趣。那样的话我拿这个套餐。可以用QRIS支付吗？',
        alternativeAnswers: [
            { textIndonesian: 'Wah menarik. Kalau begitu saya ambil paketnya.', textChinese: '哇很有趣。那样的话我拿这个套餐。', label: '标准 (Standar)' },
            { textIndonesian: 'Boleh deh, saya ambil promonya.', textChinese: '行吧，我拿这个促销装。', label: '口语 (Gaul)' },
            { textIndonesian: 'Saya ambil. Bisa QRIS?', textChinese: '我要了。能用QRIS吗？', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
          { word: 'Promo', meaning: '促销', exampleSentence: 'Ada promo besar di mall.', exampleMeaning: '商场有大促销。' },
          { word: 'Gratis', meaning: '免费', exampleSentence: 'Parkir di sini gratis.', exampleMeaning: '这里停车免费。' },
          { word: 'Paket', meaning: '套餐/包裹', exampleSentence: 'Saya terima paket dari kurir.', exampleMeaning: '我收到了快递员的包裹。' }
        ]
      }
    }
  },
  {
    id: 'custom',
    title: '自定义场景 (Topik Bebas)',
    description: '自由选择话题，聊聊兴趣、工作或生活',
    icon: '✨',
    levels: {
      BEGINNER: {
        message: 'Halo! Kita mau ngobrol tentang apa?',
        messageTranslation: '你好！我们要聊点什么？',
        suggestedAnswer: 'Ngobrol tentang hobi.',
        suggestedAnswerTranslation: '聊聊爱好。',
        alternativeAnswers: [
            { textIndonesian: 'Ngobrol tentang hobi.', textChinese: '聊聊爱好。', label: '标准 (Standar)' },
            { textIndonesian: 'Tentang keluarga.', textChinese: '关于家庭。', label: '话题 (Topik)' },
            { textIndonesian: 'Makanan.', textChinese: '食物。', label: '简洁 (Singkat)' }
        ],
        vocabulary: [
          { word: 'Ngobrol', meaning: '聊天', exampleSentence: 'Mereka sedang ngobrol.', exampleMeaning: '他们正在聊天。' },
          { word: 'Tentang', meaning: '关于', exampleSentence: 'Buku ini tentang sejarah.', exampleMeaning: '这本书是关于历史的。' },
          { word: 'Hobi', meaning: '爱好', exampleSentence: 'Hobi saya membaca.', exampleMeaning: '我的爱好是读书。' }
        ]
      },
      INTERMEDIATE: {
        message: 'Hai! Apa topik yang menarik untukmu hari ini? Ceritakan padaku.',
        messageTranslation: '嗨！今天对什么话题感兴趣？告诉我吧。',
        suggestedAnswer: 'Aku ingin cerita tentang pekerjaanku.',
        suggestedAnswerTranslation: '我想讲讲我的工作。',
        alternativeAnswers: [
            { textIndonesian: 'Aku ingin cerita tentang pekerjaanku.', textChinese: '我想讲讲我的工作。', label: '标准 (Standar)' },
            { textIndonesian: 'Bahas liburan yuk.', textChinese: '聊聊假期吧。', label: '口语 (Lisan)' },
            { textIndonesian: 'Tentang musik Indonesia.', textChinese: '关于印尼音乐。', label: '话题 (Topik)' }
        ],
        vocabulary: [
          { word: 'Menarik', meaning: '有趣', exampleSentence: 'Film itu sangat menarik.', exampleMeaning: '那部电影很有趣。' },
          { word: 'Cerita', meaning: '故事/讲述', exampleSentence: 'Dia suka cerita lucu.', exampleMeaning: '他喜欢有趣的故事。' },
          { word: 'Pekerjaan', meaning: '工作', exampleSentence: 'Pekerjaan ayah adalah guru.', exampleMeaning: '爸爸的工作是老师。' }
        ]
      },
      ADVANCED: {
        message: 'Halo! Saya siap berdiskusi tentang topik apa saja. Apa yang sedang kamu pikirkan?',
        messageTranslation: '你好！我准备好讨论任何话题了。你在想什么？',
        suggestedAnswer: 'Bagaimana pendapatmu tentang perkembangan teknologi AI?',
        suggestedAnswerTranslation: '你对AI技术的发展怎么看？',
        alternativeAnswers: [
            { textIndonesian: 'Bagaimana pendapatmu tentang perkembangan teknologi AI?', textChinese: '你对AI技术的发展怎么看？', label: '标准 (Standar)' },
            { textIndonesian: 'Aku mau diskusi soal ekonomi.', textChinese: '我想讨论经济问题。', label: '直接 (Langsung)' },
            { textIndonesian: 'Menurutmu, apa makanan Indonesia terbaik?', textChinese: '你觉得最好的印尼菜是什么？', label: '趣味 (Seru)' }
        ],
        vocabulary: [
          { word: 'Diskusi', meaning: '讨论', exampleSentence: 'Kita perlu diskusi rencana ini.', exampleMeaning: '我们需要讨论这个计划。' },
          { word: 'Pendapat', meaning: '意见/看法', exampleSentence: 'Apa pendapatmu?', exampleMeaning: '你的看法是什么？' },
          { word: 'Perkembangan', meaning: '发展', exampleSentence: 'Perkembangan kota ini cepat.', exampleMeaning: '这个城市的发展很快。' }
        ]
      }
    }
  }
];
