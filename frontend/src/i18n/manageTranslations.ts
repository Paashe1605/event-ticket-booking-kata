import type { Lang } from './translations'

export interface ManageTranslationDict {
  cancelBooking: string
  confirmCancel: string
  keepBooking: string
  noBookings: string
  bookedOn: string
  totalPaid: string
  ticketsLabel: string
  bookingCancelled: string
  addEvent: string
  editEvent: string
  saveEvent: string
  deleteBtn: string
  confirmDelete: string
  addSeatsBtn: string
  seatsToAdd: string
  eventCode: string
  eventNameField: string
  eventPrice: string
  eventSeats: string
  eventDateTime: string
  noEventsAdmin: string
  eventCreated: string
  eventUpdated: string
  eventDeleted: string
  seatsAdded: string
}

export const MANAGE_TRANSLATIONS: Record<Lang, ManageTranslationDict> = {
  en: {
    cancelBooking: 'Cancel Booking', confirmCancel: 'Confirm Cancel', keepBooking: 'Keep',
    noBookings: 'No bookings yet.', bookedOn: 'Booked on', totalPaid: 'Total Paid',
    ticketsLabel: 'Tickets', bookingCancelled: 'Booking cancelled and seats restored.',
    addEvent: 'Add Event', editEvent: 'Edit Event', saveEvent: 'Save Event',
    deleteBtn: 'Delete', confirmDelete: 'Confirm Delete', addSeatsBtn: 'Add Seats',
    seatsToAdd: 'Seats to add', eventCode: 'Event Code', eventNameField: 'Name',
    eventPrice: 'Ticket Price', eventSeats: 'Seats Available', eventDateTime: 'Date & Time',
    noEventsAdmin: 'No events created yet.', eventCreated: 'Event created.',
    eventUpdated: 'Event updated.', eventDeleted: 'Event deleted.', seatsAdded: 'Seats added.',
  },
  hi: {
    cancelBooking: 'बुकिंग रद्द करें', confirmCancel: 'रद्द की पुष्टि करें', keepBooking: 'रखें',
    noBookings: 'अभी तक कोई बुकिंग नहीं।', bookedOn: 'बुकिंग तिथि', totalPaid: 'कुल भुगतान',
    ticketsLabel: 'टिकट', bookingCancelled: 'बुकिंग रद्द कर दी गई और सीटें बहाल हुईं।',
    addEvent: 'इवेंट जोड़ें', editEvent: 'इवेंट संपादित करें', saveEvent: 'इवेंट सहेजें',
    deleteBtn: 'हटाएं', confirmDelete: 'हटाने की पुष्टि करें', addSeatsBtn: 'सीटें जोड़ें',
    seatsToAdd: 'जोड़ने हेतु सीटें', eventCode: 'इवेंट कोड', eventNameField: 'नाम',
    eventPrice: 'टिकट मूल्य', eventSeats: 'उपलब्ध सीटें', eventDateTime: 'दिनांक और समय',
    noEventsAdmin: 'अभी कोई इवेंट नहीं बनाया गया।', eventCreated: 'इवेंट बनाया गया।',
    eventUpdated: 'इवेंट अपडेट हुआ।', eventDeleted: 'इवेंट हटाया गया।', seatsAdded: 'सीटें जोड़ी गईं।',
  },
  gu: {
    cancelBooking: 'બુકિંગ રદ કરો', confirmCancel: 'રદ કન્ફર્મ કરો', keepBooking: 'રાખો',
    noBookings: 'હજી સુધી કોઈ બુકિંગ નથી.', bookedOn: 'બુકિંગ તારીખ', totalPaid: 'કુલ ચૂકવણી',
    ticketsLabel: 'ટિકિટ', bookingCancelled: 'બુકિંગ રદ થઈ અને સીટો પાછી ઉમેરાઈ.',
    addEvent: 'ઇવેન્ટ ઉમેરો', editEvent: 'ઇવેન્ટ સંપાદિત કરો', saveEvent: 'ઇવેન્ટ સાચવો',
    deleteBtn: 'કાઢી નાખો', confirmDelete: 'કાઢવાનું કન્ફર્મ કરો', addSeatsBtn: 'સીટો ઉમેરો',
    seatsToAdd: 'ઉમેરવાની સીટો', eventCode: 'ઇવેન્ટ કોડ', eventNameField: 'નામ',
    eventPrice: 'ટિકિટ કિંમત', eventSeats: 'ઉપલબ્ધ સીટો', eventDateTime: 'તારીખ અને સમય',
    noEventsAdmin: 'હજી કોઈ ઇવેન્ટ બનાવી નથી.', eventCreated: 'ઇવેન્ટ બનાવી.',
    eventUpdated: 'ઇવેન્ટ અપડેટ થઈ.', eventDeleted: 'ઇવેન્ટ કાઢી નાખી.', seatsAdded: 'સીટો ઉમેરાઈ.',
  },
  es: {
    cancelBooking: 'Cancelar Reserva', confirmCancel: 'Confirmar Cancelación', keepBooking: 'Mantener',
    noBookings: 'Aún no tienes reservas.', bookedOn: 'Reservado el', totalPaid: 'Total Pagado',
    ticketsLabel: 'Entradas', bookingCancelled: 'Reserva cancelada y plazas restauradas.',
    addEvent: 'Crear Evento', editEvent: 'Editar Evento', saveEvent: 'Guardar Evento',
    deleteBtn: 'Eliminar', confirmDelete: 'Confirmar Eliminación', addSeatsBtn: 'Añadir Plazas',
    seatsToAdd: 'Plazas a añadir', eventCode: 'Código', eventNameField: 'Nombre',
    eventPrice: 'Precio', eventSeats: 'Plazas Disponibles', eventDateTime: 'Fecha y Hora',
    noEventsAdmin: 'Aún no hay eventos.', eventCreated: 'Evento creado.',
    eventUpdated: 'Evento actualizado.', eventDeleted: 'Evento eliminado.', seatsAdded: 'Plazas añadidas.',
  },
}
