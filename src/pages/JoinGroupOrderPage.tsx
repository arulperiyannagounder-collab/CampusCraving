import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MapPin, ShieldCheck, Users, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CAMPUS_BATCHES } from '../data/batches';

export function JoinGroupOrderPage() {
  const { groupId = '' } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { currentUser, getGroupInviteById, joinGroupByInvite, selectedBatchId } = useApp();
  const [studentUid, setStudentUid] = useState(currentUser?.studentId || '');
  const [uidError, setUidError] = useState('');
  const [joining, setJoining] = useState(false);

  const invite = getGroupInviteById(groupId);
  const fallbackBatch =
    CAMPUS_BATCHES.find((b) => b.batchId === selectedBatchId) || CAMPUS_BATCHES[0];

  const coordinatorDisplay = invite
    ? `${invite.coordinatorName} • ${invite.coordinatorStudentId}`
    : `Group Coordinator • ${groupId}`;
  const batchDisplay = invite
    ? `${invite.batchLabel} — ${invite.dropPointName}`
    : `${fallbackBatch.label} — ${fallbackBatch.dropPointName}`;
  const collegeDisplay = invite?.college || 'Campus';

  const handleJoin = async () => {
    setUidError('');
    if (!studentUid.trim()) {
      setUidError('Please enter and confirm your registered Student ID (UID).');
      return;
    }
    setJoining(true);
    const res = await joinGroupByInvite(groupId, studentUid.trim());
    setJoining(false);
    if (!res.ok) {
      setUidError(res.message);
      return;
    }
    navigate('/group-order');
  };

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg items-center justify-center py-8">
      <div className="w-full rounded-3xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-[#1a1a1d] sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15">
          <Users className="h-7 w-7" />
        </div>

        <div className="mt-4 text-center">
          <span className="inline-block rounded-full bg-gray-100 px-3 py-0.5 text-[11px] font-bold tracking-wider text-gray-700 dark:bg-white/10 dark:text-gray-300">
            INVITE CODE: {groupId}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            You&apos;re invited to a Group Order!
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Verify your Student ID below to join and confirm your spot in this squad order.
          </p>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-xs dark:border-gray-800 dark:bg-white/5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-500 dark:text-gray-400">Coordinator</span>
            <span className="font-extrabold text-gray-900 dark:text-gray-100">
              {coordinatorDisplay}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 border-t border-gray-200 pt-2.5 dark:border-gray-800">
            <span className="flex items-center gap-1 font-semibold text-gray-500 dark:text-gray-400 shrink-0">
              <MapPin className="h-3.5 w-3.5 text-swiggy-orange" />
              Drop Batch
            </span>
            <span className="text-right font-bold text-gray-900 dark:text-gray-100">
              {batchDisplay}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-gray-200 pt-2.5 dark:border-gray-800">
            <span className="font-semibold text-gray-500 dark:text-gray-400">College</span>
            <span className="font-bold text-gray-900 dark:text-gray-100">{collegeDisplay}</span>
          </div>
        </div>

        {/* UID / Student ID Verification */}
        <div className="mt-5">
          <label
            htmlFor="join-student-uid"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-gray-200"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-swiggy-orange" />
            Confirm Your Student ID (UID) <span className="text-red-500">*</span>
          </label>
          <input
            id="join-student-uid"
            type="text"
            value={studentUid}
            onChange={(e) => {
              setStudentUid(e.target.value.toUpperCase());
              setUidError('');
            }}
            placeholder="e.g. STU101 or 24AD110"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-bold uppercase text-gray-900 placeholder:normal-case placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
          />
          {uidError && (
            <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{uidError}</span>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={joining}
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white py-3 text-xs font-bold text-gray-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:opacity-60 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200"
          >
            <XCircle className="h-4 w-4" />
            No, Decline
          </button>

          <button
            type="button"
            disabled={joining}
            onClick={handleJoin}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-swiggy-orange py-3 text-xs font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:opacity-60"
          >
            {joining ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Yes, Join &amp; Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
