import React from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  Compass,
  Grid,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  Play,
  Power,
  Settings,
  Train,
  UserCheck,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../assets/media';
import type { AppScreen, DutyAssignment, EmployeeProfile } from '../types/railway';

interface MainMenuProps {
  employee: EmployeeProfile | null;
  activeDuty: DutyAssignment | null;
  onNavigate: (screen: AppScreen) => void;
  onNewGame: () => void;
  onContinueGame: () => void;
  onExitSession: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  employee,
  activeDuty,
  onNavigate,
  onNewGame,
  onContinueGame,
  onExitSession,
}) => {
  const menuTiles: {
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      label: 'Employee Login',
      subtitle: employee ? `Signed in as ${employee.employeeId}` : 'Authenticate or register TTE ID',
      icon: <LogIn className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate('LOGIN'),
    },
    {
      label: 'Duty Dashboard',
      subtitle: 'Today’s duty, sign-on, attendance & alerts',
      icon: <LayoutDashboard className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate(employee ? 'DASHBOARD' : 'LOGIN'),
    },
    {
      label: 'Train Database',
      subtitle: 'Search all Indian Railways routes & import data',
      icon: <Train className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate('TRAIN_DATABASE'),
    },
    {
      label: 'Seat & Booking Management',
      subtitle: 'Interactive coach seat map & reservation charts',
      icon: <Grid className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate(employee ? 'SEAT_BOOKING' : 'LOGIN'),
    },
    {
      label: 'Duty Roster',
      subtitle: 'Assigned trains, timings & completed diaries',
      icon: <CalendarClock className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate(employee ? 'DUTY_ROSTER' : 'LOGIN'),
    },
    {
      label: 'Employee Profile',
      subtitle: 'Service record, division & password security',
      icon: <UserCheck className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate(employee ? 'PROFILE' : 'LOGIN'),
    },
    {
      label: 'Career',
      subtitle: 'Promotions, simulated pay, leaves & awards',
      icon: <Award className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate(employee ? 'CAREER' : 'LOGIN'),
    },
    {
      label: 'Settings',
      subtitle: 'Audio levels, Full HD quality & touch controls',
      icon: <Settings className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate('SETTINGS'),
    },
    {
      label: 'Help',
      subtitle: 'TTE inspection manual, shortcuts & rules',
      icon: <HelpCircle className="w-4 h-4 text-amber-400" />,
      onClick: () => onNavigate('HELP'),
    },
    {
      label: 'Exit',
      subtitle: 'Lock terminal & end current lobby session',
      icon: <Power className="w-4 h-4 text-rose-400" />,
      onClick: onExitSession,
    },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col">
      {/* Photorealistic Indian Railway Junction Backdrop */}
      <div className="absolute inset-0 z-0">
        <img
          src={MEDIA_ASSETS.stationHero}
          alt="Indian Railways junction platform with LHB Rajdhani Express at golden hour"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-slate-950/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/70" />
      </div>

      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header className="relative z-10 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 border-b border-white/10 bg-slate-950/50 backdrop-blur-md">
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Indian Railways TTE Simulator
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            onClick={() => onNavigate(employee ? 'DASHBOARD' : 'LOGIN')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dashboard
          </button>
          <button
            onClick={() => onNavigate('TRAIN_DATABASE')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Train Database
          </button>
          <button
            onClick={() => onNavigate(employee ? 'SEAT_BOOKING' : 'LOGIN')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Seat &amp; Booking
          </button>
          <button
            onClick={() => onNavigate('SETTINGS')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Settings
          </button>
          <button
            onClick={() => onNavigate('HELP')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Help
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={employee ? onContinueGame : () => onNavigate('LOGIN')}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeDuty?.status === 'ON_DUTY'
              ? 'Resume Duty'
              : employee
              ? 'Open Crew Lobby'
              : 'Employee Login'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 lg:px-12 py-10 lg:py-14 flex flex-col justify-center gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90 font-mono">
              <span>Full HD 2D Operations</span>
              <span aria-hidden="true">·</span>
              <span>Simulated CRIS HHT Charts</span>
              <span aria-hidden="true">·</span>
              <span>Desktop &amp; Mobile</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              Command the Coach. Serve Every Journey.
            </h1>

            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Step into the crisp black coat of an Indian Railways Travelling Ticket Examiner. Report to the Crew Lobby, sign on with your HHT terminal, inspect reservations across Rajdhani, Shatabdi, Vande Bharat, and Sleeper coaches, allot vacant berths, and guide passengers from origin to terminus.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onNewGame}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-red-700 hover:bg-red-600 text-white font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-red-950/50"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>New Game</span>
              </button>

              <button
                onClick={onContinueGame}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <Compass className="w-4 h-4" />
                <span>
                  {activeDuty?.status === 'ON_DUTY'
                    ? `Continue Duty (${activeDuty.trainNumber})`
                    : 'Continue Game'}
                </span>
              </button>
            </div>

            {/* Active Session Summary Strip */}
            {employee && (
              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <div>
                  <span className="text-slate-400">Officer: </span>
                  <span className="font-semibold text-white">{employee.name}</span>
                </div>
                <div>
                  <span className="text-slate-400">ID: </span>
                  <span className="font-mono text-amber-300">{employee.employeeId}</span>
                </div>
                <div>
                  <span className="text-slate-400">Rank: </span>
                  <span className="text-white">{employee.designation}</span>
                </div>
                <div>
                  <span className="text-slate-400">Zone: </span>
                  <span className="text-white">{employee.zone}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Navigation Grid (All 10 Secondary Menu Modules) */}
          <div className="lg:col-span-6 bg-slate-900/80 backdrop-blur-md border border-white/15 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>TTE Operations Directory</span>
              </div>
              <span className="text-xs font-mono text-slate-400">12 Modules Active</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {menuTiles.map((tile) => (
                <button
                  key={tile.label}
                  onClick={tile.onClick}
                  className="group text-left p-3.5 rounded-lg bg-slate-950/60 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/50 transition-all cursor-pointer flex items-start gap-3 min-h-[56px]"
                >
                  <div className="mt-0.5 shrink-0">{tile.icon}</div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                      {tile.label}
                    </div>
                    <div className="text-xs text-slate-400 line-clamp-1 mt-0.5">{tile.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
