import Link from "next/link"
import { Mountain, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Header() {
  return (
    <header className="border-b bg-card">
      <div className="container mx-auto flex items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <Mountain className="h-8 w-8 shrink-0 text-primary" />
          <div>
            <h1 className="text-lg font-bold text-foreground sm:text-xl">Отель Любимый</h1>
            <p className="text-xs text-muted-foreground">Бронирование номеров</p>
          </div>
        </Link>
        <nav className="flex shrink-0 items-center gap-2 sm:gap-4 md:gap-6">
          <Link href="/#rooms" className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Номера
          </Link>
          <Link href="/#booking" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Бронирование
          </Link>
          <Button variant="ghost" size="icon" asChild className="text-muted-foreground hover:text-foreground">
            <Link href="/admin/login">
              <Settings className="h-5 w-5" />
              <span className="sr-only">Админ-панель</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  )
}
