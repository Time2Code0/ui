import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

const profileLink = (
  <a aria-label="View Nadia Ekman’s profile" href="#people" />
);

export function Particle() {
  return (
    <Avatar render={profileLink}>
      <AvatarImage
        alt="Nadia Ekman"
        src="https://images.unsplash.com/photo-1628157588553-5eeea00af15c?w=96&h=96&dpr=2&q=80"
      />
      <AvatarFallback>NE</AvatarFallback>
    </Avatar>
  );
}
