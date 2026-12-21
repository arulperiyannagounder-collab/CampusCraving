import { Building2, GraduationCap, Mail, Phone, ShieldCheck } from 'lucide-react';
import { StudentRecord } from '../types/campus';

interface ProfileCardProps {
  student: StudentRecord;
}

function renderValue(value?: string) {
  if (!value || !value.trim()) {
    return <span className="font-normal text-gray-400 dark:text-gray-500">Not provided</span>;
  }
  return <span className="font-semibold text-gray-900 dark:text-gray-100">{value}</span>;
}

export function ProfileCard({ student }: ProfileCardProps) {
  const initials = student.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const deptYear = [student.department, student.year].filter((v) => v && v.trim()).join(' • ');
  const hostelRoom = [student.hostelBlock, student.roomNumber]
    .filter((v) => v && v.trim())
    .join(' • ');

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-[#1a1a1d]">
      <div className="h-20 bg-swiggy-orangeLight border-b border-orange-100 dark:border-gray-800 dark:bg-swiggy-orange/15" />
      <div className="px-6 pb-6">
        <div className="-mt-10 flex items-end justify-between">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-swiggy-orangeLight text-2xl font-extrabold text-swiggy-orange shadow-md dark:border-[#1a1a1d] dark:bg-[#27272a]">
            {initials}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Student
          </span>
        </div>

        <div className="mt-3">
          <h2 className="text-xl font-extrabold text-gray-900 dark:text-gray-100">{student.name}</h2>
          <p className="text-sm font-semibold text-swiggy-orange">
            {student.studentId}
            {student.college ? ` • ${student.college}` : ''}
          </p>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-700 dark:bg-[#242428] sm:col-span-2">
            <Building2 className="h-4 w-4 text-swiggy-orange shrink-0" />
            <div>
              <p className="text-gray-500 dark:text-gray-400">College Name</p>
              <p>{renderValue(student.college)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-700 dark:bg-[#242428]">
            <GraduationCap className="h-4 w-4 text-swiggy-orange shrink-0" />
            <div>
              <p className="text-gray-500 dark:text-gray-400">Department &amp; Year</p>
              <p>{renderValue(deptYear)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-700 dark:bg-[#242428]">
            <Building2 className="h-4 w-4 text-swiggy-orange shrink-0" />
            <div>
              <p className="text-gray-500 dark:text-gray-400">Hostel &amp; Room</p>
              <p>{renderValue(hostelRoom)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-700 dark:bg-[#242428]">
            <Mail className="h-4 w-4 text-swiggy-orange shrink-0" />
            <div className="min-w-0">
              <p className="text-gray-500 dark:text-gray-400">College Email</p>
              <p className="truncate">{renderValue(student.email)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-700 dark:bg-[#242428]">
            <Phone className="h-4 w-4 text-swiggy-orange shrink-0" />
            <div>
              <p className="text-gray-500 dark:text-gray-400">Phone Number</p>
              <p>{renderValue(student.phone)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
