import type { Lang } from './types';

export const COPY: Record<
  Lang,
  {
    workspaceGroup: string;
    manageGroup: string;
    navAo: string;
    navBdc: string;
    navNormal: string;
    navAssistant: string;
    navAiSettings: string;
    navResults: string;
    navSaved: string;
    navAlerts: string;
    navSources: string;
    navAuth: string;
    subtitleAo: string;
    subtitleBdc: string;
    searchPlaceholder: string;
    kpiOpen: string;
    kpiExclusive: string;
    kpiClosing: string;
    kpiVolume: string;
    forMe: string;
    allTenders: string;
    hideCancelled: string;
    downloadDce: string;
    follow: string;
    createAlert: string;
    officialPortal: string;
    disclaimer: string;
    benchmarkTitle: string;
    caution: string;
    estimation: string;
    deadline: string;
    modality: string;
    privacy: string;
    deleteAccount: string;
  }
> = {
  fr: {
    workspaceGroup: 'Espace de travail',
    manageGroup: 'Gestion',
    navAo: "Appels d'offres",
    navBdc: 'Bons de commande',
    navNormal: 'Scan Normal',
    navAssistant: 'Assistant IA',
    navAiSettings: 'Paramètres IA',
    navResults: 'Résultats & PV',
    navSaved: 'Mes suivis',
    navAlerts: 'Alertes',
    navSources: 'Sources',
    navAuth: 'Compte & Profil',
    subtitleAo: 'Vue unifiée · PMMP, établissements publics et bailleurs',
    subtitleBdc: 'Consultations & natures de prestation (PMMP BDC)',
    searchPlaceholder: 'Rechercher un marché, réf., acheteur...',
    kpiOpen: 'Appels ouverts',
    kpiExclusive: 'Exclusifs hors PMMP',
    kpiClosing: 'Clôture sous 7 jours',
    kpiVolume: 'Volume estimé',
    forMe: 'Pour moi',
    allTenders: 'Tous les marchés',
    hideCancelled: 'Masquer annulés',
    downloadDce: 'Télécharger / Voir le DCE',
    follow: 'Suivre',
    createAlert: 'Créer une alerte',
    officialPortal: 'Voir sur le portail officiel ↗',
    disclaimer:
      'Agrégation non officielle à titre informatif. Vérifiez systématiquement les pièces officielles sur le portail source avant le dépôt des plis.',
    benchmarkTitle: 'Repère sectoriel (P25–P75)',
    caution: 'Caution provisoire',
    estimation: 'Estimation TTC',
    deadline: 'Date limite',
    modality: 'Procédure',
    privacy: 'Confidentialité (Loi n° 09-08)',
    deleteAccount: 'Suppression de compte',
  },
  ar: {
    workspaceGroup: 'فضاء العمل',
    manageGroup: 'الإدارة',
    navAo: 'طلبات العروض',
    navBdc: 'سندات الطلب',
    navNormal: 'مسح Normal',
    navAssistant: 'المساعد الذكي',
    navAiSettings: 'إعدادات الذكاء',
    navResults: 'النتائج والمحاضر',
    navSaved: 'المتابعة',
    navAlerts: 'التنبيهات',
    navSources: 'المصادر',
    navAuth: 'الحساب والملف',
    subtitleAo: 'رؤية موحدة · بوابة الصفقات العمومية، المؤسسات العمومية والمانحين',
    subtitleBdc: 'استشارات سندات الطلب وطبيعة الخدمات',
    searchPlaceholder: 'ابحث عن صفقة، مرجع، أو مشتري عمومي...',
    kpiOpen: 'طلبات عروض مفتوحة',
    kpiExclusive: 'حصرية خارج البوابة',
    kpiClosing: 'تغلق خلال 7 أيام',
    kpiVolume: 'الحجم التقديري',
    forMe: 'ملفي',
    allTenders: 'كل الصفقات',
    hideCancelled: 'إخفاء الملغاة',
    downloadDce: 'تحميل ملف الاستشارة',
    follow: 'متابعة',
    createAlert: 'إنشاء تنبيه',
    officialPortal: 'عرض في البوابة الرسمية ↗',
    disclaimer:
      'تجميع غير رسمي لغرض الإخبار. يرجى التحقق دائماً من الوثائق الرسمية في البوابة الأصلية قبل إيداع العروض.',
    benchmarkTitle: 'المؤشر القطاعي (P25–P75)',
    caution: 'الضمان المؤقت',
    estimation: 'التقدير المالي',
    deadline: 'آخر أجل',
    modality: 'المسطرة',
    privacy: 'الخصوصية (قانون 09-08)',
    deleteAccount: 'حذف الحساب',
  },
};
