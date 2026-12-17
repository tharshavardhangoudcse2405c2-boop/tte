import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ClipboardCheck, FileText, Train } from 'lucide-react';
import type { DutyAssignment, EmployeeProfile, JourneySimulationState } from '../types/railway';

interface DutySignOnViewProps {
  employee: EmployeeProfile;
  duty: DutyAssignment;
  hasActiveDutyOverlap: boolean;
  onConfirmSignOn: (duty: DutyAssignment) => void;
  onCancel: () => void;
}

export const DutySignOnView: React.FC<DutySignOnViewProps> = ({
  employee,
  duty,
  hasActiveDutyOverlap,
  onConfirmSignOn,
  onCancel,
}) => {
  const [attendanceConfirmed, setAttendanceConfirmed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-amber-300">TTE CREW LOBBY · SIGN-ON PROTOCOL</div>
            <h1 className="font-display text-xl font-bold mt-0.5">
              Duty Sign-On Confirmation
            </h1>
          </div>
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {hasActiveDutyOverlap && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-semibold">
              Overlapping Duty Prevented: You already have an active ON DUTY assignment. Complete Sign-Off before starting another train.
            </div>
          )}

          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Reporting Officer</div>
              <div className="font-semibold text-sm text-slate-900">
                {employee.name} ({employee.employeeId}) · {employee.designation}
              </div>
            </div>
            <Train className="w-6 h-6 text-red-700" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Assigned Train</div>
              <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                {duty.trainNumber} · {duty.trainName}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Reporting Station &amp; Time</div>
              <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                {duty.reportingStationName} ({duty.reportingStationCode}) · {duty.reportingTime}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Journey Sector</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5">
                {duty.startingStationName} ({duty.startingStationCode}) → {duty.endingStationName} ({duty.endingStationCode})
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Assigned Coaches</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5">
                {duty.coachesAssigned.join(', ')}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
            <div className="font-bold">Duty Instructions:</div>
            <p className="leading-relaxed">{duty.instructions}</p>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={attendanceConfirmed}
              onChange={(e) => setAttendanceConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-slate-900"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              I confirm physical attendance at {duty.reportingStationCode} Crew Lobby, proper TTE uniform &amp; badge, and HHT reservation chart synchronization.
            </span>
          </label>

          <button
            disabled={!attendanceConfirmed || hasActiveDutyOverlap}
            onClick={() => onConfirmSignOn(duty)}
            className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Sign On &amp; Board Train ({duty.trainNumber})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DutySignOffViewProps {
  employee: EmployeeProfile;
  duty: DutyAssignment;
  journey: JourneySimulationState;
  totalStops: number;
  onConfirmSignOff: (notes: string, vacantReportedCount: number) => void;
  onCancel: () => void;
}

export const DutySignOffView: React.FC<DutySignOffViewProps> = ({
  employee,
  duty,
  journey,
  totalStops,
  onConfirmSignOff,
  onCancel,
}) => {
  const [notes, setNotes] = useState(
    'All assigned coaches inspected. Vacant berths and RAC allotments logged in simulated HHT.'
  );

  const vacantCount = journey.passengers.filter((p) => p.reservationStatus === 'Cancelled').length + 12;
  const journeyCompletionPct = Math.round(
    (journey.currentStopIndex / Math.max(1, totalStops - 1)) * 100
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-amber-300">TTE CREW LOBBY · SIGN-OFF SUMMARY</div>
            <h1 className="font-display text-xl font-bold mt-0.5">
              Duty Completion &amp; Sign-Off Report
            </h1>
          </div>
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Duty</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <div className="font-mono text-xs text-slate-500">
                {employee.name} ({employee.employeeId}) · Signed On {duty.signOnTime}
              </div>
              <div className="font-display text-lg font-bold text-slate-900 mt-0.5">
                {duty.trainNumber} · {duty.trainName}
              </div>
            </div>
            <FileText className="w-6 h-6 text-slate-500" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Passengers Checked</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                {duty.passengersChecked}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Ticket Irregularities</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                {duty.irregularitiesFound}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Simulated EFT Penalties</div>
              <div className="font-mono text-xl font-bold text-emerald-700 mt-0.5">
                ₹{duty.penaltyCollected}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Vacant Berths Reported</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                {vacantCount}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Complaints Resolved</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                {duty.complaintsResolved}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Journey Completion</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                {journeyCompletionPct}%
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              TTE Duty Diary Remarks
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <button
            onClick={() => onConfirmSignOff(notes, vacantCount)}
            className="w-full py-3 px-4 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Submit Duty Report &amp; Sign Off (Set OFF DUTY)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
