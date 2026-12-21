import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AUTH_ERRORS } from '../services/authService';
import { FoodPreference, StudentRecord } from '../types/campus';
import { FoodImage } from '../components/FoodImage';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { AuthBackdrop } from '../components/AuthBackdrop';

export function LoginPage() {
  const {
    login,
    loginAsDeliveryPartner,
    loginWithGoogle,
    verifyStudentIdLookup,
    experienceState,
    replayIntro,
  } = useApp();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<'student' | 'delivery'>('student');
  const [collegeName, setCollegeName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showOptionalProfile, setShowOptionalProfile] = useState(false);
  const [optFullName, setOptFullName] = useState('');
  const [optDepartment, setOptDepartment] = useState('');
  const [optYear, setOptYear] = useState('');
  const [optEmail, setOptEmail] = useState('');
  const [optPhone, setOptPhone] = useState('');
  const [optHostelBlock, setOptHostelBlock] = useState('');
  const [optRoomNumber, setOptRoomNumber] = useState('');
  const [optFoodPreference, setOptFoodPreference] = useState<FoodPreference | undefined>(undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState<{
    identifier?: string;
    password?: string;
  }>({});
  const [success, setSuccess] = useState('');

  const isBusy =
    loading ||
    googleLoading ||
    verifyingId ||
    experienceState === 'AUTHENTICATING' ||
    experienceState === 'LOGIN_SUCCESS_ANIMATION';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldError({});
    setSuccess('');

    if (!identifier.trim() || !password.trim()) {
      setError(AUTH_ERRORS.EMPTY_FIELDS);
      setFieldError({
        identifier: !identifier.trim() ? AUTH_ERRORS.EMPTY_FIELDS : undefined,
        password: !password.trim() ? AUTH_ERRORS.EMPTY_FIELDS : undefined,
      });
      return;
    }

    if (isBusy) return;
    setLoading(true);
    try {
      if (roleTab === 'delivery') {
        const res = await loginAsDeliveryPartner(identifier, password);
        if (!res.ok) {
          setError(res.message);
          return;
        }
        navigate('/delivery');
        return;
      }

      const profileUpdates: Partial<StudentRecord> = {};
      if (optFullName.trim()) profileUpdates.name = optFullName.trim();
      if (collegeName.trim()) profileUpdates.college = collegeName.trim();
      if (optDepartment.trim()) profileUpdates.department = optDepartment.trim();
      if (optYear.trim()) profileUpdates.year = optYear.trim();
      if (optEmail.trim()) profileUpdates.email = optEmail.trim();
      if (optPhone.trim()) profileUpdates.phone = optPhone.trim();
      if (optHostelBlock.trim()) profileUpdates.hostelBlock = optHostelBlock.trim();
      if (optRoomNumber.trim()) profileUpdates.roomNumber = optRoomNumber.trim();
      if (optFoodPreference) profileUpdates.foodPreference = optFoodPreference;

      const res = await login(
        identifier,
        password,
        true,
        Object.keys(profileUpdates).length > 0 ? profileUpdates : undefined
      );
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSuccess(res.message);
    } catch {
      setError(AUTH_ERRORS.GENERIC);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleSwitch = (nextRole: 'student' | 'delivery') => {
    setRoleTab(nextRole);
    setError('');
    setFieldError({});
    setSuccess('');
    setIdentifier('');
    setPassword('');
  };

  const handleTempStudentLookup = async () => {
    setError('');
    setFieldError({});
    setSuccess('');

    if (!identifier.trim()) {
      setError(AUTH_ERRORS.EMPTY_FIELDS);
      setFieldError({
        identifier: AUTH_ERRORS.EMPTY_FIELDS,
      });
      return;
    }
    if (isBusy) return;

    setVerifyingId(true);
    try {
      const res = await verifyStudentIdLookup(identifier, collegeName);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSuccess(res.message);
    } catch {
      setError(AUTH_ERRORS.GENERIC);
    } finally {
      setVerifyingId(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isBusy) return;
    setError('');
    setGoogleLoading(true);
    const res = await loginWithGoogle();
    if (!res.ok) {
      setGoogleLoading(false);
      setError(res.error || AUTH_ERRORS.GENERIC);
    }
  };

  return (
    <AuthBackdrop>
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={
          experienceState === 'LOGIN_SUCCESS_ANIMATION'
            ? { opacity: 0, scale: 0.94, y: -12 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl dark:border-gray-800 dark:bg-[#1a1a1d] lg:grid-cols-2"
      >
        {/* Left Visual Panel */}
        <div className="relative hidden flex-col justify-between bg-swiggy-dark p-8 text-white lg:flex">
          <FoodImage
            imageKey="masala-dosa"
            alt="South Indian Masala Dosa Breakfast"
            eager
            className="absolute inset-0 h-full w-full opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/30" />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-swiggy-orange text-white shadow">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">
                Swiggy<span className="text-swiggy-orange">Campus</span>
              </span>
              <p className="text-[11px] text-gray-300">Campus Breakfast &amp; Group Drops</p>
            </div>
          </div>

          <div className="relative z-10 space-y-4">
            <span className="inline-block rounded-full bg-swiggy-orange/90 px-3 py-1 text-xs font-bold text-white">
              Hot South Indian Tiffin by 8:30 AM
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Order for yourself or your entire hostel wing in one tap.
            </h2>
            <p className="text-sm text-gray-200 leading-relaxed">
              Fresh idlis, crispy masala dosas, filter coffee, and weekly breakfast subscriptions
              delivered straight to your hostel porch.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange text-white">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-swiggy-dark">
                Swiggy<span className="text-swiggy-orange">Campus</span>
              </span>
            </div>

            {/* Login / Signup Navigation Tabs */}
            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
              <Link
                to="/login"
                className="rounded-lg bg-swiggy-orange px-4 py-1.5 text-xs font-bold text-white shadow-sm"
              >
                Login
              </Link>
              <Link
                to={roleTab === 'delivery' ? '/register?role=delivery' : '/register'}
                className="rounded-lg px-4 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition"
              >
                Signup
              </Link>
            </div>
          </div>

          {/* Role Switcher: Student | Delivery Partner */}
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-[#242428]">
            <button
              type="button"
              onClick={() => handleRoleSwitch('student')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                roleTab === 'student'
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-[#1a1a1d] dark:text-gray-100'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <User className="h-3.5 w-3.5 text-swiggy-orange" />
              Student
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('delivery')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                roleTab === 'delivery'
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-[#1a1a1d] dark:text-gray-100'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Bike className="h-3.5 w-3.5 text-swiggy-orange" />
              Delivery Partner
            </button>
          </div>

          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-gray-100">
            {roleTab === 'delivery' ? 'Delivery Partner Sign In' : 'Welcome back, Scholar!'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {roleTab === 'delivery'
              ? 'Sign in with your Delivery Partner ID to manage campus deliveries.'
              : 'Sign in with your Student ID or College Email to order meals.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1.5 block text-xs font-bold text-gray-900 dark:text-gray-200"
              >
                {roleTab === 'delivery' ? 'Partner ID or Email' : 'Student ID or College Email'}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setFieldError((f) => ({ ...f, identifier: undefined }));
                  }}
                  placeholder={roleTab === 'delivery' ? 'DEL101 or mail@domain.com' : 'STU101 or mail@domain.com'}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm font-medium text-gray-900 focus:border-swiggy-orange focus:bg-white focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                />
              </div>
              {fieldError.identifier && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {fieldError.identifier}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-bold text-gray-900 dark:text-gray-200"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldError((f) => ({ ...f, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-10 text-sm font-medium text-gray-900 focus:border-swiggy-orange focus:bg-white focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 rounded-lg p-1 text-gray-400 hover:text-swiggy-dark"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldError.password && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {fieldError.password}
                </p>
              )}
              <div className="mt-1.5 flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-swiggy-orange hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            {roleTab === 'student' && (
              <div className="rounded-2xl border border-gray-200 bg-gray-50/60 dark:border-gray-700 dark:bg-[#242428]/60">
                <button
                  type="button"
                  onClick={() => setShowOptionalProfile((v) => !v)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-gray-800 dark:text-gray-200"
                >
                  <span>Profile Details (Optional)</span>
                  <ChevronDown
                    className={`h-4 w-4 text-gray-400 transition-transform ${
                      showOptionalProfile ? 'rotate-180 text-swiggy-orange' : ''
                    }`}
                  />
                </button>

                {showOptionalProfile && (
                  <div className="grid gap-2.5 border-t border-gray-200 p-3.5 sm:grid-cols-2 dark:border-gray-700">
                    <input
                      type="text"
                      value={optFullName}
                      onChange={(e) => setOptFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <input
                      type="text"
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      placeholder="College Name"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <input
                      type="text"
                      value={optDepartment}
                      onChange={(e) => setOptDepartment(e.target.value)}
                      placeholder="Department"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <select
                      aria-label="Year"
                      value={optYear}
                      onChange={(e) => setOptYear(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    >
                      <option value="">Select Year</option>
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                    <input
                      type="email"
                      value={optEmail}
                      onChange={(e) => setOptEmail(e.target.value)}
                      placeholder="College Email"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <input
                      type="tel"
                      value={optPhone}
                      onChange={(e) => setOptPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <select
                      aria-label="Hostel Block"
                      value={optHostelBlock}
                      onChange={(e) => setOptHostelBlock(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    >
                      <option value="">Select Hostel Block</option>
                      <option value="Hostel A">Hostel A</option>
                      <option value="Hostel B">Hostel B</option>
                      <option value="Hostel C">Hostel C</option>
                      <option value="Day Scholar">Day Scholar</option>
                    </select>
                    <input
                      type="text"
                      value={optRoomNumber}
                      onChange={(e) => setOptRoomNumber(e.target.value)}
                      placeholder="Room Number"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                    />
                    <div className="sm:col-span-2 grid grid-cols-2 gap-2">
                      {(['Veg', 'Non-Veg'] as const).map((pref) => {
                        const active = optFoodPreference === pref;
                        return (
                          <button
                            key={pref}
                            type="button"
                            onClick={() =>
                              setOptFoodPreference((p) => (p === pref ? undefined : pref))
                            }
                            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                              active
                                ? pref === 'Veg'
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                  : 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                                : 'border-gray-200 bg-white text-gray-800 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200'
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
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : roleTab === 'delivery' ? (
                'Login as Delivery Partner'
              ) : (
                'Login / Verify Student'
              )}
            </button>
          </form>

          {roleTab === 'student' && (
            <>
              {/* Or continue with Google */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                <span className="text-xs font-semibold text-gray-400">Or continue with</span>
                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
              </div>

              <GoogleAuthButton
                label="Continue with Google"
                loading={googleLoading}
                disabled={isBusy}
                onClick={handleGoogleLogin}
              />

              {/* Temporary Dev / Testing Student ID Lookup */}
              <div className="mt-4 rounded-2xl border border-dashed border-orange-200 bg-swiggy-orangeLight/40 p-3 dark:border-gray-700 dark:bg-[#242428]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] text-swiggy-muted dark:text-gray-400">
                    <span className="font-bold text-swiggy-dark dark:text-gray-100">Dev Student ID Lookup</span>
                    <p>Verify Student ID via GET /api/users/:studentId (dev testing only)</p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleTempStudentLookup}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-swiggy-orange bg-white px-3 py-1.5 text-xs font-bold text-swiggy-orange transition hover:bg-swiggy-orange hover:text-white disabled:opacity-60 dark:bg-[#1a1a1d]"
                  >
                    {verifyingId ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify ID
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
            Don&apos;t have an account?{' '}
            <Link
              to={roleTab === 'delivery' ? '/register?role=delivery' : '/register'}
              className="font-bold text-swiggy-orange hover:underline"
            >
              {roleTab === 'delivery'
                ? 'Create Delivery Partner Account'
                : 'Create Student Account'}
            </Link>
          </p>

          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={replayIntro}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-swiggy-muted hover:text-swiggy-orange transition"
            >
              <Play className="h-3 w-3" />
              Replay delivery story
            </button>
          </div>
        </div>
      </motion.div>
    </AuthBackdrop>
  );
}
