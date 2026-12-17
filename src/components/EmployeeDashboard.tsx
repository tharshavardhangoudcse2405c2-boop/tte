import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Grid,
  LogOut,
  Play,
  Train,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AppScreen,
  DutyAssignment,
  EmployeeProfile,
  LeaveRecord,
} from '../types/railway';

interface EmployeeDashboardProps {
  employee: EmployeeProfile;
  duties: DutyAssignment[];
  activeDuty: DutyAssignment | null;
  initialTab?: DashboardTab;
  onNavigate: (screen: AppScreen) => void;
  onStartSignOn: (duty: DutyAssignment) => void;
  onContinueActiveDuty: () => void;
  onStartSignOff: () => void;
  onApplyLeave: (leave: LeaveRecord) => void;
  onMarkNotificationsRead: () => void;
  onLogout: () => void;
}

type DashboardTab =
  | 'OVERVIEW'
  | 'ATTENDANCE'
  | 'REPORTS'
  | 'SALARY_LEAVE'
  | 'CAREER'
  | 'NOTIFICATIONS';

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  employee,
  duties,
  activeDuty,
  initialTab = 'OVERVIEW',
  onNavigate,
  onStartSignOn,
  onContinueActiveDuty,
  onStartSignOff,
  onApplyLeave,
  onMarkNotificationsRead,
  onLogout,
}) => {
  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [leaveType, setLeaveType] = useState<LeaveRecord['type']>('CL');
  const [leaveDays, setLeaveDays] = useState(1);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveMsg, setLeaveMsg] = useState<string | null>(null);

  const upcomingDuties = duties.filter((d) => d.status === 'ASSIGNED');
  const completedDuties = duties.filter((d) => d.status === 'COMPLETED');
  const nextAssigned = upcomingDuties[0] || null;
  const unreadCount = employee.notifications.filter((n) => !n.read).length;

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    onApplyLeave({
      id: `lv-${Date.now()}`,
      type: leaveType,
      startDate: today,
      endDate: today,
      days: leaveDays,
      reason: leaveReason.trim(),
      status: 'Approved',
    });
    setLeaveReason('');
    setLeaveMsg('Simulated leave request approved and recorded.');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onNavigate('MAIN_MENU')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              TTE Crew Lobby Dashboard
            </h1>
            <p className="text-xs text-slate-500">
              {employee.zone} · {employee.division} · Status:{' '}
              <span
                className={`font-semibold ${
                  activeDuty ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {activeDuty ? 'ON DUTY' : 'OFF DUTY'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('SEAT_BOOKING')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Seat &amp; Booking</span>
          </button>
          <button
            onClick={() => onNavigate('TRAIN_DATABASE')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Train className="w-3.5 h-3.5" />
            <span>Train Database</span>
          </button>
          <button
            onClick={() => onNavigate('PROFILE')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile</span>
          </button>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Sub-navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-6 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-6">
          {(
            [
              ['OVERVIEW', 'Today & Duty Status'],
              ['ATTENDANCE', 'Attendance History'],
              ['REPORTS', `Duty Reports (${completedDuties.length})`],
              ['SALARY_LEAVE', 'Salary & Leave (Sim)'],
              ['CAREER', 'Career Progression'],
              ['NOTIFICATIONS', `Notifications (${unreadCount})`],
            ] as [DashboardTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setTab(id);
                if (id === 'NOTIFICATIONS') onMarkNotificationsRead();
              }}
              className={`py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id
                  ? 'border-red-700 text-red-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {tab === 'OVERVIEW' && (
          <div className="space-y-6">
            {/* Employee Summary + Active/Next Duty Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Officer Card */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-start gap-4">
                  <img
                    src={employee.photoUrl}
                    alt={employee.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-semibold text-red-700">
                      {employee.employeeId}
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                      {employee.name}
                    </h2>
                    <div className="text-xs text-slate-600">{employee.designation}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{employee.division}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 mt-4 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Completed Duties</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {employee.completedDutiesCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Service XP / Level</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {employee.experienceXp} XP · L{employee.level}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Passengers Checked</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {employee.totalPassengersChecked}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Duty Rating</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {employee.averageRating.toFixed(1)} / 5.0
                    </div>
                  </div>
                </div>
              </div>

              {/* Today's Assigned / Active Duty Card */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                {activeDuty ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="text-xs font-mono font-bold text-emerald-700">
                          ACTIVE DUTY IN PROGRESS · SIGNED ON AT {activeDuty.signOnTime}
                        </div>
                        <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                          {activeDuty.trainNumber} · {activeDuty.trainName}
                        </h2>
                        <p className="text-xs text-slate-600 mt-1">
                          Route: {activeDuty.startingStationName} ({activeDuty.startingStationCode}) →{' '}
                          {activeDuty.endingStationName} ({activeDuty.endingStationCode}) · Coaches:{' '}
                          <span className="font-mono font-semibold">
                            {activeDuty.coachesAssigned.join(', ')}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs">
                      <div>
                        <div className="text-slate-500">Checked</div>
                        <div className="font-mono text-lg font-bold text-slate-900">
                          {activeDuty.passengersChecked}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Irregularities</div>
                        <div className="font-mono text-lg font-bold text-slate-900">
                          {activeDuty.irregularitiesFound}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">EFT Collected (Sim)</div>
                        <div className="font-mono text-lg font-bold text-slate-900">
                          ₹{activeDuty.penaltyCollected}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Complaints Resolved</div>
                        <div className="font-mono text-lg font-bold text-slate-900">
                          {activeDuty.complaintsResolved}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        onClick={onContinueActiveDuty}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Resume Coach Duty</span>
                      </button>
                      <button
                        onClick={() => onNavigate('SEAT_BOOKING')}
                        className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        Open Seat &amp; Booking Chart
                      </button>
                      <button
                        onClick={onStartSignOff}
                        className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        Sign Off Duty
                      </button>
                    </div>
                  </>
                ) : nextAssigned ? (
                  <>
                    <div className="pb-4 border-b border-slate-200">
                      <div className="text-xs font-mono font-bold text-amber-700">
                        TODAY&apos;S ASSIGNED DUTY · STATUS: READY FOR SIGN-ON
                      </div>
                      <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                        {nextAssigned.trainNumber} · {nextAssigned.trainName}
                      </h2>
                      <p className="text-xs text-slate-600 mt-1">
                        {nextAssigned.category} · {nextAssigned.zone}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs">
                      <div>
                        <div className="text-slate-500">Reporting Station</div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {nextAssigned.reportingStationName} ({nextAssigned.reportingStationCode})
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Reporting / Dep Time</div>
                        <div className="font-mono font-semibold text-slate-900 mt-0.5">
                          {nextAssigned.reportingTime} / {nextAssigned.departureTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Duty Sector</div>
                        <div className="font-mono font-semibold text-slate-900 mt-0.5">
                          {nextAssigned.startingStationCode} → {nextAssigned.endingStationCode}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Coaches Assigned</div>
                        <div className="font-mono font-semibold text-slate-900 mt-0.5">
                          {nextAssigned.coachesAssigned.join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        onClick={() => onStartSignOn(nextAssigned)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Proceed to Duty Sign-On</span>
                      </button>
                      <button
                        onClick={() => onNavigate('DUTY_ROSTER')}
                        className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        View Full Roster ({upcomingDuties.length})
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-slate-600">
                      No pending duty currently rostered. Pick any Indian Railways train from the Train Database to schedule your next duty.
                    </p>
                    <button
                      onClick={() => onNavigate('TRAIN_DATABASE')}
                      className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Browse Train Database
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Upcoming Roster Quick Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Upcoming Duty Roster ({upcomingDuties.length})
                </h3>
                <button
                  onClick={() => onNavigate('DUTY_ROSTER')}
                  className="text-xs font-semibold text-red-700 hover:text-red-800 cursor-pointer"
                >
                  Manage Duty Roster →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {upcomingDuties.slice(0, 3).map((d) => (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="font-mono text-xs font-bold text-red-700">
                        {d.trainNumber} · {d.reportingTime}
                      </div>
                      <div className="font-semibold text-sm text-slate-900 mt-0.5 truncate">
                        {d.trainName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {d.startingStationCode} → {d.endingStationCode} · Coaches:{' '}
                        {d.coachesAssigned.slice(0, 3).join(', ')}
                      </div>
                    </div>
                    <button
                      disabled={Boolean(activeDuty)}
                      onClick={() => onStartSignOn(d)}
                      className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {activeDuty ? 'Finish Active Duty First' : 'Sign On This Duty'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'ATTENDANCE' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Crew Attendance Muster Roll
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {employee.attendanceHistory.length} Entries
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Train</th>
                    <th className="py-3 px-4 font-semibold">Reporting Stn</th>
                    <th className="py-3 px-4 font-semibold">Sign-On</th>
                    <th className="py-3 px-4 font-semibold">Sign-Off</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employee.attendanceHistory.map((att) => (
                    <tr key={att.id}>
                      <td className="py-3 px-4 font-mono">{att.date}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold">{att.trainNumber}</span> ·{' '}
                        {att.trainName}
                      </td>
                      <td className="py-3 px-4 font-mono">{att.reportingStation}</td>
                      <td className="py-3 px-4 font-mono">{att.signOnTime}</td>
                      <td className="py-3 px-4 font-mono">{att.signOffTime || 'Active'}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">{att.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'REPORTS' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
              <ClipboardList className="w-4 h-4 text-slate-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Completed Duty Completion Reports
              </h2>
            </div>
            {completedDuties.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No completed duties yet. Sign on and complete a train journey to generate your first duty report.
              </p>
            ) : (
              <div className="space-y-3">
                {completedDuties.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-900">
                        {rep.trainNumber} · {rep.trainName}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Sign-On: {rep.signOnTime} · Sign-Off: {rep.signOffTime} · Sector:{' '}
                        {rep.startingStationCode} → {rep.endingStationCode}
                      </div>
                      {rep.diaryNotes && (
                        <div className="text-xs text-slate-500 mt-1">Diary: {rep.diaryNotes}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-5 text-xs font-mono">
                      <span>Checked: {rep.passengersChecked}</span>
                      <span>Irreg: {rep.irregularitiesFound}</span>
                      <span>EFT: ₹{rep.penaltyCollected}</span>
                      <span className="font-bold text-emerald-700">
                        Rating: {(rep.dutyRating || 4.5).toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'SALARY_LEAVE' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
                <Wallet className="w-4 h-4 text-slate-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Simulated Pay &amp; Running Allowance
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Note: Values below represent simulated game career progression mechanics and do not reflect official railway payroll rules.
              </p>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Simulated Basic Pay ({employee.designation})</span>
                  <span className="font-mono font-bold">₹{employee.baseSalarySimulated.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Kilometre / Running Allowance Earned</span>
                  <span className="font-mono font-bold text-emerald-700">
                    +₹{employee.runningAllowanceSimulated.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2 font-bold text-slate-900">
                  <span>Total Simulated Monthly Credit</span>
                  <span className="font-mono">
                    ₹{(employee.baseSalarySimulated + employee.runningAllowanceSimulated).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Leave &amp; Rest Balance (Simulated)
              </h2>
              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Casual Leave</div>
                  <div className="font-mono text-lg font-bold mt-1">{employee.casualLeaveBalance}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">LAP Balance</div>
                  <div className="font-mono text-lg font-bold mt-1">{employee.earnedLeaveBalance}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Rest Days</div>
                  <div className="font-mono text-lg font-bold mt-1">{employee.restDaysEarned}</div>
                </div>
              </div>

              <form onSubmit={handleLeaveSubmit} className="space-y-3 pt-2 border-t border-slate-200">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveRecord['type'])}
                    className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="CL">Casual Leave (CL)</option>
                    <option value="LAP">Leave on Avg Pay (LAP)</option>
                    <option value="REST">Headquarter Rest</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={leaveDays}
                    onChange={(e) => setLeaveDays(Number(e.target.value))}
                    className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Reason for simulated leave/rest..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                />
                {leaveMsg && <div className="text-xs text-emerald-700 font-medium">{leaveMsg}</div>}
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Submit Leave Request
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'CAREER' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Career Progression &amp; Achievements (Simulated Mechanics)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3 text-xs">
                <div className="font-semibold text-slate-700">Promotion Ladder</div>
                {[
                  { rank: 'Probationary TTE', xp: 0 },
                  { rank: 'Travelling Ticket Examiner', xp: 300 },
                  { rank: 'Senior TTE', xp: 800 },
                  { rank: 'Head TTE', xp: 1600 },
                  { rank: 'Chief Ticket Inspector', xp: 3000 },
                ].map((tier) => {
                  const unlocked = employee.experienceXp >= tier.xp;
                  return (
                    <div
                      key={tier.rank}
                      className={`p-3 rounded-lg border flex items-center justify-between ${
                        unlocked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <span className="font-semibold">{tier.rank}</span>
                      <span className="font-mono">{tier.xp} XP</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 text-xs">
                <div className="font-semibold text-slate-700">
                  Unlocked Achievements ({employee.achievements.length})
                </div>
                <div className="space-y-2">
                  {employee.achievements.map((ach) => (
                    <div
                      key={ach}
                      className="p-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-950 font-semibold"
                    >
                      {ach}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'NOTIFICATIONS' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
              <Bell className="w-4 h-4 text-slate-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Crew Lobby &amp; Control Notifications
              </h2>
            </div>
            {employee.notifications.map((n) => (
              <div key={n.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{n.title}</span>
                  <span className="font-mono text-slate-500">{n.category}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
