import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const roomId = searchParams.get("room_id")
  
  const supabase = await createClient()
  
  let query = supabase
    .from("bookings")
    .select("id, room_id, check_in, check_out, status")
    .neq("status", "cancelled")
  
  if (roomId) {
    query = query.eq("room_id", roomId)
  }
  
  const { data: bookings, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Transform to date ranges for easy consumption
  const bookedDates = bookings.map(b => ({
    room_id: b.room_id,
    check_in: b.check_in,
    check_out: b.check_out,
    status: b.status
  }))

  return NextResponse.json(bookedDates)
}
