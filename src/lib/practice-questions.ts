export type PracticeSubject =
  | 'bangla'
  | 'english'
  | 'math'
  | 'science'
  | 'ict'
  | 'islamic'

export type PracticeLevel = 'primary' | 'secondary' | 'hsc'

export type PracticeQuestion = {
  id: string
  subject: PracticeSubject
  level: PracticeLevel
  question: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  explanation: string
}

export const SUBJECT_META: Record<
  PracticeSubject | 'all',
  { label: string; short: string; color: string }
> = {
  all: { label: 'সকল বিষয়', short: 'সব', color: 'text-emerald-700' },
  bangla: { label: 'বাংলা', short: 'বাংলা', color: 'text-teal-700' },
  english: { label: 'ইংরেজি', short: 'ইংরেজি', color: 'text-sky-700' },
  math: { label: 'গণিত', short: 'গণিত', color: 'text-amber-800' },
  science: { label: 'বিজ্ঞান', short: 'বিজ্ঞান', color: 'text-emerald-800' },
  ict: { label: 'তথ্য ও যোগাযোগ প্রযুক্তি', short: 'ICT', color: 'text-indigo-700' },
  islamic: { label: 'ইসলামিক শিক্ষা', short: 'ইসলামিক', color: 'text-emerald-700' },
}

export const LEVEL_META: Record<PracticeLevel | 'all', string> = {
  all: 'সকল স্তর',
  primary: 'প্রাইমারি (১–৫)',
  secondary: 'মাধ্যমিক (৬–১০)',
  hsc: 'HSC (১১–১২)',
}

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  // বাংলা
  {
    id: 'bn-1',
    subject: 'bangla',
    level: 'primary',
    question: 'বাংলা বর্ণমালায় স্বরবর্ণ মোট কয়টি?',
    options: ['৯টি', '১১টি', '১২টি', '৩৯টি'],
    correctIndex: 1,
    explanation: 'বাংলা বর্ণমালায় মোট ৫০টি বর্ণ আছে — এর মধ্যে স্বরবর্ণ ১১টি (অ থেকে ঔ) এবং ব্যঞ্জনবর্ণ ৩৯টি।',
  },
  {
    id: 'bn-2',
    subject: 'bangla',
    level: 'primary',
    question: '“সূর্য” শব্দের সমার্থক শব্দ কোনটি?',
    options: ['শশী', 'রবি', 'বারি', 'পবন'],
    correctIndex: 1,
    explanation: '“রবি” অর্থ সূর্য। অন্যদিকে শশী অর্থ চাঁদ, বারি অর্থ পানি এবং পবন অর্থ বাতাস।',
  },
  {
    id: 'bn-3',
    subject: 'bangla',
    level: 'secondary',
    question: '“বিদ্যালয়” শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?',
    options: ['বিদ্য + আলয়', 'বিদ্যা + আলয়', 'বিদ + আলয়', 'বিদ্যা + লয়'],
    correctIndex: 1,
    explanation: 'আ + আ = আ স্বরসন্ধির নিয়মে “বিদ্যা + আলয়” মিলে “বিদ্যালয়” হয়।',
  },
  {
    id: 'bn-4',
    subject: 'bangla',
    level: 'secondary',
    question: 'বাংলা সাহিত্যের প্রথম ছন্দোবদ্ধ সনেট রচয়িতা কে?',
    options: ['রবীন্দ্রনাথ ঠাকুর', 'মাইকেল মধুসূদন দত্ত', 'কাজী নজরুল ইসলাম', 'ঈশ্বরচন্দ্র বিদ্যাসাগর'],
    correctIndex: 1,
    explanation: 'মাইকেল মধুসূদন দত্ত বাংলায় প্রথম সনেট (চতুর্দশপদী কবিতা) রচনা করেন, যেমন “কপোতাক্ষ নদ”।',
  },
  {
    id: 'bn-5',
    subject: 'bangla',
    level: 'hsc',
    question: '“একাত্তরের দিনগুলি” কার রচিত গ্রন্থ?',
    options: ['সুফিয়া কামাল', 'জাহানারা ইমাম', 'সেলিনা হোসেন', 'বেগম রোকেয়া'],
    correctIndex: 1,
    explanation: 'মুক্তিযুদ্ধের প্রত্যক্ষ অভিজ্ঞতা নিয়ে শহীদ জননী জাহানারা ইমাম “একাত্তরের দিনগুলি” রচনা করেন।',
  },

  // ইংরেজি
  {
    id: 'en-1',
    subject: 'english',
    level: 'primary',
    question: 'Which word is a vowel in the English alphabet?',
    options: ['B', 'E', 'G', 'T'],
    correctIndex: 1,
    explanation: 'ইংরেজি বর্ণমালায় ৫টি Vowel আছে: A, E, I, O, U। তাই এখানে সঠিক উত্তর E।',
  },
  {
    id: 'en-2',
    subject: 'english',
    level: 'primary',
    question: 'Choose the plural form of “child”.',
    options: ['childs', 'childes', 'children', 'childrens'],
    correctIndex: 2,
    explanation: '“Child” একটি অনিয়মিত noun; এর বহুবচন (plural) হয় “children”, “childs” বা “childrens” নয়।',
  },
  {
    id: 'en-3',
    subject: 'english',
    level: 'secondary',
    question: 'Fill in the blank: She ___ to school every day.',
    options: ['go', 'goes', 'going', 'gone'],
    correctIndex: 1,
    explanation: 'Present Simple Tense-এ subject তৃতীয় পুরুষ একবচন (She) হলে verb-এর সাথে s/es যোগ হয়, তাই “goes” সঠিক।',
  },
  {
    id: 'en-4',
    subject: 'english',
    level: 'secondary',
    question: 'What is the synonym of “brave”?',
    options: ['courageous', 'afraid', 'silent', 'weak'],
    correctIndex: 0,
    explanation: '“Brave” অর্থ সাহসী; এর সমার্থক শব্দ “courageous”। “afraid” অর্থ ভীত, যা বিপরীতার্থক।',
  },
  {
    id: 'en-5',
    subject: 'english',
    level: 'hsc',
    question: 'Identify the passive voice of: “He wrote a letter.”',
    options: [
      'A letter is written by him.',
      'A letter was written by him.',
      'A letter had written by him.',
      'A letter writes him.',
    ],
    correctIndex: 1,
    explanation: 'Past Simple active বাক্যকে passive করতে “was/were + past participle” ব্যবহার হয়। তাই “A letter was written by him.” সঠিক।',
  },

  // গণিত
  {
    id: 'mt-1',
    subject: 'math',
    level: 'primary',
    question: '২৪ ÷ ৬ এর মান কত?',
    options: ['৩', '৪', '৫', '৬'],
    correctIndex: 1,
    explanation: '৬ × ৪ = ২৪, তাই ২৪ কে ৬ দিয়ে ভাগ করলে ভাগফল ৪ হয়।',
  },
  {
    id: 'mt-2',
    subject: 'math',
    level: 'primary',
    question: 'একটি ত্রিভুজের তিনটি কোণের সমষ্টি কত ডিগ্রি?',
    options: ['৯০°', '১৮০°', '২৭০°', '৩৬০°'],
    correctIndex: 1,
    explanation: 'যেকোনো ত্রিভুজের তিনটি অন্তঃস্থ কোণের যোগফল সর্বদা ১৮০° হয়।',
  },
  {
    id: 'mt-3',
    subject: 'math',
    level: 'secondary',
    question: 'যদি 2x + 6 = 14 হয়, তবে x এর মান কত?',
    options: ['৩', '৪', '৫', '৬'],
    correctIndex: 1,
    explanation: '2x = 14 − 6 = 8, তাই x = 8 ÷ 2 = 4।',
  },
  {
    id: 'mt-4',
    subject: 'math',
    level: 'secondary',
    question: 'নিচের কোনটি মৌলিক সংখ্যা (Prime Number)?',
    options: ['১৫', '২১', '২৯', '৩৩'],
    correctIndex: 2,
    explanation: '২৯ শুধুমাত্র ১ এবং ২৯ দ্বারা বিভাজ্য। ১৫ (৩×৫), ২১ (৩×৭) ও ৩৩ (৩×১১) যৌগিক সংখ্যা।',
  },
  {
    id: 'mt-5',
    subject: 'math',
    level: 'hsc',
    question: 'sin²θ + cos²θ এর মান সর্বদা কত?',
    options: ['০', '১', '২', '-১'],
    correctIndex: 1,
    explanation: 'মৌলিক ত্রিকোণমিতিক অভেদ অনুযায়ী যেকোনো বাস্তব কোণ θ এর জন্য sin²θ + cos²θ = 1।',
  },

  // বিজ্ঞান
  {
    id: 'sc-1',
    subject: 'science',
    level: 'primary',
    question: 'উদ্ভিদ কোন প্রক্রিয়ায় সূর্যের আলো ব্যবহার করে খাদ্য তৈরি করে?',
    options: ['শ্বসন', 'সালোকসংশ্লেষণ', 'প্রস্বেদন', 'অভিস্রবণ'],
    correctIndex: 1,
    explanation: 'সালোকসংশ্লেষণ (Photosynthesis) প্রক্রিয়ায় উদ্ভিদ সূর্যালোক, পানি ও কার্বন ডাই-অক্সাইড দিয়ে খাদ্য তৈরি করে।',
  },
  {
    id: 'sc-2',
    subject: 'science',
    level: 'primary',
    question: 'সৌরজগতের সবচেয়ে বড় গ্রহ কোনটি?',
    options: ['মঙ্গল', 'পৃথিবী', 'বৃহস্পতি', 'শনি'],
    correctIndex: 2,
    explanation: 'বৃহস্পতি (Jupiter) সৌরজগতের বৃহত্তম গ্রহ; এটি একটি গ্যাসীয় দৈত্য এবং শনি হলো দ্বিতীয় বৃহত্তম।',
  },
  {
    id: 'sc-3',
    subject: 'science',
    level: 'secondary',
    question: 'পানির রাসায়নিক সংকেত কোনটি?',
    options: ['CO₂', 'H₂O', 'O₂', 'NaCl'],
    correctIndex: 1,
    explanation: 'পানির প্রতিটি অণু ২টি হাইড্রোজেন (H) ও ১টি অক্সিজেন (O) পরমাণু নিয়ে গঠিত — তাই সংকেত H₂O।',
  },
  {
    id: 'sc-4',
    subject: 'science',
    level: 'secondary',
    question: 'বলের (Force) SI একক কী?',
    options: ['জুল', 'ওয়াট', 'নিউটন', 'প্যাসকেল'],
    correctIndex: 2,
    explanation: 'স্যার আইজ্যাক নিউটনের নামানুসারে বলের SI একক নিউটন (N)। জুল কাজের, ওয়াট ক্ষমতার এবং প্যাসকেল চাপের একক।',
  },
  {
    id: 'sc-5',
    subject: 'science',
    level: 'hsc',
    question: 'কার্বন-১২ (¹²C) পরমাণুতে কয়টি প্রোটন থাকে?',
    options: ['৪টি', '৬টি', '৮টি', '১২টি'],
    correctIndex: 1,
    explanation: 'কার্বনের পারমাণবিক সংখ্যা ৬; তাই একটি কার্বন-১২ পরমাণুতে ৬টি প্রোটন, ৬টি নিউট্রন ও ৬টি ইলেকট্রন থাকে।',
  },

  // ICT
  {
    id: 'ict-1',
    subject: 'ict',
    level: 'secondary',
    question: 'কম্পিউটারের মস্তিষ্ক (Brain) বলা হয় কোন অংশকে?',
    options: ['RAM', 'CPU', 'Monitor', 'Keyboard'],
    correctIndex: 1,
    explanation: 'CPU (Central Processing Unit) সব গাণিতিক ও যৌক্তিক প্রক্রিয়াকরণ পরিচালনা করে, তাই একে কম্পিউটারের মস্তিষ্ক বলে।',
  },
  {
    id: 'ict-2',
    subject: 'ict',
    level: 'secondary',
    question: 'বাইনারি সংখ্যা পদ্ধতিতে কোন দুটি অঙ্ক ব্যবহৃত হয়?',
    options: ['১ এবং ২', '০ এবং ১', '০ এবং ৯', '১ এবং ০ এবং ২'],
    correctIndex: 1,
    explanation: 'বাইনারি (ভিত্তি ২) সংখ্যা পদ্ধতিতে শুধু ০ এবং ১ — এই দুটি অঙ্ক ব্যবহৃত হয়।',
  },
  {
    id: 'ict-3',
    subject: 'ict',
    level: 'hsc',
    question: 'HTML এর পূর্ণরূপ কী?',
    options: [
      'Hyper Text Markup Language',
      'High Transfer Machine Language',
      'Hyperlink Text Mode Logic',
      'Home Tool Markup Language',
    ],
    correctIndex: 0,
    explanation: 'ওয়েব পেজের কাঠামো তৈরির জন্য ব্যবহৃত ভাষা হলো HTML — Hyper Text Markup Language।',
  },
  {
    id: 'ict-4',
    subject: 'ict',
    level: 'hsc',
    question: 'দশমিক সংখ্যা 10 এর বাইনারি রূপ কোনটি?',
    options: ['1001', '1010', '1100', '1110'],
    correctIndex: 1,
    explanation: '10 = 8 + 2 = (1×2³) + (0×2²) + (1×2¹) + (0×2⁰) = 1010₂।',
  },

  // ইসলামিক শিক্ষা
  {
    id: 'is-1',
    subject: 'islamic',
    level: 'primary',
    question: 'ইসলামের মূল স্তম্ভ মোট কয়টি?',
    options: ['৩টি', '৪টি', '৫টি', '৬টি'],
    correctIndex: 2,
    explanation: 'ইসলামের মূল স্তম্ভ ৫টি: কালেমা (শাহাদাত), সালাত (নামাজ), যাকাত, সাওম (রোজা) ও হজ।',
  },
  {
    id: 'is-2',
    subject: 'islamic',
    level: 'primary',
    question: 'পবিত্র কুরআনের সর্বপ্রথম সূরা কোনটি?',
    options: ['সূরা বাকারা', 'সূরা ফাতিহা', 'সূরা ইখলাস', 'সূরা নাস'],
    correctIndex: 1,
    explanation: 'কুরআনুল কারিমের বিন্যাস অনুযায়ী প্রথম সূরা হলো সূরা ফাতিহা, যা প্রতিটি নামাজের রাকাতে পড়া হয়।',
  },
  {
    id: 'is-3',
    subject: 'islamic',
    level: 'secondary',
    question: 'দৈনিক ফরজ নামাজ মোট কয় ওয়াক্ত?',
    options: ['৩ ওয়াক্ত', '৪ ওয়াক্ত', '৫ ওয়াক্ত', '৭ ওয়াক্ত'],
    correctIndex: 2,
    explanation: 'ফজর, জোহর, আসর, মাগরিব ও এশা — এই ৫ ওয়াক্ত নামাজ প্রতিদিন ফরজ।',
  },
  {
    id: 'is-4',
    subject: 'islamic',
    level: 'secondary',
    question: '“আল্লাহু আহাদ” কথাটির অর্থ কী?',
    options: ['আল্লাহ সর্বজ্ঞ', 'আল্লাহ একক ও অদ্বিতীয়', 'আল্লাহ পরম দয়ালু', 'আল্লাহ সৃষ্টিকর্তা'],
    correctIndex: 1,
    explanation: 'সূরা ইখলাসের প্রথম আয়াত “কুল হুওয়াল্লাহু আহাদ”-এ “আহাদ” শব্দের অর্থ একক ও অদ্বিতীয়।',
  },
]

export function filterPracticeQuestions(
  subject: PracticeSubject | 'all',
  level: PracticeLevel | 'all',
  count: number,
): PracticeQuestion[] {
  const pool = PRACTICE_QUESTIONS.filter(
    (q) =>
      (subject === 'all' || q.subject === subject) &&
      (level === 'all' || q.level === level),
  )
  // Shuffle deterministically-safe via Fisher-Yates at test start
  const copy = [...pool]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy.slice(0, Math.min(count, copy.length))
}
