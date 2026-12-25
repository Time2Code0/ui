import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";
import { Badge } from "@/registry/ui/badge";

export function Particle() {
  return (
    <div className="relative">
      <Avatar radius="lg">
        <AvatarImage
          alt="User"
          src="https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=128&h=128&dpr=2&q=80"
        />
        <AvatarFallback>LT</AvatarFallback>
      </Avatar>
      <span className="absolute -end-1.5 -top-1.5 flex rounded-full outline-2 outline-background">
        <Badge radius="full" size="sm">
          6
        </Badge>
      </span>
    </div>
  );
}
