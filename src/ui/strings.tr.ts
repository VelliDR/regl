export const STRINGS = {
  appName: "Regl",
  tagline: "Kişisel döngü takibi",

  nav: {
    today: "Bugün",
    calendar: "Takvim",
    chart: "Grafik",
    insights: "İstatistikler",
    settings: "Ayarlar",
  },

  today: {
    cycleDay: (day: number) => `${day}. Gün`,
    noActiveCycle: "Henüz kayıtlı döngü yok",
    startCyclePrompt: "Başlamak için adet gününüzü işaretleyin",
    predictedPeriodIn: (days: number) => `Tahmini adet: ${days} gün sonra`,
    periodDueToday: "Tahmini adet bugün",
    periodOverdue: (days: number) => `Tahmini adet ${days} gün geçti`,
    bleeding: "Kanama",
    bbt: "Bazal Vücut Isısı",
    mucus: "Servikal Mukus",
    cervix: "Rahim Ağzı",
    disturbances: "Etkileyen Durumlar",
    symptoms: "Belirtiler",
    mood: "Ruh Hali",
    sex: "Cinsel Aktivite",
    notes: "Not",
    saved: "Kaydedildi",
  },

  bleeding: {
    none: "Yok",
    spotting: "Lekelenme",
    light: "Hafif",
    medium: "Orta",
    heavy: "Yoğun",
  },

  mucusSensation: {
    dry: "Kuru",
    nothing: "Hissiyat yok",
    moist: "Nemli",
    wet: "Islak / Kaygan",
  },

  mucusAppearance: {
    none: "Yok",
    thick: "Krem / Beyaz",
    creamy: "Yapışkan",
    clear: "Şeffaf / Sulu",
    stretchy: "Yumurta akı (uzayan)",
  },

  disturbances: {
    alcohol: "Alkol",
    illness: "Hastalık / Ateş",
    badSleep: "Kötü uyku",
    lateMeasure: "Geç ölçüm",
    medication: "İlaç",
    travel: "Seyahat / Stres",
  },

  symptoms: {
    cramps: "Kramp / Kasık ağrısı",
    breast: "Göğüs hassasiyeti",
    headache: "Baş ağrısı",
    bloating: "Şişkinlik",
    backache: "Bel ağrısı",
    acne: "Cilt / Akne",
  },

  mood: {
    calm: "Sakin",
    happy: "Keyifli",
    anxious: "Gergin",
    sad: "Duygusal",
    tired: "Yorgun",
    energetic: "Enerjik",
    angry: "Sinirli",
  },

  cervixPosition: {
    low: "Alçak (kolay ulaşılır)",
    high: "Yüksek (derinde)",
  },

  cervixFirmness: {
    firm: "Sert (burun ucu gibi)",
    soft: "Yumuşak (dudak gibi)",
  },

  cervixOpening: {
    closed: "Kapalı",
    open: "Açık",
  },

  goals: {
    track_only: "Döngü takibi",
    avoid_pregnancy: "Gebelikten korunma",
    conceive: "Gebelik planlama",
  },

  sex: {
    none: "Yok",
    protected: "Korunmalı",
    unprotected: "Korunmasız",
  },

  settings: {
    title: "Ayarlar",
    trackingMode: "Takip Modu",
    basicMode: "Temel Takip",
    symptothermalMode: "Semptotermal",
    defaultCycleLength: "Varsayılan Döngü Süresi",
    storageSection: "Cihaz Depolaması",
    storagePersisted: "Kalıcı depolama aktif",
    storageNotPersisted: "Kalıcı depolama aktif değil",
    backupSection: "Yedekleme",
    exportJson: "JSON yedeği indir",
    exportCsv: "CSV tablo raporu indir",
    importBackup: "Yedekten geri yükle",
    theme: "Görünüm",
    lockSection: "Uygulama Kilidi",
    lockActive: "Kilit aktif",
    lockInactive: "Kilit kapalı",
    lockNow: "Şimdi Kilitle",
    setPassphrase: "PIN veya parola (en az 4 karakter)",
    removePassphrase: "Kilidi Kaldır",
    passphrasePlaceholder: "En az 4 karakter",
    lockSaved: "Uygulama kilidi etkinleştirildi.",
    lockRemoved: "Uygulama kilidi kaldırıldı.",
    wizardRerun: "Kurulumu Yeniden Başlat",
    educationSection: "Kılavuz ve Kaynaklar",
    sensiplanGuideTitle: "Sensiplan Kılavuzu",
    sensiplanGuideDesc: "Sensiplan çift-kontrol kuralları ve kaynaklar.",
    disclaimer:
      "Bu uygulama tıbbi tanı veya tedavi yerine geçmez; kişisel takip amaçlıdır.",
  },
} as const;
