"use client";

import { imageUrl } from "@/lib/media";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import Icons from "@/components/icons";
import { useAuthStore } from "@/store/useAuthStore";
import * as Pika from "@pikaicons/core-free";
import { PikaIcon, type PikaIconData } from "@/components/pika-icon";
import { api } from "@/lib/api-client";

type NavItem = {
  name: string;
  href: string;
  icon: { stroke: PikaIconData; solid: PikaIconData };
  /** Sidebar group heading. */
  section: string;
  /** Reached from the sidebar's account menu instead of a nav row. */
  hideInSidebar?: boolean;
};

const isNavActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");

export const useAuth = () => {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const notifications = useAuthStore((s) => s.notifications);
  const markNotificationsRead = useAuthStore((s) => s.markNotificationsRead);
  return { user, updateUser, notifications, markNotificationsRead };
};

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const notifications = useAuthStore((s) => s.notifications);
  const markNotificationsRead = useAuthStore((s) => s.markNotificationsRead);
  const setNotifications = useAuthStore((s) => s.setNotifications);

  const [showNotif, setShowNotif] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const navScrollRef = useRef<HTMLElement>(null);
  const [navFade, setNavFade] = useState({ top: false, bottom: false });

  // Track whether we've finished our custom session bootstrap
  const [sessionChecked, setSessionChecked] = useState(false);
  const bootstrapRan = useRef(false);
  const redirectingTo = useRef<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Bootstrap from our custom OTP session cookie/token via /api/auth/session
  useEffect(() => {
    if (bootstrapRan.current) return; // Only run once
    bootstrapRan.current = true;

    async function fetchCustomSession() {
      try {
        const res = await api("/auth/session", {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json() as any;
          const u = data?.data?.user;
          if (u?.id) {
            useAuthStore.getState().updateUser({
              id: u.id,
              name: u.name || "",
              email: u.email || "",
              role: u.role || "influencer",
              avatar: u.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(u.name || u.id)}`,
            });
          } else {
            useAuthStore.getState().logout();
          }
        } else {
          useAuthStore.getState().logout();
        }
      } catch (_) {
        // Network error — leave user as unauthenticated
        useAuthStore.getState().logout();
      } finally {
        setSessionChecked(true);
      }
    }

    fetchCustomSession();
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;
  const isAdmin = user.id !== "" && user.role === "admin";

  // Admin theme on <body> so dialogs portalled outside the shell get it too.
  useEffect(() => {
    document.body.classList.toggle("theme-admin", isAdmin);
    return () => document.body.classList.remove("theme-admin");
  }, [isAdmin]);

  // Custom Inline SVG Icons to avoid import breaks

  // Dynamic role-based navigation item filtering.
  // Pikaicons: stroke at rest, solid on the active item.
  const getRoleNavItems = (): NavItem[] => {
    if (user.id === "") return [];

    const I = (stroke: PikaIconData, solid: PikaIconData) => ({ stroke, solid });
    if (user.role === "brand") {
      return [
        { name: "Dashboard", href: "/brand/dashboard", icon: I(Pika.GridDashboardCircleIcon, Pika.GridDashboardCircleSolidIcon), section: "Main" },
        { name: "Marketplace", href: "/brand/marketplace", icon: I(Pika.ShoppingCartIcon, Pika.ShoppingCartSolidIcon), section: "Main" },
        { name: "Messaging", href: "/brand/chat", icon: I(Pika.ChatIcon, Pika.ChatSolidIcon), section: "Main" },
        { name: "Wallet", href: "/brand/wallet", icon: I(Pika.WalletIcon, Pika.WalletSolidIcon), section: "Money" },
        { name: "Profile", href: "/brand/profile", icon: I(Pika.UserCircleIcon, Pika.UserCircleSolidIcon), section: "Account", hideInSidebar: true },
      ];
    }
    if (user.role === "influencer") {
      return [
        { name: "Dashboard", href: "/influencer/dashboard", icon: I(Pika.GridDashboardCircleIcon, Pika.GridDashboardCircleSolidIcon), section: "Main" },
        { name: "Marketplace", href: "/influencer/marketplace", icon: I(Pika.ShoppingCartIcon, Pika.ShoppingCartSolidIcon), section: "Main" },
        { name: "Arena", href: "/influencer/arena", icon: I(Pika.CrownWinnerKingIcon, Pika.CrownWinnerKingSolidIcon), section: "Main" },
        { name: "Messaging", href: "/influencer/chat", icon: I(Pika.ChatIcon, Pika.ChatSolidIcon), section: "Main" },
        { name: "Earnings", href: "/influencer/earnings", icon: I(Pika.CreditCardIcon, Pika.CreditCardSolidIcon), section: "Money" },
        { name: "Wallet", href: "/influencer/wallet", icon: I(Pika.WalletIcon, Pika.WalletSolidIcon), section: "Money" },
        { name: "Profile", href: "/influencer/profile", icon: I(Pika.UserCircleIcon, Pika.UserCircleSolidIcon), section: "Account", hideInSidebar: true },
      ];
    }
    // admin
    return [
      { name: "Dashboard", href: "/admin/dashboard", icon: I(Pika.GridDashboardCircleIcon, Pika.GridDashboardCircleSolidIcon), section: "Main" },
      { name: "Profiles", href: "/admin/profiles", icon: I(Pika.UserCircleIcon, Pika.UserCircleSolidIcon), section: "Main" },
      { name: "Campaigns", href: "/admin/campaigns", icon: I(Pika.RocketShipIcon, Pika.RocketShipSolidIcon), section: "Main" },
      { name: "Arenas", href: "/admin/arenas", icon: I(Pika.CrownWinnerKingIcon, Pika.CrownWinnerKingSolidIcon), section: "Main" },
      { name: "Messaging", href: "/admin/chat", icon: I(Pika.ChatIcon, Pika.ChatSolidIcon), section: "Main" },
      { name: "Notifications", href: "/admin/notifications", icon: I(Pika.NotificationBellOnIcon, Pika.NotificationBellOnSolidIcon), section: "Main" },
      { name: "Emails", href: "/admin/emails", icon: I(Pika.EnvelopeIcon, Pika.EnvelopeSolidIcon), section: "Main" },
      { name: "Campaign Images", href: "/admin/campaign-images", icon: I(Pika.PhotoImageIcon, Pika.PhotoImageSolidIcon), section: "Content" },
      { name: "Arena Banners", href: "/admin/arena-images", icon: I(Pika.TrophyIcon, Pika.TrophySolidIcon), section: "Content" },
      { name: "Trending Songs", href: "/admin/trending-songs", icon: I(Pika.MusicBeamNoteIcon, Pika.MusicBeamNoteSolidIcon), section: "Content" },
      { name: "Banners & Carousel", href: "/admin/banners", icon: I(Pika.FlagIcon, Pika.FlagSolidIcon), section: "Content" },
      { name: "Settings", href: "/admin/settings", icon: I(Pika.FilterHorizontalIcon, Pika.FilterHorizontalSolidIcon), section: "System" },
    ];
  };

  const currentNavItems = getRoleNavItems();

  // Sidebar rows grouped under their section headings, in first-seen order.
  const sidebarSections = currentNavItems
    .filter((item) => !item.hideInSidebar)
    .reduce<{ title: string; items: NavItem[] }[]>((groups, item) => {
      const group = groups.find((g) => g.title === item.section);
      if (group) group.items.push(item);
      else groups.push({ title: item.section, items: [item] });
      return groups;
    }, []);

  // Admins have no profile page; their account lives under Settings.
  const accountHref = user.role === "admin" ? "/admin/settings" : `/${user.role}/profile`;

  const handleLogout = async () => {
    setShowProfileMenu(false);
    try { await api("/auth/logout", { method: "POST" }); } catch (_) { }
    useAuthStore.getState().logout();
    router.push("/authentication");
  };

  // Close the profile menu on an outside click or Escape.
  useEffect(() => {
    if (!showProfileMenu) return;
    const onPointer = (e: PointerEvent) => {
      if (!profileMenuRef.current?.contains(e.target as Node)) setShowProfileMenu(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowProfileMenu(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [showProfileMenu]);

  // Fade the sidebar list's edges only where there is more to scroll to.
  useEffect(() => {
    const el = navScrollRef.current;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 2;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
      setNavFade((f) => (f.top === top && f.bottom === bottom ? f : { top, bottom }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [isHydrated, sessionChecked, user.id, user.role, isCollapsed]);

  // Close it when the route changes.
  useEffect(() => { setShowProfileMenu(false); }, [pathname]);

  // Redirect logic in useEffect to prevent rendering side-effects
  useEffect(() => {
    console.log("[LayoutShell useEffect] Run details:", {
      isHydrated,
      sessionChecked,
      pathname,
      userId: user.id,
      userRole: user.role,
      redirectingTo: redirectingTo.current
    });

    if (!isHydrated || !sessionChecked) return;

    if (pathname === "/authentication") {
      if (user.id !== "") {
        const target = `/${user.role}/dashboard`;
        if (redirectingTo.current !== target) {
          redirectingTo.current = target;
          console.log("[LayoutShell useEffect] Redirecting to:", target);
          router.replace(target);
        }
      }
    } else if (pathname !== "/") {
      if (user.id === "") {
        const target = `/authentication?redirectTo=${encodeURIComponent(pathname)}`;
        if (redirectingTo.current !== target) {
          redirectingTo.current = target;
          console.log("[LayoutShell useEffect] Redirecting to login:", target);
          router.replace(target);
        }
      } else {
        const pathRole = pathname.startsWith("/brand")
          ? "brand"
          : pathname.startsWith("/influencer")
            ? "influencer"
            : pathname.startsWith("/admin")
              ? "admin"
              : null;
        if (pathRole && user.role !== "admin" && pathRole !== user.role) {
          const target = `/${user.role}/dashboard`;
          if (redirectingTo.current !== target) {
            redirectingTo.current = target;
            console.log("[LayoutShell useEffect] Role mismatch. Redirecting to:", target);
            router.replace(target);
          }
        }
      }
    }

    // Reset redirectingTo when pathname reaches target
    if (pathname === redirectingTo.current) {
      redirectingTo.current = null;
    }
  }, [isHydrated, sessionChecked, pathname, user.id, user.role, router]);

  // Public pages: render without sidebar/nav
  if (pathname === "/authentication") {
    console.log("[LayoutShell render] Authentication path. sessionChecked:", sessionChecked, "userId:", user.id);
    if (sessionChecked && user.id !== "") {
      return (
        <>
          <div className="fixed inset-0 flex items-center justify-center bg-slate-50 dark:bg-slate-950 z-50">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
          <div style={{ display: "none" }}>{children}</div>
        </>
      );
    }
    return <>{children}</>;
  }

  if (pathname === "/") {
    return <>{children}</>;
  }

  // Show loading spinner until hydrated. Also wait for session check if user is not yet persisted.
  if (!isHydrated || (!sessionChecked && user.id === "")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Not authenticated — redirect to login page
  if (user.id === "") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Role-based access guard on the client side (middleware handles it server-side too)
  const pathRole = pathname.startsWith("/brand")
    ? "brand"
    : pathname.startsWith("/influencer")
      ? "influencer"
      : pathname.startsWith("/admin")
        ? "admin"
        : null;

  if (pathRole && user.role !== "admin" && pathRole !== user.role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <div className={`flex h-screen overflow-hidden ${isAdmin ? "bg-white" : "bg-slate-50"} text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-200`}>

        {/* Background Gradients */}
        {!isAdmin && (
          <>
            <div className="fixed top-0 left-1/4 w-[450px] h-[450px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none z-0"></div>
            <div className="fixed bottom-0 right-1/4 w-[450px] h-[450px] bg-purple-600/5 rounded-full blur-[120px] pointer-events-none z-0"></div>
          </>
        )}

        {/* Sidebar Nav */}
        <aside className={`hidden md:flex ${isCollapsed ? "w-20" : "w-72"} transition-[width] duration-300 border-r border-slate-200/80 dark:border-slate-800/60 bg-white dark:bg-slate-900/35 shrink-0 h-full flex-col z-20`}>
          {/* Brand + collapse */}
          <div className={`flex items-center ${isCollapsed ? "flex-col gap-3 px-3 pt-5 pb-4" : "gap-3 px-5 pt-6 pb-5"}`}>
            <Image
              src="/logo/richyreach-logo.png"
              alt="RichyReach"
              width={40}
              height={40}
              priority
              className="h-10 w-10 shrink-0 object-contain"
            />
            {!isCollapsed && (
              <span className={`flex-1 text-xl font-bold tracking-tight font-serif-brand truncate ${isAdmin ? "text-[#111111]" : "bg-clip-text text-transparent bg-gradient-to-r from-[#3F030B] via-[#7E1523] to-slate-800 dark:from-white dark:to-slate-300"}`}>
                Richy Reach
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <PikaIcon icon={Pika.SidebarMenuIcon} size={20} className={isCollapsed ? "rotate-180" : ""} />
            </button>
          </div>

          <div className="mx-5 border-t border-slate-200/80 dark:border-slate-800/60" />

          {/* Sections */}
          <nav
            ref={navScrollRef}
            className={`flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${isCollapsed ? "px-3" : "px-4"} py-4 space-y-6`}
            style={(() => {
              const mask = `linear-gradient(to bottom, ${navFade.top ? "transparent" : "#000"} 0, #000 ${navFade.top ? "40px" : "0"}, #000 calc(100% - ${navFade.bottom ? "72px" : "0px"}), ${navFade.bottom ? "transparent" : "#000"} 100%)`;
              return { maskImage: mask, WebkitMaskImage: mask };
            })()}
          >
            {sidebarSections.map((group, groupIndex) => (
              <div key={group.title}>
                {isCollapsed ? (
                  groupIndex > 0 && <div className="mx-auto mb-2 h-px w-6 bg-slate-200 dark:bg-slate-800" />
                ) : (
                  <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{group.title}</p>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = isNavActive(pathname, item.href);
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        title={isCollapsed ? item.name : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex items-center ${isCollapsed ? "justify-center h-11" : "gap-3 px-3 h-11"} rounded-2xl border-2 text-[15px] font-medium transition-colors ${isActive
                          ? "border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
                          : "border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100"
                          }`}
                      >
                        <PikaIcon icon={isActive ? item.icon.solid : item.icon.stroke} size={22} className="shrink-0" />
                        {!isCollapsed && <span className="truncate">{item.name}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Primary action */}
          {user.role === "brand" && (
            <div className={isCollapsed ? "px-3 pb-3" : "px-4 pb-4"}>
              <Link
                href="/brand/campaigns/create"
                title={isCollapsed ? "New Campaign" : undefined}
                className={`flex items-center justify-center gap-2 h-12 rounded-2xl bg-primary text-primary-foreground text-[15px] font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors`}
              >
                <PikaIcon icon={Pika.PlusCircleIcon} size={20} className="shrink-0" />
                {!isCollapsed && "New Campaign"}
              </Link>
            </div>
          )}

          {/* Account */}
          <div className={`border-t border-slate-200/80 dark:border-slate-800/60 ${isCollapsed ? "px-3 py-3" : "px-4 pt-4 pb-5"}`}>
            {!isCollapsed && (
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Account</p>
            )}
            <div ref={profileMenuRef} className="relative">
              {showProfileMenu && (
                <div
                  role="menu"
                  className={`absolute bottom-full mb-2 ${isCollapsed ? "left-0 w-56" : "left-0 right-0"} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-50`}
                >
                  {isCollapsed && (
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{user.name || "Account"}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                  )}
                  <Link
                    href={accountHref}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 transition-colors"
                  >
                    <PikaIcon icon={user.role === "admin" ? Pika.FilterHorizontalIcon : Pika.UserCircleIcon} size={18} />
                    {user.role === "admin" ? "Settings" : "Profile"}
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <PikaIcon icon={Pika.LogOutRightIcon} size={18} />
                    Log out
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowProfileMenu((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={showProfileMenu}
                title={isCollapsed ? user.name || "Account" : undefined}
                className={`w-full flex items-center ${isCollapsed ? "justify-center p-1" : "gap-3 px-2 py-2"} rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left`}
              >
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- dicebear SVG avatars
                  <img src={imageUrl(user.avatar, { w: 44, h: 44, dpr: 2 })} alt="" className="h-11 w-11 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 object-cover" />
                ) : (
                  <span className="h-11 w-11 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center text-base font-semibold">
                    {(user.name || user.email || "?").charAt(0).toUpperCase()}
                  </span>
                )}
                {!isCollapsed && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">{user.name || "Account"}</span>
                      <span className="block text-sm text-slate-500 truncate">{user.email}</span>
                    </span>
                    <span className="flex flex-col shrink-0 text-slate-400 -space-y-1.5">
                      <PikaIcon icon={Pika.ChevronUpIcon} size={14} />
                      <PikaIcon icon={Pika.ChevronDownIcon} size={14} />
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>

        {/* Content Shell */}
        <div className="flex-1 flex flex-col min-w-0 z-10 relative h-full">
          {/* Top Navbar */}
          <header className="h-16 shrink-0 border-b border-slate-200/80 dark:border-slate-800/50 bg-white/75 dark:bg-slate-950/60 backdrop-blur-xl px-8 flex items-center justify-between z-30">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {currentNavItems.find((item) => item.href === pathname)?.name}
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              {/* Notification Center */}
              <div className="relative">
                <button
                  onClick={() => {
                    setShowNotif(!showNotif);
                    markNotificationsRead();
                  }}
                  className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-white/60 hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800/80 rounded-xl transition-all relative cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotif && (
                  <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 space-y-3 z-50">
                    <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Alerts feed</span>
                      <span className="text-[10px] text-slate-500 cursor-pointer" onClick={() => setNotifications([])}>Clear</span>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="text-center py-4 text-xs text-slate-500">All caught up!</div>
                    ) : (
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                        {notifications.map(n => (
                          <div key={n.id} className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-150 dark:border-slate-800/40">
                            <div className="flex justify-between">
                              <span className="font-semibold text-indigo-600 dark:text-indigo-300">{n.title}</span>
                              <span className="text-[9px] text-slate-500">{n.time}</span>
                            </div>
                            <p className="text-slate-550 dark:text-slate-400 mt-0.5">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex md:hidden items-center gap-1.5">
                {currentNavItems.filter(item => ['Messaging'].includes(item.name)).map(item => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-white/60 hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800/80 rounded-xl transition-all"
                  >
                    <Icons.Send />
                  </Link>
                ))}
              </div>
            </div>
          </header>

          {/* Page Contents */}
          <main className="flex-1 overflow-y-auto p-2 md:p-8 pb-24 md:pb-8">
            {children}
          </main>
        </div>
        {/* Mobile Bottom Tab Bar */}
        <div className="fixed md:hidden bottom-4 left-4 right-4 z-50">
          <nav className="flex items-center justify-around h-16 px-2 bg-white/60 dark:bg-slate-900/60 backdrop-blur-2xl border border-white/40 dark:border-white/10 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.12)] relative">
            {(() => {
              const filteredItems = user.role === "admin"
                ? currentNavItems.filter(item => ["Dashboard", "Profiles", "Messaging"].includes(item.name))
                : currentNavItems.filter(item => !["Wallet", "Messaging", "Earnings"].includes(item.name));
              const activeIndex = filteredItems.findIndex(item => isNavActive(pathname, item.href));

              return (
                <>
                  {/* Active Indicator Background */}
                  <div
                    className={`absolute h-[85%] top-[7.5%] rounded-full ${isAdmin ? "bg-[#111111]" : "bg-gradient-to-tr from-[#3F030B] to-[#7E1523] dark:from-primary dark:to-primary-foreground"} transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] z-0`}
                    style={{
                      width: `calc((100% - 16px) / ${filteredItems.length} - 8px)`,
                      left: activeIndex >= 0 ? `calc(8px + ((100% - 16px) / ${filteredItems.length}) * ${activeIndex} + 4px)` : '-100%',
                      opacity: activeIndex >= 0 ? 1 : 0
                    }}
                  />

                  {filteredItems.map((item) => {
                    const isActive = isNavActive(pathname, item.href);
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={`relative z-10 flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-bold transition-all duration-300 ${isActive
                          ? "text-white scale-105"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          }`}
                      >
                        <div className={`p-1 transition-transform duration-300 ${isActive ? "-translate-y-1 drop-shadow-md" : "translate-y-1"}`}>
                          <PikaIcon icon={isActive ? item.icon.solid : item.icon.stroke} />
                        </div>
                        <span className={`transition-all duration-300 text-[9px] leading-none whitespace-nowrap truncate w-full text-center px-1 ${isActive ? "opacity-100 translate-y-0 drop-shadow-md" : "opacity-0 translate-y-2 absolute bottom-1"}`}>
                          {item.name}
                        </span>
                      </Link>
                    );
                  })}
                </>
              );
            })()}
          </nav>
        </div>
      </div>
    </>
  );
}
