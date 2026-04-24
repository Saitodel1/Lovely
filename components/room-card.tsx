import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Bed } from "lucide-react"
import type { Room } from "@/lib/types"

interface RoomCardProps {
  room: Room
}

export function RoomCard({ room }: RoomCardProps) {
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="h-48 bg-gradient-to-br from-secondary to-muted flex items-center justify-center">
        <Bed className="h-16 w-16 text-primary/30" />
      </div>
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-xl">{room.name}</CardTitle>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            до {room.capacity}
          </Badge>
        </div>
        <CardDescription>{room.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-primary">
            {room.price_per_night.toLocaleString()}
          </span>
          <span className="text-muted-foreground">тг / ночь</span>
        </div>
      </CardContent>
    </Card>
  )
}
