"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, Settings, FileText, ChevronRight } from "lucide-react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";

  const menuItems = [
    {
      name: "Manifest Intake",
      href: "/app/upload",
      icon: Anchor,
      active: pathname.startsWith("/app/upload") || pathname.includes("/jobs"),
    },
    {
      name: "Validation Rules",
      href: "/app/rules",
      icon: Settings,
      active: pathname.startsWith("/app/rules"),
    },
  ];

  return (
    <div className="flex min-h-screen bg-concrete text-hull font-body">
      {/* Sidebar navigation */}
      <aside className="w-64 bg-hull text-concrete flex flex-col justify-between shrink-0 border-r border-steel/20">
        <div className="flex flex-col">
          {/* Logo Brand Header */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-steel/10">
            <div className="w-8 h-8 bg-safety-amber flex items-center justify-center font-display font-black text-hull select-none">
              DD
            </div>
            <div>
              <span className="font-display font-extrabold uppercase tracking-widest text-sm leading-none block">
                drydock
              </span>
              <span className="text-[9px] font-mono text-steel uppercase tracking-wider block">
                cargo control v1.0
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-4 py-3 text-sm font-display uppercase tracking-wider font-bold transition-all duration-150 ${
                    item.active
                      ? "bg-safety-amber text-hull"
                      : "text-concrete/70 hover:text-concrete hover:bg-concrete/5"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.name}
                  </div>
                  {item.active && <ChevronRight className="w-4 h-4" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer meta status */}
        <div className="p-6 border-t border-steel/10 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cleared-green" />
            <span className="text-[10px] uppercase font-mono tracking-wider text-concrete/80">
              API Connection Secure
            </span>
          </div>
          <p className="text-[9px] font-mono text-steel leading-relaxed">
            Data processed is temporarily cached in the local sqlite datastore.
          </p>
        </div>
      </aside>

      {/* Main page content area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
