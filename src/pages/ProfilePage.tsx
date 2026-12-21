import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProfileCard } from '../components/ProfileCard';
import { FoodPreference } from '../types/campus';

export function ProfilePage() {
  const { currentUser, updateProfile, logout } = useApp();
  const navigate = useNavigate();

  const [editForm, setEditForm] = useState({
    name: currentUser?.name || '',
    college: currentUser?.college || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    department: currentUser?.department || '',
    year: currentUser?.year || '',
    hostelBlock: currentUser?.hostelBlock || '',
    roomNumber: currentUser?.roomNumber || '',
    foodPreference: currentUser?.foodPreference as FoodPreference | undefined,
  });

  if (!currentUser) return null;

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(editForm);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Student Profile
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your campus identity &amp; hostel details
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-100 transition dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      <ProfileCard student={currentUser} />

      {/* Edit Profile */}
      <form
        onSubmit={handleProfileSave}
        className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4 dark:border-gray-800 dark:bg-[#1a1a1d]"
      >
        <h2 className="text-base font-extrabold text-gray-900 dark:text-gray-100">
          Edit Profile Details
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Full Name
            </label>
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Enter full name"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              College Name
            </label>
            <input
              type="text"
              value={editForm.college}
              onChange={(e) => setEditForm((p) => ({ ...p, college: e.target.value }))}
              placeholder="Enter college name"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Department
            </label>
            <input
              type="text"
              value={editForm.department}
              onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
              placeholder="Enter department"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Year
            </label>
            <select
              value={editForm.year}
              onChange={(e) => setEditForm((p) => ({ ...p, year: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            >
              <option value="">Select Year</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              College Email
            </label>
            <input
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Enter college email"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Phone Number
            </label>
            <input
              type="tel"
              value={editForm.phone}
              onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Enter phone number"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Hostel Block
            </label>
            <select
              value={editForm.hostelBlock}
              onChange={(e) => setEditForm((p) => ({ ...p, hostelBlock: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            >
              <option value="">Select Hostel Block</option>
              <option value="Hostel A">Hostel A</option>
              <option value="Hostel B">Hostel B</option>
              <option value="Hostel C">Hostel C</option>
              <option value="Day Scholar">Day Scholar</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200">
              Room Number
            </label>
            <input
              type="text"
              value={editForm.roomNumber}
              onChange={(e) => setEditForm((p) => ({ ...p, roomNumber: e.target.value }))}
              placeholder="Enter room number"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-gray-900 dark:text-gray-200">
                Food Preference (Optional)
              </label>
              {editForm.foodPreference && (
                <button
                  type="button"
                  onClick={() => setEditForm((p) => ({ ...p, foodPreference: undefined }))}
                  className="text-[11px] font-semibold text-gray-500 hover:text-swiggy-orange dark:text-gray-400"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Veg', 'Non-Veg'] as const).map((pref) => {
                const active = editForm.foodPreference === pref;
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() =>
                      setEditForm((p) => ({
                        ...p,
                        foodPreference: p.foodPreference === pref ? undefined : pref,
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold transition ${
                      active
                        ? pref === 'Veg'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-gray-300 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        pref === 'Veg' ? 'bg-emerald-600' : 'bg-red-600'
                      }`}
                    />
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-swiggy-orangeHover transition"
        >
          <Save className="h-4 w-4" />
          Save Changes
        </button>
      </form>
    </div>
  );
}
