import { SITE_URL } from '@/lib/site'

export type City = {
  slug: string
  nameAr: string
  nameEn: string
  areas: string[]
  note: string
  areasEn: string[]
  noteEn: string
}

export const CITIES: Record<string, City> = {
  dubai: {
    slug: 'dubai', nameAr: 'دبي', nameEn: 'Dubai',
    areas: ['وسط دبي', 'دبي مارينا', 'جي بي آر', 'ديرة', 'بر دبي', 'القصيص', 'الجميرا', 'الخليج التجاري', 'مركز دبي المالي', 'دبي هيلز', 'البرشاء', 'مردف', 'القوز', 'واحة دبي للسيليكون', 'دبي الجنوب'],
    note: 'طرق دبي مزدحمة وسريعة، وعطل السيارة على شارع الشيخ زايد أو شارع الخيل أو داخل موقف مجمع تجاري يحتاج تصرفاً سريعاً.',
    areasEn: ['Downtown Dubai', 'Dubai Marina', 'JBR', 'Deira', 'Bur Dubai', 'Al Qusais', 'Jumeirah', 'Business Bay', 'DIFC', 'Dubai Hills', 'Al Barsha', 'Mirdif', 'Al Quoz', 'Dubai Silicon Oasis', 'Dubai South'],
    noteEn: "Dubai roads are busy and fast, and a breakdown on Sheikh Zayed Road, Al Khail Road or in a mall car park needs quick action.",
  },
  'abu-dhabi': {
    slug: 'abu-dhabi', nameAr: 'أبوظبي', nameEn: 'Abu Dhabi',
    areas: ['جزيرة أبوظبي', 'جزيرة ياس', 'جزيرة السعديات', 'الريم', 'مدينة خليفة', 'مصفح', 'مدينة محمد بن زايد', 'الشامخة', 'البطين', 'الراحة', 'العين'],
    note: 'مسافات أبوظبي طويلة بين المناطق والطرق السريعة، لذلك يكفي أن ترسل موقعك ونتابع طلبك.',
    areasEn: ['Abu Dhabi Island', 'Yas Island', 'Saadiyat Island', 'Al Reem', 'Khalifa City', 'Mussafah', 'Mohammed Bin Zayed City', 'Al Shamkha', 'Al Bateen', 'Al Raha', 'Al Ain'],
    noteEn: "Distances in Abu Dhabi are long between districts and highways, so just send your location and we follow your request.",
  },
  sharjah: {
    slug: 'sharjah', nameAr: 'الشارقة', nameEn: 'Sharjah',
    areas: ['الخان', 'القاسمية', 'النهدة', 'التعاون', 'المجاز', 'الروضة', 'مويلح', 'الصجعة', 'الخالدية'],
    note: 'ازدحام الشارقة في أوقات الذروة يجعل العطل على الطريق مرهقاً، أرسل موقعك ونتابع طلبك.',
    areasEn: ['Al Khan', 'Al Qasimia', 'Al Nahda', 'Al Taawun', 'Al Majaz', 'Al Rolla', 'Muweilah', 'Al Sajaa', 'Al Khalidiyah'],
    noteEn: "Rush-hour traffic in Sharjah makes a breakdown stressful. Send your location and we follow your request.",
  },
  ajman: {
    slug: 'ajman', nameAr: 'عجمان', nameEn: 'Ajman',
    areas: ['مدينة عجمان', 'الراشدية', 'الرميلة', 'النعيمية', 'الجرف', 'الحميدية', 'مصفوت', 'المنامة'],
    note: 'عجمان صغيرة المساحة، والوصول بين مناطقها أسهل وأسرع.',
    areasEn: ['Ajman City', 'Al Rashidiya', 'Al Rumaila', 'Al Nuaimia', 'Al Jurf', 'Al Hamidiya', 'Musherif', 'Al Manama'],
    noteEn: "Ajman is small, so getting between its areas is quicker and easier.",
  },
  'ras-al-khaimah': {
    slug: 'ras-al-khaimah', nameAr: 'رأس الخيمة', nameEn: 'Ras Al Khaimah',
    areas: ['مدينة رأس الخيمة', 'المعيريض', 'الرمس', 'جزيرة المرجان', 'خت', 'دفتا', 'شمل'],
    note: 'من الساحل إلى الجبال، أرسل موقعك من هاتفك ونتابع طلبك.',
    areasEn: ['Ras Al Khaimah City', 'Al Marjan Island', 'Al Mamoura', 'Al Rams', 'Khatt', 'Digdagga', 'Shamal'],
    noteEn: "From the coast to the mountains, send your location from your phone and we follow your request.",
  },
  fujairah: {
    slug: 'fujairah', nameAr: 'الفجيرة', nameEn: 'Fujairah',
    areas: ['مدينة الفجيرة', 'دبا الفجيرة', 'مربح', 'الطويين', 'كلباء', 'خورفكان'],
    note: 'طرق الفجيرة الجبلية والساحلية قد تعطل سيارتك بعيداً عن المدينة، أرسل موقعك فقط.',
    areasEn: ['Fujairah City', 'Dibba Al Fujairah', 'Murbah', 'Al Taween', 'Kalba', 'Khorfakkan'],
    noteEn: "Fujairah's mountain and coastal roads can leave you far from the city. Just send your location.",
  },
  'umm-al-quwain': {
    slug: 'umm-al-quwain', nameAr: 'أم القيوين', nameEn: 'Umm Al Quwain',
    areas: ['مدينة أم القيوين', 'الراس', 'فلج المعلا', 'السلمة', 'المعلا'],
    note: 'أرسل موقعك من أي نقطة في أم القيوين ونتابع طلبك.',
    areasEn: ['Umm Al Quwain City', 'Al Raas', 'Falaj Al Mualla', 'Al Salamah', 'Al Mualla'],
    noteEn: "Send your location from anywhere in Umm Al Quwain and we follow your request.",
  },
}

export function cityMetadata(c: City) {
  return {
    title: `سحب وإنقاذ سيارات في ${c.nameAr} | سطحة وونش`,
    description: `تعطلت سيارتك في ${c.nameAr}؟ اضغط ابدأ الخدمة وأرسل موقعك ويتصل بك مشغّل الونش مباشرة. سحب، سطحة، بطارية وإطارات في ${c.nameAr}.`,
    alternates: { canonical: `${SITE_URL}/recovery/${c.slug}` },
    keywords: [`سطحة ${c.nameAr}`, `سحب سيارات ${c.nameAr}`, `ونش ${c.nameAr}`, `مساعدة على الطريق ${c.nameAr}`, `roadside recovery ${c.nameEn}`],
  }
}
