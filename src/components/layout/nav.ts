import { BookOpen, House, Bot, Dumbbell, LayoutDashboard, LineChart, Settings, Trophy, User, UtensilsCrossed, type LucideIcon } from 'lucide-react';

export interface NavItem { to: string; label: string; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/exercises', label: 'Exercises', icon: BookOpen },
  { to: '/nutrition', label: 'Nutrition', icon: UtensilsCrossed },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/challenges', label: 'Challenges', icon: Trophy },
  { to: '/coach', label: 'Coach', icon: Bot },
];

export const ACCOUNT_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: House },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const MOBILE_PRIMARY = ['/dashboard', '/workouts', '/nutrition', '/progress'];
