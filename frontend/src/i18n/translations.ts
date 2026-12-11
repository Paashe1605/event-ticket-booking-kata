export type Lang = 'en' | 'hi' | 'gu' | 'es'

export const LANG_LABELS: Record<Lang, string> = {
  en: 'EN',
  hi: 'हिं',
  gu: 'ગુજ',
  es: 'ES',
}

export interface TranslationDict {
  toggleTheme: string
  logout: string
  signIn: string
  createAccount: string
  fullName: string
  email: string
  password: string
  showPassword: string
  hidePassword: string
  heroBadge: string
  heroTitle: string
  heroSubtitle: string
  cueLockTitle: string
  cueLockDesc: string
  cueLiveTitle: string
  cueLiveDesc: string
  cueCancelTitle: string
  cueCancelDesc: string
  errNameRequired: string
  errInvalidEmail: string
  errPasswordShort: string
  errPasswordRequired: string
  restoringSession: string
  navEvents: string
  navBookings: string
  navAdmin: string
  shellReady: string
  statusConfirmed: string
  statusCancelled: string
  statusSoldOut: string
  statusStarted: string
  statusAvailable: string
}

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  en: {
    toggleTheme: 'Toggle theme', logout: 'Logout', signIn: 'Sign In',
    createAccount: 'Create Account', fullName: 'Full Name', email: 'Email', password: 'Password',
    showPassword: 'Show password', hidePassword: 'Hide password',
    heroBadge: 'ZERO-OVERSELL BOOKING ENGINE',
    heroTitle: 'Reserve seats with atomic precision.',
    heroSubtitle: 'Deterministic seat locking, live capacity tracking, and instant self-service cancellation.',
    cueLockTitle: 'Atomic Seat Lock', cueLockDesc: 'Database-level conditional updates prevent overselling under peak load.',
    cueLiveTitle: 'Real-Time Availability', cueLiveDesc: 'Live remaining seat counts and clear sold-out or started states.',
    cueCancelTitle: 'Instant Cancellation', cueCancelDesc: 'Cancel confirmed bookings before start time with automatic seat restoration.',
    errNameRequired: 'Please enter your full name.', errInvalidEmail: 'Please enter a valid email address.',
    errPasswordShort: 'Password must be at least 8 characters.', errPasswordRequired: 'Please enter your password.',
    restoringSession: 'Restoring your session...', navEvents: 'Upcoming Events',
    navBookings: 'My Bookings', navAdmin: 'Admin Console',
    shellReady: 'Authenticated workspace ready.',
    statusConfirmed: 'Confirmed', statusCancelled: 'Cancelled',
    statusSoldOut: 'Sold Out', statusStarted: 'Started', statusAvailable: 'Available',
  },
  hi: {
    toggleTheme: 'Toggle theme', logout: 'लॉग आउट', signIn: 'साइन इन',
    createAccount: 'खाता बनाएं', fullName: 'पूरा नाम', email: 'ईमेल', password: 'पासवर्ड',
    showPassword: 'पासवर्ड दिखाएं', hidePassword: 'पासवर्ड छिपाएं',
    heroBadge: 'एटॉमिक बुकिंग इंजन',
    heroTitle: 'सटीकता के साथ सीटें आरक्षित करें।',
    heroSubtitle: 'सुरक्षित सीट लॉक, लाइव उपलब्धता और तुरंत बुकिंग रद्दीकरण।',
    cueLockTitle: 'एटॉमिक सीट लॉक', cueLockDesc: 'डेटाबेस-स्तरीय अपडेट ओवरसेलिंग को रोकते हैं।',
    cueLiveTitle: 'रीयल-टाइम उपलब्धता', cueLiveDesc: 'हर इवेंट की लाइव सीट संख्या तुरंत देखें।',
    cueCancelTitle: 'तुरंत रद्दीकरण', cueCancelDesc: 'शुरू होने से पहले बुकिंग रद्द करें और सीटें वापस पाएं।',
    errNameRequired: 'कृपया अपना पूरा नाम दर्ज करें।', errInvalidEmail: 'कृपया मान्य ईमेल दर्ज करें।',
    errPasswordShort: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।', errPasswordRequired: 'कृपया पासवर्ड दर्ज करें।',
    restoringSession: 'सत्र बहाल हो रहा है...', navEvents: 'आगामी इवेंट्स',
    navBookings: 'मेरी बुकिंग', navAdmin: 'एडमिन कंसोल',
    shellReady: 'प्रमाणीकृत कार्यक्षेत्र तैयार है।',
    statusConfirmed: 'पुष्ट', statusCancelled: 'रद्द',
    statusSoldOut: 'बिक चुका', statusStarted: 'शुरू हो गया', statusAvailable: 'उपलब्ध',
  },
  gu: {
    toggleTheme: 'Toggle theme', logout: 'લૉગ આઉટ', signIn: 'સાઇન ઇન',
    createAccount: 'ખાતું બનાવો', fullName: 'પૂરું નામ', email: 'ઇમેઇલ', password: 'પાસવર્ડ',
    showPassword: 'પાસવર્ડ બતાવો', hidePassword: 'પાસવર્ડ છુપાવો',
    heroBadge: 'એટોમિક બુકિંગ એન્જિન',
    heroTitle: 'ચોકસાઈ સાથે સીટ બુક કરો.',
    heroSubtitle: 'સુરક્ષિત સીટ લોક, લાઈવ ઉપલબ્ધતા અને તાત્કાલિક રદ કરવાની સુવિધા.',
    cueLockTitle: 'એટોમિક સીટ લોક', cueLockDesc: 'ડેટાબેઝ સ્તરે સીટ અનામત ઓવરસેલિંગ અટકાવે છે.',
    cueLiveTitle: 'લાઈવ ઉપલબ્ધતા', cueLiveDesc: 'દરેક ઇવેન્ટની બાકી સીટો તરત જુઓ.',
    cueCancelTitle: 'તાત્કાલિક રદ્દીકરણ', cueCancelDesc: 'શરૂ થાય તે પહેલાં બુકિંગ રદ કરો અને સીટ પાછી મેળવો.',
    errNameRequired: 'કૃપા કરીને તમારું પૂરું નામ લખો.', errInvalidEmail: 'કૃપા કરીને માન્ય ઇમેઇલ લખો.',
    errPasswordShort: 'પાસવર્ડ ઓછામાં ઓછા 8 અક્ષરનો હોવો જોઈએ.', errPasswordRequired: 'કૃપા કરીને પાસવર્ડ લખો.',
    restoringSession: 'સત્ર પુનઃસ્થાપિત થઈ રહ્યું છે...', navEvents: 'આગામી ઇવેન્ટ્સ',
    navBookings: 'મારી બુકિંગ', navAdmin: 'એડમિન કન્સોલ',
    shellReady: 'પ્રમાણિત કાર્યક્ષેત્ર તૈયાર છે.',
    statusConfirmed: 'પુષ્ટ', statusCancelled: 'રદ',
    statusSoldOut: 'વેચાઈ ગયું', statusStarted: 'શરૂ થયું', statusAvailable: 'ઉપલબ્ધ',
  },
  es: {
    toggleTheme: 'Toggle theme', logout: 'Cerrar sesión', signIn: 'Iniciar sesión',
    createAccount: 'Crear cuenta', fullName: 'Nombre completo', email: 'Correo', password: 'Contraseña',
    showPassword: 'Mostrar contraseña', hidePassword: 'Ocultar contraseña',
    heroBadge: 'MOTOR ATÓMICO DE RESERVAS',
    heroTitle: 'Reserva asientos con precisión atómica.',
    heroSubtitle: 'Bloqueo determinista de asientos, disponibilidad en vivo y cancelación instantánea.',
    cueLockTitle: 'Bloqueo Atómico', cueLockDesc: 'Actualizaciones condicionales en base de datos evitan sobreventa.',
    cueLiveTitle: 'Disponibilidad en Vivo', cueLiveDesc: 'Plazas restantes en tiempo real y estados claros.',
    cueCancelTitle: 'Cancelación Instantánea', cueCancelDesc: 'Cancela reservas antes del inicio con devolución automática de plazas.',
    errNameRequired: 'Ingresa tu nombre completo.', errInvalidEmail: 'Ingresa un correo válido.',
    errPasswordShort: 'La contraseña debe tener al menos 8 caracteres.', errPasswordRequired: 'Ingresa tu contraseña.',
    restoringSession: 'Restaurando sesión...', navEvents: 'Próximos Eventos',
    navBookings: 'Mis Reservas', navAdmin: 'Consola Admin',
    shellReady: 'Espacio autenticado listo.',
    statusConfirmed: 'Confirmada', statusCancelled: 'Cancelada',
    statusSoldOut: 'Agotado', statusStarted: 'Iniciado', statusAvailable: 'Disponible',
  },
}
