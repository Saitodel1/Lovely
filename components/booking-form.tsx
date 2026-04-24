"use client"

import { useState, useEffect } from "react"
import { format, differenceInDays, startOfMonth } from "date-fns"
import { ru } from "date-fns/locale"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Phone, User, CalendarDays, Clock3 } from "lucide-react"
import type { Room } from "@/lib/types"
import { Spinner } from "@/components/ui/spinner"
import { AvailabilityCalendar } from "@/components/availability-calendar"
import { createClient } from "@/lib/supabase/client"
import useSWR from "swr"

interface BookedRange {
  room_id: string
  check_in: string
  check_out: string
  status: string
}

interface BookingFormProps {
  rooms: Room[]
  onSubmit: (data: {
    room_id: string
    guest_name: string
    guest_phone: string
    check_in: string
    check_out: string
    guests_count: number
  }) => Promise<void>
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error("Failed to fetch")
  return res.json()
}

export function BookingForm({ rooms, onSubmit }: BookingFormProps) {
  const [selectedRoom, setSelectedRoom] = useState<string>("")
  const [checkIn, setCheckIn] = useState<Date>()
  const [checkOut, setCheckOut] = useState<Date>()
  const [guestName, setGuestName] = useState("")
  const [guestPhone, setGuestPhone] = useState("")
  const [guestsCount, setGuestsCount] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()))

  // Fetch availability data
  const { data: bookedRanges = [], mutate: mutateAvailability } = useSWR<BookedRange[]>(
    "/api/availability",
    fetcher
  )

  // Set up realtime subscription for availability updates
  useEffect(() => {
    const supabase = createClient()
    
    const channel = supabase
      .channel('availability-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        () => {
          // Refresh availability when any booking change happens
          mutateAvailability()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [mutateAvailability])

  const selectedRoomData = rooms.find(r => r.id === selectedRoom)

  const handleRoomChange = (roomId: string) => {
    setSelectedRoom(roomId)
    setCheckIn(undefined)
    setCheckOut(undefined)
    setGuestsCount(1)
  }

  const handleSelectCheckIn = (date: Date) => {
    setCheckIn(date)
    setCheckOut(undefined)
  }

  const handleSelectCheckOut = (date: Date) => {
    setCheckOut(date)
  }

  const nights = checkIn && checkOut ? differenceInDays(checkOut, checkIn) : 0
  const totalPrice = selectedRoomData ? nights * selectedRoomData.price_per_night : 0
  const prepaymentAmount = Math.round(totalPrice * 0.3)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRoom || !checkIn || !checkOut || !guestName || !guestPhone) return

    setIsSubmitting(true)
    try {
      await onSubmit({
        room_id: selectedRoom,
        guest_name: guestName,
        guest_phone: guestPhone,
        check_in: format(checkIn, "yyyy-MM-dd"),
        check_out: format(checkOut, "yyyy-MM-dd"),
        guests_count: guestsCount
      })
      // Reset form
      setSelectedRoom("")
      setCheckIn(undefined)
      setCheckOut(undefined)
      setGuestName("")
      setGuestPhone("")
      setGuestsCount(1)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left side - Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Календарь занятости
            </CardTitle>
            <CardDescription>
              {selectedRoom 
                ? "Выберите даты заезда и выезда на календаре"
                : "Сначала выберите номер справа"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AvailabilityCalendar
              roomId={selectedRoom || null}
              bookedRanges={bookedRanges}
              selectedCheckIn={checkIn}
              selectedCheckOut={checkOut}
              onSelectCheckIn={handleSelectCheckIn}
              onSelectCheckOut={handleSelectCheckOut}
              currentMonth={currentMonth}
              onMonthChange={setCurrentMonth}
            />
            
            {/* Selected dates display */}
            {selectedRoom && (checkIn || checkOut) && (
              <div className="mt-4 rounded-lg bg-secondary/50 p-4">
                <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <span className="text-muted-foreground">Заезд:</span>
                    <p className="font-semibold">
                      {checkIn ? format(checkIn, "d MMMM yyyy", { locale: ru }) : "Не выбрано"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Выезд:</span>
                    <p className="font-semibold">
                      {checkOut ? format(checkOut, "d MMMM yyyy", { locale: ru }) : "Не выбрано"}
                    </p>
                  </div>
                </div>
                {nights > 0 && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {nights} {nights === 1 ? "ночь" : nights < 5 ? "ночи" : "ночей"}
                  </p>
                )}
                <p className="mt-3 flex items-start gap-2 rounded-md bg-background/70 p-3 text-sm text-muted-foreground">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Заселение происходит в 14:00, выселение в 12:00.</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right side - Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Забронировать номер</CardTitle>
            <CardDescription>Заполните форму для бронирования</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Room Selection */}
              <div className="space-y-2">
                <Label htmlFor="room">Выберите номер</Label>
                <Select value={selectedRoom} onValueChange={handleRoomChange}>
                  <SelectTrigger id="room">
                    <SelectValue placeholder="Выберите номер" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map(room => (
                      <SelectItem key={room.id} value={room.id}>
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                          <span className="font-medium">{room.name}</span>
                          <span className="text-muted-foreground">
                            (до {room.capacity} гостей) - {room.price_per_night.toLocaleString()} тг/ночь
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Guest Info */}
              <div className="space-y-2">
                <Label htmlFor="name">Ваше имя</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Иван Иванов"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+7 777 123 4567"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Guests Count */}
              <div className="space-y-2">
                <Label htmlFor="guests">Количество гостей</Label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Select 
                    value={guestsCount.toString()} 
                    onValueChange={(v) => setGuestsCount(parseInt(v))}
                    disabled={!selectedRoomData}
                  >
                    <SelectTrigger id="guests" className="pl-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedRoomData && Array.from({ length: selectedRoomData.capacity }, (_, i) => i + 1).map(num => (
                        <SelectItem key={num} value={num.toString()}>
                          {num} {num === 1 ? "гость" : num < 5 ? "гостя" : "гостей"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Price Summary */}
              {nights > 0 && selectedRoomData && (
                <div className="bg-secondary/50 rounded-lg p-4 space-y-3">
                  <div className="flex flex-col gap-1 text-sm sm:flex-row sm:justify-between">
                    <span>{selectedRoomData.price_per_night.toLocaleString()} тг x {nights} {nights === 1 ? "ночь" : nights < 5 ? "ночи" : "ночей"}</span>
                    <span>{totalPrice.toLocaleString()} тг</span>
                  </div>
                  <div className="flex flex-col gap-1 border-t pt-2 text-lg font-semibold sm:flex-row sm:justify-between">
                    <span>Итого</span>
                    <span className="text-primary">{totalPrice.toLocaleString()} тг</span>
                  </div>
                  <div className="-mx-4 -mb-4 flex flex-col gap-1 rounded-b-lg bg-primary/10 px-4 py-3 text-sm sm:flex-row sm:justify-between">
                    <span className="font-medium">Предоплата (30%)</span>
                    <span className="font-bold text-primary">{prepaymentAmount.toLocaleString()} тг</span>
                  </div>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={!selectedRoom || !checkIn || !checkOut || !guestName || !guestPhone || isSubmitting}
              >
                {isSubmitting ? (
                  <><Spinner className="mr-2" /> Оформление...</>
                ) : (
                  nights > 0 ? `Оплатить ${prepaymentAmount.toLocaleString()} тг` : "Выберите даты"
                )}
              </Button>

              {nights > 0 && (
                <p className="text-xs text-center text-muted-foreground">
                  После оплаты предоплаты ваша бронь будет автоматически подтверждена
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
