import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { id } = await params
  
  try {
    const body = await request.json()
    const { status } = body

    if (!status || !["pending", "confirmed", "cancelled"].includes(status)) {
      return NextResponse.json(
        { message: "Неверный статус" },
        { status: 400 }
      )
    }

    const { data: booking, error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .select("*, room:rooms(*)")
      .single()

    if (error) {
      return NextResponse.json({ message: "Ошибка обновления" }, { status: 500 })
    }

    return NextResponse.json(booking)
  } catch {
    return NextResponse.json({ message: "Ошибка сервера" }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { id } = await params
  
  const { error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", id)

  if (error) {
    return NextResponse.json({ message: "Ошибка удаления" }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
