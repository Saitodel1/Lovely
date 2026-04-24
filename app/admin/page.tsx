"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import useSWR from "swr"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isWithinInterval, addMonths, subMonths, differenceInCalendarDays } from "date-fns"
import { ru } from "date-fns/locale"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  CalendarDays, 
  LogOut, 
  Mountain, 
  ChevronLeft, 
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Phone,
  User,
  Trash2
} from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { Toaster } from "@/components/ui/sonner"
import type { Room, Booking } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error("Failed to fetch")
  return res.json()
}

export default function AdminPage() {
  const router = useRouter()
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedRoom, setSelectedRoom] = useState<string>("all")

  const { data: rooms = [] } = useSWR<Room[]>("/api/rooms", fetcher)
  const { data: bookings = [], mutate: mutateBookings } = useSWR<Booking[]>("/api/bookings", fetcher)

  // Check authentication
  useEffect(() => {
    fetch("/api/admin/check")
      .then(res => res.json())
      .then(data => {
        if (!data.authenticated) {
          router.push("/admin/login")
        } else {
          setIsAuthenticated(true)
        }
      })
  }, [router])

  // Set up realtime subscription
  useEffect(() => {
    const supabase = createClient()
    
    const channel = supabase
      .channel('admin-bookings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        () => {
          mutateBookings()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [mutateBookings])

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.push("/admin/login")
  }

  const updateBookingStatus = async (bookingId: string, status: string) => {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    })

    if (res.ok) {
      toast.success(`Статус обновлен: ${status === "confirmed" ? "Подтверждено" : status === "cancelled" ? "Отменено" : "В ожидании"}`)
      mutateBookings()
    } else {
      toast.error("Ошибка обновления статуса")
    }
  }

  const deleteBooking = async (bookingId: string) => {
    const previousBookings = bookings

    mutateBookings(bookings.filter(booking => booking.id !== bookingId), false)

    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        toast.success("Бронь удалена")
        mutateBookings()
      } else {
        mutateBookings(previousBookings, false)
        toast.error("Ошибка удаления брони")
      }
    } catch {
      mutateBookings(previousBookings, false)
      toast.error("Ошибка удаления брони")
    }
  }

  const getBookingNights = (booking: Booking) => {
    return Math.max(
      differenceInCalendarDays(new Date(booking.check_out), new Date(booking.check_in)),
      0
    )
  }

  const getBookingTotal = (booking: Booking) => {
    return getBookingNights(booking) * (booking.room?.price_per_night || 0)
  }

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    )
  }

  // Calendar data
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Get bookings for a specific day and room
  const getBookingsForDay = (day: Date, roomId?: string) => {
    return bookings.filter(booking => {
      if (booking.status === "cancelled") return false
      if (roomId && roomId !== "all" && booking.room_id !== roomId) return false
      
      const checkIn = new Date(booking.check_in)
      const checkOut = new Date(booking.check_out)
      
      return isWithinInterval(day, { start: checkIn, end: checkOut }) || 
             isSameDay(day, checkIn) || 
             isSameDay(day, checkOut)
    })
  }

  const statusColors = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    confirmed: "bg-green-100 text-green-800 border-green-200",
    cancelled: "bg-red-100 text-red-800 border-red-200"
  }

  const statusLabels = {
    pending: "В ожидании",
    confirmed: "Подтверждено",
    cancelled: "Отменено"
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mountain className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-xl font-bold">Панель управления</h1>
              <p className="text-xs text-muted-foreground">Отель Любимый</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout} className="shrink-0">
            <LogOut className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Выйти</span>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-3 py-6 sm:px-4 sm:py-8">
        <Tabs defaultValue="calendar" className="space-y-6">
          <TabsList className="grid h-auto w-full grid-cols-2 sm:inline-flex sm:w-auto">
            <TabsTrigger value="calendar" className="gap-2">
              <CalendarDays className="h-4 w-4" />
              Календарь
            </TabsTrigger>
            <TabsTrigger value="bookings" className="gap-2">
              <Clock className="h-4 w-4" />
              Все заявки
            </TabsTrigger>
          </TabsList>

          {/* Calendar View */}
          <TabsContent value="calendar" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <CardTitle>Календарь бронирований</CardTitle>
                    <CardDescription>Просмотр занятости номеров по датам</CardDescription>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                    <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                      <SelectTrigger className="w-full sm:w-48">
                        <SelectValue placeholder="Выберите номер" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Все номера</SelectItem>
                        {rooms.map(room => (
                          <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center justify-between gap-2 sm:justify-start">
                      <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="w-36 text-center text-base font-medium capitalize sm:w-40 sm:text-lg">
                        {format(currentMonth, "LLLL yyyy", { locale: ru })}
                      </span>
                      <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-1 min-w-[320px]">
                  {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(day => (
                    <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                      {day}
                    </div>
                  ))}
                  {/* Add empty cells for days before month start */}
                  {Array.from({ length: (monthStart.getDay() + 6) % 7 }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square" />
                  ))}
                  {monthDays.map(day => {
                    const dayBookings = getBookingsForDay(day, selectedRoom)
                    const hasBookings = dayBookings.length > 0
                    const isToday = isSameDay(day, new Date())
                    
                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "aspect-square border rounded-md p-1 text-xs sm:text-sm relative min-h-10",
                          !isSameMonth(day, currentMonth) && "opacity-50",
                          isToday && "ring-2 ring-primary",
                          hasBookings && "bg-primary/10"
                        )}
                      >
                        <span className={cn(
                          "absolute top-1 left-1.5 text-xs",
                          isToday && "font-bold text-primary"
                        )}>
                          {format(day, "d")}
                        </span>
                        {dayBookings.length > 0 && (
                          <div className="absolute bottom-1 left-1 right-1 space-y-0.5">
                            {dayBookings.slice(0, 2).map(booking => (
                              <div
                                key={booking.id}
                                className={cn(
                                  "text-[10px] truncate px-1 rounded",
                                  booking.status === "confirmed" ? "bg-accent text-accent-foreground" : "bg-yellow-200 text-yellow-900"
                                )}
                              >
                                {booking.room?.name}
                              </div>
                            ))}
                            {dayBookings.length > 2 && (
                              <div className="text-[10px] text-muted-foreground">
                                +{dayBookings.length - 2} ещё
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bookings List */}
          <TabsContent value="bookings">
            <Card>
              <CardHeader>
                <CardTitle>Все заявки на бронирование</CardTitle>
                <CardDescription>Управление бронированиями и подтверждение заявок</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                <Table className="min-w-[920px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Гость</TableHead>
                      <TableHead>Номер</TableHead>
                      <TableHead>Даты</TableHead>
                      <TableHead>Количество ночей</TableHead>
                      <TableHead>Гостей</TableHead>
                      <TableHead>Статус</TableHead>
                      <TableHead>Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          Нет заявок на бронирование
                        </TableCell>
                      </TableRow>
                    ) : (
                      bookings.map(booking => {
                        const nights = getBookingNights(booking)
                        const total = getBookingTotal(booking)

                        return (
                          <TableRow key={booking.id}>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="flex items-center gap-1">
                                  <User className="h-3 w-3 text-muted-foreground" />
                                  <span className="font-medium">{booking.guest_name}</span>
                                </div>
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  <span>{booking.guest_phone}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{booking.room?.name || "—"}</TableCell>
                            <TableCell>
                              <div className="text-sm">
                                <div>{format(new Date(booking.check_in), "d MMM", { locale: ru })}</div>
                                <div className="text-muted-foreground">— {format(new Date(booking.check_out), "d MMM yyyy", { locale: ru })}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                <span>
                                  {nights} {nights === 1 ? "ночь" : nights > 1 && nights < 5 ? "ночи" : "ночей"}
                                </span>
                                <span className="text-muted-foreground"> / </span>
                                <span className="font-medium text-primary">{total.toLocaleString()} ₸</span>
                              </div>
                            </TableCell>
                            <TableCell>{booking.guests_count}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={statusColors[booking.status]}>
                                {statusLabels[booking.status]}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-2">
                                {booking.status === "pending" && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                      onClick={() => updateBookingStatus(booking.id, "confirmed")}
                                    >
                                      <CheckCircle className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                      onClick={() => updateBookingStatus(booking.id, "cancelled")}
                                    >
                                      <XCircle className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                                {booking.status === "confirmed" && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => updateBookingStatus(booking.id, "cancelled")}
                                  >
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Отменить
                                  </Button>
                                )}
                                {booking.status === "cancelled" && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateBookingStatus(booking.id, "pending")}
                                  >
                                    Восстановить
                                  </Button>
                                )}
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="bg-red-600 text-white hover:bg-red-700 hover:text-white"
                                    >
                                      <Trash2 className="h-4 w-4 mr-1" />
                                      Удалить
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Удалить бронь?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Вы уверены что хотите удалить бронь гостя {booking.guest_name}? Это действие нельзя отменить.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Отмена</AlertDialogCancel>
                                      <AlertDialogAction
                                        className="bg-red-600 text-white hover:bg-red-700"
                                        onClick={() => deleteBooking(booking.id)}
                                      >
                                        Удалить
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Toaster richColors />
    </div>
  )
}
