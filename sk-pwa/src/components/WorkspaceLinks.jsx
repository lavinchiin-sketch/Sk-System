import React from 'react';
import { Send, BookOpen, LayoutDashboard, CalendarDays, MapPin, Megaphone, GraduationCap, Files, FolderOpen, Bell, UserRound, Users, Contact, Wallet, ClipboardList, ChartColumn, Settings } from 'lucide-react';

const icons = { deliveries:Send, guide:BookOpen, dashboard: LayoutDashboard, events: CalendarDays, location: MapPin, announcements: Megaphone, scholarships: GraduationCap, documents: Files, records: FolderOpen, notifications: Bell, profile: UserRound, youth: Users, officials: Contact, budget: Wallet, projects: ClipboardList, reports: ChartColumn, settings: Settings };

export function PageIcon({ page }) {
  const Icon = icons[page] || FolderOpen;
  return <Icon size={18} strokeWidth={1.7} aria-hidden="true" />;
}

export default function WorkspaceLinks({ links, navigate }) {
  return <nav className="workspace-links" aria-label="Quick links">{links.map(([page, label, options]) =>
    <button key={page} onClick={() => navigate(page, options)}><span><PageIcon page={page} /></span>{label}</button>
  )}</nav>;
}
