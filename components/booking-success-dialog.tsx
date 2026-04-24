"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { CheckCircle, CreditCard, MessageCircle } from "lucide-react"
import type { Room } from "@/lib/types"

interface BookingSuccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookingDetails: {
    room: Room | undefined
    checkIn: string
    checkOut: string
    totalPrice: number
    guestName: string
  } | null
}

export function BookingSuccessDialog({ 
  open, 
  onOpenChange, 
  bookingDetails 
}: BookingSuccessDialogProps) {
  if (!bookingDetails) return null

  const prepaymentAmount = Math.round(bookingDetails.totalPrice * 0.3) // 30% предоплата

  const handlePrepayment = () => {
    // Формируем сообщение для оплаты через Kaspi
    const message = `Предоплата за бронь в Отель Любимый\n` +
      `Номер: ${bookingDetails.room?.name}\n` +
      `Даты: ${bookingDetails.checkIn} - ${bookingDetails.checkOut}\n` +
      `Гость: ${bookingDetails.guestName}\n` +
      `Сумма предоплаты (30%): ${prepaymentAmount.toLocaleString()} тг`
    
    // Открываем WhatsApp с сообщением для связи по оплате
    const whatsappUrl = `https://wa.me/77771234567?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/20">
            <CheckCircle className="h-10 w-10 text-accent" />
          </div>
          <DialogTitle className="text-center text-2xl">Заявка отправлена!</DialogTitle>
          <DialogDescription className="text-center">
            Ваша заявка на бронирование успешно отправлена. Мы свяжемся с вами для подтверждения.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg bg-secondary/50 p-4 space-y-2">
            <div className="flex flex-col gap-1 text-sm sm:flex-row sm:justify-between">
              <span className="text-muted-foreground">Номер:</span>
              <span className="font-medium">{bookingDetails.room?.name}</span>
            </div>
            <div className="flex flex-col gap-1 text-sm sm:flex-row sm:justify-between">
              <span className="text-muted-foreground">Даты:</span>
              <span className="font-medium">{bookingDetails.checkIn} - {bookingDetails.checkOut}</span>
            </div>
            <div className="mt-2 flex flex-col gap-1 border-t pt-2 text-sm sm:flex-row sm:justify-between">
              <span className="text-muted-foreground">Полная стоимость:</span>
              <span className="font-medium">{bookingDetails.totalPrice.toLocaleString()} тг</span>
            </div>
            <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
              <span className="font-medium">Предоплата (30%):</span>
              <span className="font-bold text-primary">{prepaymentAmount.toLocaleString()} тг</span>
            </div>
          </div>

          <div className="text-center text-sm text-muted-foreground">
            Для гарантированного бронирования внесите предоплату 30% от стоимости
          </div>

          <div className="flex flex-col gap-3">
            <Button onClick={handlePrepayment} className="w-full" size="lg">
              <CreditCard className="mr-2 h-5 w-5" />
              Внести предоплату
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full">
              <MessageCircle className="mr-2 h-4 w-4" />
              Связаться позже
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
