import { Button } from "@/components/ui/button"
import Image from "next/image"
import Link from "next/link"

export function Hero() {
  return (
    <section className="relative flex min-h-[560px] items-center overflow-hidden md:min-h-[700px]">
      <div className="absolute inset-0">
        <Image
          src="/hero-hotel.jpg"
          alt="Отель Любимый - вид на озеро и горы"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="mb-6 text-4xl font-bold text-white text-balance drop-shadow-lg md:text-5xl lg:text-6xl">
            Добро пожаловать в Отель Любимый
          </h1>
          <p className="mb-8 text-base text-white/90 text-pretty drop-shadow sm:text-lg md:text-xl">
            Уникальный отдых среди живописных гор и кристально чистых озер. 
            Забронируйте номер и насладитесь природой Казахстана.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="text-lg px-8">
              <Link href="#booking">Забронировать</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-lg px-8">
              <Link href="#rooms">Смотреть номера</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
