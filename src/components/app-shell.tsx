import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Users, Boxes, LogOut, Sparkles, Menu, X, Scissors, ShoppingBag, TrendingUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/inventario", label: "Inventario", icon: Boxes },
  { to: "/contabilidad", label: "Contabilidad", icon: TrendingUp },
  { to: "/moldes", label: "Moldes", icon: Scissors },
  { to: "/productos", label: "Productos", icon: ShoppingBag },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function handleSignOut() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("dev_mode_user");
    }
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-sidebar border-r border-sidebar-border p-4">
        <Brand />
        <Nav pathname={pathname} onNavigate={() => setOpen(false)} />
        <SignOut onClick={handleSignOut} />
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between p-3 bg-sidebar/95 backdrop-blur border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-mint grid place-items-center"><Sparkles className="h-4 w-4 text-mauve" /></div>
          <span className="font-display text-xl text-mauve">Inspiración Scrap</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)}><Menu /></Button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-foreground/30" onClick={() => setOpen(false)} />
          <aside className="relative w-72 bg-sidebar p-4 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <Brand />
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}><X /></Button>
            </div>
            <Nav pathname={pathname} onNavigate={() => setOpen(false)} />
            <SignOut onClick={handleSignOut} />
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 mb-6 px-2">
      <div className="h-10 w-10 rounded-2xl bg-mint grid place-items-center shadow-soft">
        <Sparkles className="h-5 w-5 text-mauve" />
      </div>
      <div className="leading-tight">
        <div className="font-display text-xl text-mauve">Inspiración Scrap</div>
        <div className="text-[10px] text-muted-foreground -mt-0.5">Papelería Creativa</div>
      </div>
    </div>
  );
}

function Nav({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <nav className="flex-1 space-y-1">
      {NAV.map(({ to, label, icon: Icon }) => {
        const active = pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                : "text-sidebar-foreground hover:bg-sidebar-accent",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignOut({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" className="justify-start gap-2 mt-2" onClick={onClick}>
      <LogOut className="h-4 w-4" /> Cerrar sesión
    </Button>
  );
}