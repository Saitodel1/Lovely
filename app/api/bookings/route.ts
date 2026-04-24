import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  const supabase = await createClient()
  
  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("*, room:rooms(*)")
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(bookings)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  
  try {
    const body = await request.json()
    const { room_id, guest_name, guest_phone, check_in, check_out, guests_count } = body

    // Validate required fields
    if (!room_id || !guest_name || !guest_phone || !check_in || !check_out) {
      return NextResponse.json(
        { message: "Все поля обязательны для заполнения" },
        { status: 400 }
      )
    }

    // Check for overlapping bookings
    const { data: existingBookings, error: checkError } = await supabase
      .from("bookings")
      .select("id")
      .eq("room_id", room_id)
      .neq("status", "cancelled")
      .or(`and(check_in.lt.${check_out},check_out.gt.${check_in})`)

    if (checkError) {
      return NextResponse.json({ message: "Ошибка проверки доступности" }, { status: 500 })
    }

    if (existingBookings && existingBookings.length > 0) {
      return NextResponse.json(
        { message: "Номер уже забронирован на выбранные даты" },
        { status: 400 }
      )
    }

    // Create booking
    const { data: booking, error } = await supabase
      .from("bookings")
      .insert({
        room_id,
        guest_name,
        guest_phone,
        check_in,
        check_out,
        guests_count: guests_count || 1,
        status: "pending"
      })
      .select("*, room:rooms(*)")
      .single()

    if (error) {
      return NextResponse.json({ message: "Ошибка создания бронирования" }, { status: 500 })
    }

    // Send Telegram notification
    await sendTelegramNotification(booking)

    return NextResponse.json(booking, { status: 201 })
  } catch {
    return NextResponse.json({ message: "Ошибка сервера" }, { status: 500 })
  }
}

async function sendTelegramNotification(booking: {
  guest_name: string
  guest_phone: string
  check_in: string
  check_out: string
  guests_count: number
  room?: { name: string; price_per_night: number }
}) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!botToken || !chatId) {
    console.warn("Telegram credentials not configured")
    return
  }

  const checkInDate = new Date(booking.check_in).toLocaleDateString("ru-RU")
  const checkOutDate = new Date(booking.check_out).toLocaleDateString("ru-RU")
  const nights = Math.ceil(
    (new Date(booking.check_out).getTime() - new Date(booking.check_in).getTime()) / (1000 * 60 * 60 * 24)
  )
  const totalPrice = booking.room ? nights * booking.room.price_per_night : 0

  const message = `
🏨 *Новая заявка на бронирование!*

👤 *Гость:* ${booking.guest_name}
📞 *Телефон:* ${booking.guest_phone}

🛏 *Номер:* ${booking.room?.name || "Неизвестно"}
📅 *Заезд:* ${checkInDate}
📅 *Выезд:* ${checkOutDate}
🌙 *Ночей:* ${nights}
👥 *Гостей:* ${booking.guests_count}

💰 *Сумма:* ${totalPrice.toLocaleString()} тг
`.trim()

  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown"
      })
    })
  } catch (error) {
    console.error("Failed to send Telegram notification:", error)
  }
}
