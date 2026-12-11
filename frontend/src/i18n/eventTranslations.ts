import type { Lang } from './translations'

export interface EventTranslationDict {
  tabEvents: string
  tabBookings: string
  tabAdmin: string
  filterName: string
  filterVenue: string
  filterCategory: string
  categoryAll: string
  catConcert: string
  catConference: string
  catSports: string
  catTheatre: string
  filterMinPrice: string
  filterMaxPrice: string
  filterDateFrom: string
  filterDateTo: string
  searchBtn: string
  resetBtn: string
  toggleFilters: string
  seatsLeft: string
  onlyLeft: string
  bookBtn: string
  eventStarted: string
  modalTitle: string
  ticketQty: string
  increaseQty: string
  decreaseQty: string
  unitPrice: string
  availableSeats: string
  totalAmount: string
  confirmBooking: string
  cancelBtn: string
  bookingSuccess: string
  emptyEvents: string
  placeholderSoon: string
}

export const EVENT_TRANSLATIONS: Record<Lang, EventTranslationDict> = {
  en: {
    tabEvents: 'Events', tabBookings: 'My Bookings', tabAdmin: 'Admin',
    filterName: 'Event Name', filterVenue: 'Venue', filterCategory: 'Category',
    categoryAll: 'All Categories', catConcert: 'Concert', catConference: 'Conference',
    catSports: 'Sports', catTheatre: 'Theatre',
    filterMinPrice: 'Min Price', filterMaxPrice: 'Max Price',
    filterDateFrom: 'Date From', filterDateTo: 'Date To',
    searchBtn: 'Search', resetBtn: 'Reset', toggleFilters: 'More Filters',
    seatsLeft: 'seats left', onlyLeft: 'Only {n} left',
    bookBtn: 'Book', eventStarted: 'Event Started',
    modalTitle: 'Book Tickets', ticketQty: 'Ticket quantity',
    increaseQty: 'Increase quantity', decreaseQty: 'Decrease quantity',
    unitPrice: 'Unit Price', availableSeats: 'Available Seats',
    totalAmount: 'Total', confirmBooking: 'Confirm Booking', cancelBtn: 'Cancel',
    bookingSuccess: 'Booking confirmed!', emptyEvents: 'No upcoming events match your search.',
    placeholderSoon: 'Coming in the next slice.',
  },
  hi: {
    tabEvents: 'इवेंट्स', tabBookings: 'मेरी बुकिंग', tabAdmin: 'एडमिन',
    filterName: 'इवेंट नाम', filterVenue: 'स्थान', filterCategory: 'श्रेणी',
    categoryAll: 'सभी श्रेणियां', catConcert: 'कॉन्सर्ट', catConference: 'सम्मेलन',
    catSports: 'खेल', catTheatre: 'थिएटर',
    filterMinPrice: 'न्यूनतम मूल्य', filterMaxPrice: 'अधिकतम मूल्य',
    filterDateFrom: 'प्रारंभ तिथि', filterDateTo: 'अंतिम तिथि',
    searchBtn: 'खोजें', resetBtn: 'रीसेट', toggleFilters: 'अधिक फ़िल्टर',
    seatsLeft: 'सीटें शेष', onlyLeft: 'केवल {n} शेष',
    bookBtn: 'बुक करें', eventStarted: 'इवेंट शुरू',
    modalTitle: 'टिकट बुक करें', ticketQty: 'टिकट संख्या',
    increaseQty: 'संख्या बढ़ाएं', decreaseQty: 'संख्या घटाएं',
    unitPrice: 'प्रति टिकट', availableSeats: 'उपलब्ध सीटें',
    totalAmount: 'कुल राशि', confirmBooking: 'बुकिंग की पुष्टि करें', cancelBtn: 'रद्द करें',
    bookingSuccess: 'बुकिंग पुष्ट हो गई!', emptyEvents: 'कोई आगामी इवेंट नहीं मिला।',
    placeholderSoon: 'अगले चरण में उपलब्ध होगा।',
  },
  gu: {
    tabEvents: 'ઇવેન્ટ્સ', tabBookings: 'મારી બુકિંગ', tabAdmin: 'એડમિન',
    filterName: 'ઇવેન્ટ નામ', filterVenue: 'સ્થળ', filterCategory: 'શ્રેણી',
    categoryAll: 'બધી શ્રેણીઓ', catConcert: 'કોન્સર્ટ', catConference: 'કોન્ફરન્સ',
    catSports: 'રમતગમત', catTheatre: 'થિયેટર',
    filterMinPrice: 'લઘુતમ કિંમત', filterMaxPrice: 'મહત્તમ કિંમત',
    filterDateFrom: 'શરૂઆતની તારીખ', filterDateTo: 'અંતિમ તારીખ',
    searchBtn: 'શોધો', resetBtn: 'રીસેટ', toggleFilters: 'વધુ ફિલ્ટર્સ',
    seatsLeft: 'સીટો બાકી', onlyLeft: 'ફક્ત {n} બાકી',
    bookBtn: 'બુક કરો', eventStarted: 'ઇવેન્ટ શરૂ',
    modalTitle: 'ટિકિટ બુક કરો', ticketQty: 'ટિકિટ સંખ્યા',
    increaseQty: 'સંખ્યા વધારો', decreaseQty: 'સંખ્યા ઘટાડો',
    unitPrice: 'એકમ કિંમત', availableSeats: 'ઉપલબ્ધ સીટો',
    totalAmount: 'કુલ રકમ', confirmBooking: 'બુકિંગ કન્ફર્મ કરો', cancelBtn: 'રદ કરો',
    bookingSuccess: 'બુકિંગ કન્ફર્મ થઈ!', emptyEvents: 'કોઈ આગામી ઇવેન્ટ મળી નથી.',
    placeholderSoon: 'આગળના તબક્કામાં ઉપલબ્ધ થશે.',
  },
  es: {
    tabEvents: 'Eventos', tabBookings: 'Mis Reservas', tabAdmin: 'Admin',
    filterName: 'Nombre del evento', filterVenue: 'Lugar', filterCategory: 'Categoría',
    categoryAll: 'Todas las categorías', catConcert: 'Concierto', catConference: 'Conferencia',
    catSports: 'Deportes', catTheatre: 'Teatro',
    filterMinPrice: 'Precio mín.', filterMaxPrice: 'Precio máx.',
    filterDateFrom: 'Desde fecha', filterDateTo: 'Hasta fecha',
    searchBtn: 'Buscar', resetBtn: 'Restablecer', toggleFilters: 'Más filtros',
    seatsLeft: 'plazas', onlyLeft: 'Solo {n} disp.',
    bookBtn: 'Reservar', eventStarted: 'Iniciado',
    modalTitle: 'Reservar Entradas', ticketQty: 'Cantidad',
    increaseQty: 'Aumentar cantidad', decreaseQty: 'Disminuir cantidad',
    unitPrice: 'Precio unitario', availableSeats: 'Plazas disponibles',
    totalAmount: 'Total', confirmBooking: 'Confirmar Reserva', cancelBtn: 'Cancelar',
    bookingSuccess: '¡Reserva confirmada!', emptyEvents: 'No hay eventos próximos que coincidan.',
    placeholderSoon: 'Disponible en la siguiente fase.',
  },
}
