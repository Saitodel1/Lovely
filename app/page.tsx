"use client"

import { useState } from "react"
import useSWR from "swr"
import { format } from "date-fns"
import { ru } from "date-fns/locale"
import { Header } from "@/components/header"
import { Hero } from "@/components/hero"
import { RoomCard } from "@/components/room-card"
import { BookingForm } from "@/components/booking-form"
import { BookingSuccessDialog } from "@/components/booking-success-dialog"
import { toast } from "sonner"
import type { Room } from "@/lib/types"
import { Toaster } from "@/components/ui/sonner"

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error("Failed to fetch")
  return res.json()
}

export default function HomePage() {
  const { data: rooms = [], error: roomsError } = useSWR<Room[]>("/api/rooms", fetcher)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [lastBookingDetails, setLastBookingDetails] = useState<{
    room: Room | undefined
    checkIn: string
    checkOut: string
    totalPrice: number
    guestName: string
  } | null>(null)

  

  const handleBookingSubmit = async (data: {
    room_id: string
    guest_name: string
    guest_phone: string
    check_in: string
    check_out: string
    guests_count: number
  }) => {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })

    if (!res.ok) {
      const error = await res.json()
      toast.error(error.message || "Ошибка при бронировании")
      throw new Error(error.message)
    }

    // Calculate total price for dialog
    const room = rooms.find(r => r.id === data.room_id)
    const checkInDate = new Date(data.check_in)
    const checkOutDate = new Date(data.check_out)
    const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
    const totalPrice = room ? nights * room.price_per_night : 0

    setLastBookingDetails({
      room,
      checkIn: format(checkInDate, "d MMMM", { locale: ru }),
      checkOut: format(checkOutDate, "d MMMM", { locale: ru }),
      totalPrice,
      guestName: data.guest_name
    })
    setSuccessDialogOpen(true)
  }

  if (roomsError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-destructive">Ошибка загрузки данных. Попробуйте обновить страницу.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Hero />

        {/* Rooms Section */}
        <section id="rooms" className="bg-card py-12 sm:py-16">
          <div className="container mx-auto px-4">
            <div className="mb-10 text-center sm:mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Наши номера</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Выберите идеальный номер для вашего отдыха. Все номера оснащены современными удобствами.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rooms.map(room => (
                <RoomCard key={room.id} room={room} />
              ))}
            </div>
          </div>
        </section>

        {/* Booking Section */}
        <section id="booking" className="bg-secondary/30 py-12 sm:py-16">
          <div className="container mx-auto px-4">
            <div className="mb-10 text-center sm:mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Забронировать номер</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Заполните форму ниже, и мы свяжемся с вами для подтверждения бронирования.
              </p>
            </div>
            <BookingForm 
              rooms={rooms} 
              onSubmit={handleBookingSubmit} 
            />
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-foreground text-background py-8">
          <div className="container mx-auto px-4 text-center">
            <p className="text-sm opacity-80">
              Отель Любимый. Все права защищены.
            </p>
          </div>
        </footer>
      </main>
      <BookingSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        bookingDetails={lastBookingDetails}
      />
      <Toaster richColors />
    </div>
  )
}
