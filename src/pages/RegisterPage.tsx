import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Bike, Car, Check, Eye, EyeOff, Loader2, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AUTH_ERRORS,
  isAllowedCollegeDomain,
  isValidEmailFormat,
} from '../services/authService';
import { FoodPreference } from '../types/campus';
import { AuthBackdrop } from '../components/AuthBackdrop';

const VEHICLE_MODES = ['Bike', 'Car'] as const;

export function RegisterPage() {
  const { register, registerDeliveryPartner } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialRole = searchParams.get('role') === 'delivery' ? 'delivery' : 'student';
  const [roleTab, setRoleTab] = useState<'student' | 'delivery'>(initialRole);

  useEffect(() => {
    const paramRole = searchParams.get('role');
    if (paramRole === 'delivery') setRoleTab('delivery');
    else if (paramRole === 'student') setRoleTab('student');
  }, [searchParams]);

  const [form, setForm] = useState({
    name: '',
    studentId: '',
    email: '',
    phone: '',
    college: '',
    department: '',
    year: '',
    hostelBlock: '',
    roomNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [foodPreference, setFoodPreference] = useState<FoodPreference | undefined>(undefined);
  const [vehicleType, setVehicleType] = useState<'' | 'Bike' | 'Car'>('');
  const [successOverlay, setSuccessOverlay] = useState<{
    role: 'student' | 'delivery';
    vehicle?: 'Bike' | 'Car';
  } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleRoleSwitch = (nextRole: 'student' | 'delivery') => {
    setRoleTab(nextRole);
    setError('');
    setFieldErrors({});
    if (nextRole === 'delivery') {
      setSearchParams({ role: 'delivery' });
    } else {
      setSearchParams({});
    }
  };

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleFoodPreference = (pref: FoodPreference) => {
    setFoodPreference((prev) => (prev === pref ? undefined : pref));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setFieldErrors({});

    const missing: Record<string, string> = {};
    if (!form.name.trim()) missing.name = AUTH_ERRORS.EMPTY_FIELDS;
    if (roleTab === 'student' && !form.college.trim()) missing.college = AUTH_ERRORS.EMPTY_FIELDS;
    if (!form.studentId.trim()) missing.studentId = AUTH_ERRORS.EMPTY_FIELDS;
    if (!form.email.trim()) missing.email = AUTH_ERRORS.EMPTY_FIELDS;
    if (!form.phone.trim()) missing.phone = AUTH_ERRORS.EMPTY_FIELDS;
    if (!form.password.trim()) missing.password = AUTH_ERRORS.EMPTY_FIELDS;
    if (!form.confirmPassword.trim()) missing.confirmPassword = AUTH_ERRORS.EMPTY_FIELDS;

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setError(AUTH_ERRORS.EMPTY_FIELDS);
      return;
    }

    if (!isValidEmailFormat(form.email)) {
      setFieldErrors({ email: AUTH_ERRORS.INVALID_EMAIL });
      setError(AUTH_ERRORS.INVALID_EMAIL);
      return;
    }

    if (roleTab === 'student' && !isAllowedCollegeDomain(form.email)) {
      const domainErr = 'Please use an approved college email domain (e.g. @domain.com).';
      setFieldErrors({ email: domainErr });
      setError(domainErr);
      return;
    }

    if (form.phone.replace(/\D/g, '').length < 10) {
      const phoneErr = 'Please enter a valid 10-digit phone number.';
      setFieldErrors({ phone: phoneErr });
      setError(phoneErr);
      return;
    }

    if (form.password.length < 6) {
      const pwdErr = 'Password must be at least 6 characters long.';
      setFieldErrors({ password: pwdErr });
      setError(pwdErr);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: AUTH_ERRORS.PASSWORD_MISMATCH });
      setError(AUTH_ERRORS.PASSWORD_MISMATCH);
      return;
    }

    if (roleTab === 'delivery' && !vehicleType) {
      const vehicleErr = 'Please select a delivery mode (Bike or Car).';
      setFieldErrors({ vehicleType: vehicleErr });
      setError(vehicleErr);
      return;
    }

    setLoading(true);
    try {
      if (roleTab === 'delivery') {
        const chosenVehicle = vehicleType as 'Bike' | 'Car';
        const res = await registerDeliveryPartner(
          {
            name: form.name,
            partnerId: form.studentId,
            email: form.email,
            phone: form.phone,
            password: form.password,
            vehicleType: chosenVehicle,
          },
          1500
        );
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setSuccessOverlay({ role: 'delivery', vehicle: chosenVehicle });
        setTimeout(() => {
          navigate('/delivery');
        }, 1500);
        return;
      }

      const res = await register(
        {
          ...form,
          foodPreference,
        },
        1500
      );
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSuccessOverlay({ role: 'student' });
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch {
      setError(AUTH_ERRORS.GENERIC);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackdrop>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/70 bg-white/90 p-6 shadow-2xl backdrop-blur-md dark:border-gray-800/80 dark:bg-[#1a1a1d]/90 sm:p-10"
      >
        <AnimatePresence>
          {successOverlay && (
            <motion.div
              key="register-success-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/95 p-6 text-center backdrop-blur-sm dark:bg-[#1a1a1d]/95"
            >
              {successOverlay.role === 'delivery' ? (
                <>
                  <div className="relative mb-5 h-14 w-56 overflow-hidden">
                    <div className="absolute bottom-2 left-0 right-0 h-0.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <motion.div
                      initial={{ x: -36, opacity: 0 }}
                      animate={{ x: 224, opacity: [0, 1, 1, 0] }}
                      transition={{ duration: 1.05, ease: 'easeInOut' }}
                      className="absolute bottom-3 left-0 text-swiggy-orange"
                    >
                      {successOverlay.vehicle === 'Car' ? (
                        <Car className="h-9 w-9" />
                      ) : (
                        <Bike className="h-9 w-9" />
                      )}
                    </motion.div>
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.45, type: 'spring', stiffness: 260, damping: 18 }}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md"
                  >
                    <Check className="h-7 w-7 stroke-[2.5]" />
                  </motion.div>
                  <h2 className="mt-4 text-2xl font-extrabold text-gray-900 dark:text-gray-100">
                    Partner Account Created!
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Opening your delivery dashboard...
                  </p>
                </>
              ) : (
                <>
                  <div className="relative mb-5 h-16 w-48 overflow-hidden">
                    <div className="absolute bottom-2 left-0 right-0 h-0.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <motion.div
                      initial={{ x: 12, y: -6, opacity: 0, scale: 0.9 }}
                      animate={{ x: 86, y: 8, opacity: [0, 1, 1, 0], scale: [0.9, 1, 0.75, 0.5] }}
                      transition={{ duration: 0.85, ease: 'easeInOut' }}
                      className="absolute bottom-4 left-0 text-swiggy-orange"
                    >
                      <UtensilsCrossed className="h-6 w-6" />
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0.92 }}
                      animate={{ scale: [0.92, 1.08, 1] }}
                      transition={{ delay: 0.55, duration: 0.35 }}
                      className="absolute bottom-2.5 left-1/2 -translate-x-1/2 text-gray-800 dark:text-gray-200"
                    >
                      <ShoppingBag className="h-9 w-9" />
                    </motion.div>
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.6, type: 'spring', stiffness: 260, damping: 18 }}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md"
                  >
                    <Check className="h-7 w-7 stroke-[2.5]" />
                  </motion.div>
                  <h2 className="mt-4 text-2xl font-extrabold text-gray-900 dark:text-gray-100">
                    Student Account Created!
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Taking you to your campus menu...
                  </p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-swiggy-orange text-white shadow-sm">
              {roleTab === 'delivery' ? (
                <Bike className="h-5 w-5" />
              ) : (
                <UtensilsCrossed className="h-5 w-5" />
              )}
            </div>
            <div>
              <span className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
                Swiggy<span className="text-swiggy-orange">{roleTab === 'delivery' ? 'Partner' : 'Campus'}</span>
              </span>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                {roleTab === 'delivery' ? 'Delivery Partner Registration' : 'Student Registration'}
              </p>
            </div>
          </div>

          {/* Login / Signup Navigation Tabs */}
          <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-[#242428]">
            <Link
              to="/login"
              className="rounded-lg px-4 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition"
            >
              Login
            </Link>
            <Link
              to={roleTab === 'delivery' ? '/register?role=delivery' : '/register'}
              className="rounded-lg bg-swiggy-orange px-4 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              Signup
            </Link>
          </div>
        </div>

        {/* Two-tab Role Switcher: Student | Delivery Partner */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-[#242428]">
          <button
            type="button"
            onClick={() => handleRoleSwitch('student')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              roleTab === 'student'
                ? 'bg-white text-swiggy-orange shadow-sm dark:bg-[#1a1a1d]'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Student
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('delivery')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              roleTab === 'delivery'
                ? 'bg-white text-swiggy-orange shadow-sm dark:bg-[#1a1a1d]'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            <Bike className="h-3.5 w-3.5" />
            Delivery Partner
          </button>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-gray-900 dark:text-gray-100">
          {roleTab === 'delivery' ? 'Create Delivery Partner Account' : 'Create Student Account'}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {roleTab === 'delivery'
            ? 'Register as a campus delivery runner to accept and deliver hostel orders.'
            : 'Register once with your unique Student ID & College Email for ordering and group drops.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
          <div>
            <label
              htmlFor="reg-name"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              Full Name *
            </label>
            <input
              id="reg-name"
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., ABCD"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors.name}</p>
            )}
          </div>

          {roleTab === 'student' && (
            <div>
              <label
                htmlFor="reg-college"
                className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
              >
                College Name *
              </label>
              <input
                id="reg-college"
                type="text"
                value={form.college}
                onChange={(e) => handleChange('college', e.target.value)}
                placeholder="e.g., ABC College of Engineering"
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
              />
              {fieldErrors.college && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors.college}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="reg-student-id"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              {roleTab === 'delivery' ? 'Delivery Partner ID *' : 'Student ID / Roll Number *'}
            </label>
            <input
              id="reg-student-id"
              type="text"
              value={form.studentId}
              onChange={(e) => handleChange('studentId', e.target.value.toUpperCase())}
              placeholder={roleTab === 'delivery' ? 'DEL101' : '24AD001'}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm uppercase text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
            {fieldErrors.studentId && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">
                {fieldErrors.studentId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              {roleTab === 'delivery' ? 'Email Address *' : 'College Email *'}
            </label>
            <input
              id="reg-email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="mail@domain.com"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              Phone Number *
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors.phone}</p>
            )}
          </div>

          {roleTab === 'student' && (
            <>
              <div>
                <label
                  htmlFor="reg-dept"
                  className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
                >
                  Department (Optional)
                </label>
                <input
                  id="reg-dept"
                  type="text"
                  value={form.department}
                  onChange={(e) => handleChange('department', e.target.value)}
                  placeholder="Enter department"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-year"
                  className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
                >
                  Year (Optional)
                </label>
                <select
                  id="reg-year"
                  value={form.year}
                  onChange={(e) => handleChange('year', e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                >
                  <option value="">Select Year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-hostel"
                  className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
                >
                  Hostel Block (Optional)
                </label>
                <select
                  id="reg-hostel"
                  value={form.hostelBlock}
                  onChange={(e) => handleChange('hostelBlock', e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                >
                  <option value="">Select Hostel Block</option>
                  <option value="Hostel A">Hostel A</option>
                  <option value="Hostel B">Hostel B</option>
                  <option value="Hostel C">Hostel C</option>
                  <option value="Day Scholar">Day Scholar</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-room"
                  className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
                >
                  Room Number (Optional)
                </label>
                <input
                  id="reg-room"
                  type="text"
                  value={form.roomNumber}
                  onChange={(e) => handleChange('roomNumber', e.target.value)}
                  placeholder="Enter room number"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="reg-password"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              Password *
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-confirm"
              className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-200"
            >
              Confirm Password *
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          {roleTab === 'delivery' ? (
            <div className="relative overflow-hidden sm:col-span-2 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-[#242428]">
              <AnimatePresence mode="wait">
                {vehicleType === 'Bike' && (
                  <motion.div
                    key="wm-bike"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="pointer-events-none absolute -right-2 -bottom-2 text-gray-900 opacity-10 dark:text-white dark:opacity-15"
                  >
                    <Bike className="h-28 w-28" />
                  </motion.div>
                )}
                {vehicleType === 'Car' && (
                  <motion.div
                    key="wm-car"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="pointer-events-none absolute -right-2 -bottom-2 text-gray-900 opacity-10 dark:text-white dark:opacity-15"
                  >
                    <Car className="h-28 w-28" />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative z-10">
                <label className="text-xs font-bold text-gray-900 dark:text-gray-100">
                  Vehicle / Delivery Mode <span className="text-red-500">*</span>
                </label>
                <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                  Select how you deliver campus &amp; hostel orders (click again to deselect).
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {VEHICLE_MODES.map((mode) => {
                    const active = vehicleType === mode;
                    const Icon = mode === 'Bike' ? Bike : Car;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setVehicleType((prev) => (prev === mode ? '' : mode));
                          setFieldErrors((prev) => {
                            if (!prev.vehicleType) return prev;
                            const next = { ...prev };
                            delete next.vehicleType;
                            return next;
                          });
                        }}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                          active
                            ? 'border-swiggy-orange bg-orange-50 text-swiggy-orange ring-1 ring-swiggy-orange/30 dark:bg-orange-500/15'
                            : 'border-gray-200 bg-white text-gray-800 hover:border-orange-200 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {mode}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.vehicleType && (
                  <p className="mt-2 text-[11px] font-semibold text-red-600 dark:text-red-400">
                    {fieldErrors.vehicleType}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="sm:col-span-2 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-[#242428]">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-900 dark:text-gray-100">
                  Food Preference (Optional)
                </label>
                {foodPreference && (
                  <button
                    type="button"
                    onClick={() => setFoodPreference(undefined)}
                    className="text-[11px] font-semibold text-gray-500 hover:text-swiggy-orange dark:text-gray-400"
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                Optional — skip now or update anytime in Profile Settings.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => toggleFoodPreference('Veg')}
                  aria-pressed={foodPreference === 'Veg'}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                    foodPreference === 'Veg'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'border-gray-200 bg-white text-gray-900 hover:border-emerald-300 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => toggleFoodPreference('Non-Veg')}
                  aria-pressed={foodPreference === 'Non-Veg'}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                    foodPreference === 'Non-Veg'
                      ? 'border-red-600 bg-red-50 text-red-700 ring-1 ring-red-500/30 dark:bg-red-950/60 dark:text-red-400'
                      : 'border-gray-200 bg-white text-gray-900 hover:border-red-300 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  Non-Veg
                </button>
              </div>
            </div>
          )}

          <div className="sm:col-span-2 mt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : roleTab === 'delivery' ? (
                'Create Delivery Partner Account'
              ) : (
                'Create Student Account'
              )}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-swiggy-orange hover:underline">
            Sign In
          </Link>
        </p>
      </motion.div>
    </AuthBackdrop>
  );
}
