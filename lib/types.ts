export interface Room {
  id: string
  name: string
  capacity: number
  price_per_night: number
  description: string | null
  created_at: string
}

export interface Booking {
  id: string
  room_id: string
  guest_name: string
  guest_phone: string
  check_in: string
  check_out: string
  guests_count: number
  status: 'pending' | 'confirmed' | 'cancelled'
  created_at: string
  room?: Room
}

export interface BookingFormData {
  room_id: string
  guest_name: string
  guest_phone: string
  check_in: string
  check_out: string
  guests_count: number
}
