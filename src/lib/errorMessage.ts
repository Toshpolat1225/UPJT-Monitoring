// Server xabarlari inglizcha; foydalanuvchiga oʻzbekcha koʻrsatiladi.
const SERVER_MESSAGES: Record<string, string> = {
  'At least one active admin must remain': 'Kamida bitta faol administrator qolishi kerak',
  'Cannot delete the current user': 'Oʻzingizni oʻchira olmaysiz',
  'Company not found': 'Korxona topilmadi',
  'Department is not assigned to this user': 'Sizga sex biriktirilmagan',
  'Department not found': 'Sex topilmadi',
  'Domain login is already linked to another user': 'Bu domen login boshqa foydalanuvchiga biriktirilgan',
  'Domain server is unavailable': 'Domen serveriga ulanib boʻlmadi, birozdan soʻng urinib koʻring',
  'Domain users have no local password': 'Domen foydalanuvchisida lokal parol boʻlmaydi',
  'User would have no way to sign in': 'Parolsiz foydalanuvchidan domen loginini olib tashlab boʻlmaydi',
  'You cannot change your own domain login': 'Oʻzingizning domen loginingizni oʻzgartira olmaysiz',
  'Email already exists': 'Bu email allaqachon mavjud',
  'Entry not found': 'Yozuv topilmadi',
  'Fuel balances and quantities cannot be negative': 'Qoldiq va miqdorlar manfiy boʻlmaydi',
  'Fuel type is not allowed for this vehicle': 'Bu texnikaga ushbu yoqilgʻi turi ruxsat etilmagan',
  'FuelType not found': 'Yoqilgʻi turi topilmadi',
  'Unknown fuel type in vehicle permissions': 'Noma’lum yoqilgʻi turi koʻrsatilgan',
  'History range cannot exceed 31 days.': 'Tarix oraligʻi 31 kundan oshmasligi kerak',
  'Report range cannot exceed 31 days.': 'Hisobot oraligʻi 31 kundan oshmasligi kerak',
  'to_ts must be later than from_ts.': 'Tugash vaqti boshlanish vaqtidan keyin boʻlishi kerak',
  'Insufficient permissions': 'Bu amal uchun huquqingiz yoʻq',
  'Invalid email or password': 'Login yoki parol notoʻgʻri',
  'Too many attempts, try again later': 'Urinishlar koʻpayib ketdi, birozdan soʻng qayta urining',
  'Monthly limit already exists for this department/section/fuel/month': 'Bu davr uchun limit allaqachon kiritilgan',
  'Monthly limit not found': 'Limit topilmadi',
  'Not authenticated': 'Tizimga qayta kiring',
  'Operation would create a negative balance': 'Amal natijasida qoldiq manfiy boʻlib qoladi',
  'Section does not belong to the department': 'Boʻlim tanlangan sexga tegishli emas',
  'Section not found': 'Boʻlim topilmadi',
  'User not found': 'Foydalanuvchi topilmadi',
  'Vehicle not found': 'Texnika topilmadi',
  'Wialon integration is not configured on the server.': 'Wialon ulanishi serverda sozlanmagan',
  'You cannot deactivate yourself or remove your own admin role': 'Oʻzingizni oʻchirib yoki admin rolingizni olib tashlab boʻlmaydi',
  'Record conflicts with existing data or is still referenced': 'Bunday yozuv mavjud yoki bogʻliq ma’lumot bor',
};

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Tizimga qayta kiring',
  403: 'Bu amal uchun huquqingiz yoʻq',
  404: 'Ma’lumot topilmadi',
  409: 'Bunday yozuv mavjud yoki bogʻliq ma’lumot bor',
  422: 'Kiritilgan ma’lumot notoʻgʻri',
  429: 'Urinishlar koʻpayib ketdi, birozdan soʻng qayta urining',
  500: 'Serverda xatolik yuz berdi',
  502: 'Server yoki tashqi xizmat javob bermayapti',
  503: 'Xizmat vaqtincha ishlamayapti',
  504: 'Server yoki tashqi xizmat javob bermayapti',
};

export function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const { response, request } = error as {
      response?: { status: number; data?: { detail?: unknown } };
      request?: unknown;
    };
    if (response) {
      const detail = response.data?.detail;
      if (typeof detail === 'string') {
        if (SERVER_MESSAGES[detail]) return SERVER_MESSAGES[detail];
        if (detail.startsWith('Could not ')) return 'Wialon xizmatidan ma’lumot olib boʻlmadi';
      }
      return STATUS_MESSAGES[response.status] ?? fallback;
    }
    if (request) return 'Serverga ulanib boʻlmadi';
  }
  return fallback;
}
