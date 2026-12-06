"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const hidden = ["/", "/login", "/register", "/verify", "/profile-setup"];
const tabs = [
  { href: "/home", label: "Home", icon: "⌂" },
  { href: "/explore", label: "Explore", icon: "⌕" },
  { href: "/sell", label: "Sell", icon: "+" },
  { href: "/wishlist", label: "Wishlist", icon: "♡" },
  { href: "/profile", label: "Profile", icon: "☺" },
];

export default function BottomNav() {
  const path = usePathname();
  if (hidden.includes(path)) return null;
  return (
    <nav className="fixed bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 border-t border-soft bg-white">
      <ul className="flex justify-around py-2">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link href={t.href}
              className={`flex flex-col items-center text-xs ${path.startsWith(t.href) ? "font-semibold text-primary" : "text-muted"}`}>
              <span className="text-xl leading-none">{t.icon}</span>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}