"use client"

import { useEffect, useMemo } from "react"
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isBefore, isWithinInterval, startOfDay, getDay } from "date-fns"
import { ru } from "date-fns/locale"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface BookedRange {
  room_id: string
  check_in: string
  check_out: string
  status: string
}

interface AvailabilityCalendarProps {
  roomId: string | null
  bookedRanges: BookedRange[]
  selectedCheckIn: Date | undefined
  selectedCheckOut: Date | undefined
  onSelectCheckIn: (date: Date) => void
  onSelectCheckOut: (date: Date) => void
  currentMonth: Date
  onMonthChange: (date: Date) => void
}

export function AvailabilityCalendar({
  roomId,
  bookedRanges,
  selectedCheckIn,
  selectedCheckOut,
  onSelectCheckIn,
  onSelectCheckOut,
  currentMonth,
  onMonthChange
}: AvailabilityCalendarProps) {
  const today = startOfDay(new Date())

  // Filter booked ranges for selected room
  const roomBookings = useMemo(() => {
    if (!roomId) return []
    return bookedRanges.filter(b => b.room_id === roomId)
  }, [roomId, bookedRanges])

  // Check if a date is booked
  const isDateBooked = (date: Date): boolean => {
    if (!roomId) return false
    return roomBookings.some(booking => {
      const checkIn = new Date(booking.check_in)
      const checkOut = new Date(booking.check_out)
      // Date is booked if it's from check_in to check_out - 1 (checkout day is free)
      return isWithinInterval(date, { start: checkIn, end: addDays(checkOut, -1) })
    })
  }

  // Check if a date is available
  const isDateAvailable = (date: Date): boolean => {
    if (isBefore(date, today)) return false
    if (!roomId) return true
    return !isDateBooked(date)
  }

  // Check if can select this date as check-out
  const canSelectAsCheckOut = (date: Date): boolean => {
    if (!selectedCheckIn) return false
    if (isBefore(date, addDays(selectedCheckIn, 1))) return false
    
    // Check if any booked date is between check-in and this date
    for (const booking of roomBookings) {
      const bookingStart = new Date(booking.check_in)
      if (isBefore(selectedCheckIn, bookingStart) && isBefore(bookingStart, date)) {
        return false
      }
    }
    return true
  }

  // Get days for the calendar grid
  const calendarDays = useMemo(() => {
    const start = startOfMonth(currentMonth)
    const end = endOfMonth(currentMonth)
    const days = eachDayOfInterval({ start, end })
    
    // Add padding days at the start (Monday = 0, Sunday = 6 in Russian locale)
    const startDayOfWeek = getDay(start)
    // Convert Sunday (0) to 6, and other days subtract 1
    const paddingDays = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1
    
    const paddedDays: (Date | null)[] = []
    for (let i = 0; i < paddingDays; i++) {
      paddedDays.push(null)
    }
    
    return [...paddedDays, ...days]
  }, [currentMonth])

  const handleDateClick = (date: Date) => {
    if (!roomId) return
    if (isBefore(date, today)) return
    if (isDateBooked(date)) return

    if (!selectedCheckIn || (selectedCheckIn && selectedCheckOut)) {
      // Start new selection
      onSelectCheckIn(date)
    } else {
      // Try to set check-out
      if (canSelectAsCheckOut(date)) {
        onSelectCheckOut(date)
      } else if (isBefore(date, selectedCheckIn) || isSameDay(date, selectedCheckIn)) {
        // Reset and start new selection
        onSelectCheckIn(date)
      }
    }
  }

  const isInSelectedRange = (date: Date): boolean => {
    if (!selectedCheckIn || !selectedCheckOut) return false
    return isWithinInterval(date, { start: selectedCheckIn, end: addDays(selectedCheckOut, -1) })
  }

  const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]

  const prevMonth = () => {
    onMonthChange(addDays(startOfMonth(currentMonth), -1))
  }

  const nextMonth = () => {
    onMonthChange(addDays(endOfMonth(currentMonth), 1))
  }

  if (!roomId) {
    return (
      <div className="bg-muted/50 rounded-lg p-8 text-center">
        <p className="text-muted-foreground">Выберите номер, чтобы увидеть календарь занятости</p>
      </div>
    )
  }

  return (
    <div className="bg-card border rounded-lg p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon" onClick={prevMonth} className="shrink-0">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h3 className="text-center text-base font-semibold capitalize sm:text-lg">
          {format(currentMonth, "LLLL yyyy", { locale: ru })}
        </h3>
        <Button variant="ghost" size="icon" onClick={nextMonth} className="shrink-0">
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Week days header */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map(day => (
          <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="aspect-square" />
          }

          const isPast = isBefore(date, today)
          const isBooked = isDateBooked(date)
          const isAvailable = isDateAvailable(date)
          const isCheckIn = selectedCheckIn && isSameDay(date, selectedCheckIn)
          const isCheckOut = selectedCheckOut && isSameDay(date, selectedCheckOut)
          const isInRange = isInSelectedRange(date)
          const isCurrentMonth = isSameMonth(date, currentMonth)

          return (
            <button
              key={date.toISOString()}
              onClick={() => handleDateClick(date)}
              disabled={isPast || isBooked}
              className={cn(
                "aspect-square min-h-9 rounded-md text-xs font-medium transition-all relative sm:text-sm",
                "flex items-center justify-center",
                // Base styles
                !isCurrentMonth && "opacity-30",
                // Past dates
                isPast && "bg-muted text-muted-foreground cursor-not-allowed",
                // Booked dates (red)
                isBooked && !isPast && "bg-red-500/20 text-red-700 cursor-not-allowed border-2 border-red-300",
                // Available dates (green)
                isAvailable && !isBooked && !isPast && "bg-green-500/20 text-green-700 hover:bg-green-500/30 border-2 border-green-300 cursor-pointer",
                // Selected check-in
                isCheckIn && "!bg-primary !text-primary-foreground !border-primary ring-2 ring-primary ring-offset-2",
                // Selected check-out
                isCheckOut && "!bg-primary !text-primary-foreground !border-primary ring-2 ring-primary ring-offset-2",
                // In range
                isInRange && !isCheckIn && !isCheckOut && "!bg-primary/30 !text-primary !border-primary/50"
              )}
            >
              {format(date, "d")}
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t pt-4 sm:gap-x-6">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500/20 border-2 border-green-300" />
          <span className="text-sm text-muted-foreground">Свободно</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-500/20 border-2 border-red-300" />
          <span className="text-sm text-muted-foreground">Занято</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-primary" />
          <span className="text-sm text-muted-foreground">Выбрано</span>
        </div>
      </div>
    </div>
  )
}
