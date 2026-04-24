import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST(request: Request) {
  const body = await request.json()
  const { password } = body

  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminPassword) {
    return NextResponse.json({ message: "Пароль администратора не настроен" }, { status: 500 })
  }

  if (password !== adminPassword) {
    return NextResponse.json({ message: "Неверный пароль" }, { status: 401 })
  }

  // Set a session cookie
  const cookieStore = await cookies()
  cookieStore.set("admin_session", "authenticated", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 // 24 hours
  })

  return NextResponse.json({ success: true })
}
