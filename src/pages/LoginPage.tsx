import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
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
import { FoodPreference } from '../types/campus';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { AuthBackdrop } from '../components/AuthBackdrop';
import { DeliveryBiker, RestaurantBuilding } from '../components/cinematic/DeliveryAssets';

type StoryScene = 'STREET_INTRO' | 'RESTAURANT_ARRIVAL' | 'OUT_FOR_DELIVERY';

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
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showOptionalProfile, setShowOptionalProfile] = useState(false);
  const [optFullName, setOptFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [optDepartment, setOptDepartment] = useState('');
  const [optYear, setOptYear] = useState('');
  const [optEmail, setOptEmail] = useState('');
  const [optPhone, setOptPhone] = useState('');
  const [optHostelBlock, setOptHostelBlock] = useState('');
  const [optRoomNumber, setOptRoomNumber] = useState('');
  const [optFoodPreference, setOptFoodPreference] = useState<FoodPreference | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [storyScene, setStoryScene] = useState<StoryScene>('STREET_INTRO');
  const [bagCollected, setBagCollected] = useState(false);

  // 11-second looping delivery story sequence on the left side of /login
  useEffect(() => {
    let t1: number;
    let t2: number;
    let t3: number;
    let t4: number;

    const runCycle = () => {
      setStoryScene('STREET_INTRO');
      setBagCollected(false);
      t1 = window.setTimeout(() => setStoryScene('RESTAURANT_ARRIVAL'), 3200);
      t2 = window.setTimeout(() => setBagCollected(true), 5600);
      t3 = window.setTimeout(() => setStoryScene('OUT_FOR_DELIVERY'), 7400);
      t4 = window.setTimeout(runCycle, 11000);
    };

    runCycle();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);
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
    experienceState === 'AUTHENTICATING';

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
      const optionalUpdates = {
        ...(optFullName.trim() ? { name: optFullName.trim() } : {}),
        ...(collegeName.trim() ? { college: collegeName.trim() } : {}),
        ...(optDepartment.trim() ? { department: optDepartment.trim() } : {}),
        ...(optYear ? { year: optYear } : {}),
        ...(optEmail.trim() ? { email: optEmail.trim() } : {}),
        ...(optPhone.trim() ? { phone: optPhone.trim() } : {}),
        ...(optHostelBlock ? { hostelBlock: optHostelBlock } : {}),
        ...(optRoomNumber.trim() ? { roomNumber: optRoomNumber.trim() } : {}),
        ...(optFoodPreference ? { foodPreference: optFoodPreference } : {}),
      };
      const res = await login(
        identifier,
        password,
        true,
        Object.keys(optionalUpdates).length > 0 ? optionalUpdates : undefined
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

  const handleTempStudentLookup = async () => {
    setError('');
    setFieldError({});
    setSuccess('');

    if (!identifier.trim()) {
      setError(AUTH_ERRORS.EMPTY_FIELDS);
      setFieldError({ identifier: AUTH_ERRORS.EMPTY_FIELDS });
      return;
    }
    if (isBusy) return;

    setVerifyingId(true);
    try {
      const res = await verifyStudentIdLookup(identifier, collegeName || undefined);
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

  const handleRoleSwitch = (nextRole: 'student' | 'delivery') => {
    setRoleTab(nextRole);
    setError('');
    setFieldError({});
    setSuccess('');
    setIdentifier('');
    setPassword('');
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
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d] lg:grid-cols-2"
      >
        {/* Left: 11-Second Multi-Scene Delivery Story Animation */}
        <div className="hidden flex-col justify-between border-r border-[#E5E7EB] bg-[#F9FAFB] p-8 dark:border-gray-800 dark:bg-[#141417] lg:flex">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FC8019]/25 bg-[#FFF3E8] px-3 py-1 text-xs font-bold text-[#FC8019] dark:bg-[#FC8019]/15">
              <Bike className="h-3.5 w-3.5" />
              Morning Hostel Drop • 08:30 AM
            </span>
          </div>

          <div className="my-5 space-y-5">
            {/* Full Multi-Scene Animated Stage */}
            <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-gradient-to-b from-[#FFF3E8] via-[#FFE4C9] to-[#FBD6B3] dark:border-gray-800 dark:from-[#1f1712] dark:via-[#261b14] dark:to-[#2d1f16]">
              {/* Warm Morning Sun */}
              <div className="absolute right-6 top-5 h-16 w-16 rounded-full bg-gradient-to-br from-[#FFF9E6] to-[#FC8019]/40" />

              {/* Drifting Clouds */}
              <motion.div
                animate={{ x: [-16, 24] }}
                transition={{ duration: 8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
                className="absolute left-6 top-7 h-5 w-16 rounded-full bg-white/70 dark:bg-white/10"
              />
              <motion.div
                animate={{ x: [20, -20] }}
                transition={{ duration: 10, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
                className="absolute right-24 top-12 h-4 w-14 rounded-full bg-white/55 dark:bg-white/10"
              />

              {/* City / Campus Skyline */}
              <motion.div
                animate={
                  storyScene === 'STREET_INTRO'
                    ? { x: [0, -35] }
                    : storyScene === 'RESTAURANT_ARRIVAL'
                    ? { x: -45 }
                    : { x: -80 }
                }
                transition={{ duration: 2.4, ease: 'easeOut' }}
                className="absolute bottom-[25%] left-0 right-0 flex items-end gap-4 px-4 opacity-30"
              >
                {[44, 64, 38, 72, 52, 60, 42, 68, 48].map((h, i) => (
                  <div
                    key={i}
                    style={{ height: `${h}px` }}
                    className="w-9 shrink-0 rounded-t-lg bg-[#D98245]"
                  />
                ))}
              </motion.div>

              {/* Road & Curb */}
              <div className="absolute bottom-0 left-0 right-0 h-[25%] bg-[#3D2616] dark:bg-[#16100c]">
                <div className="h-2 w-full bg-[#E69A5C] dark:bg-[#8f552a]" />
                <motion.div
                  animate={
                    storyScene === 'RESTAURANT_ARRIVAL' && !bagCollected
                      ? { x: -60 }
                      : { x: [0, -120] }
                  }
                  transition={{ duration: 2.5, ease: 'linear' }}
                  className="mt-5 flex gap-6 px-3"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="h-1.5 w-8 shrink-0 rounded-full bg-[#FFF3E8]/55" />
                  ))}
                </motion.div>
              </div>

              {/* Restaurant Building */}
              <motion.div
                initial={{ x: 180, opacity: 0 }}
                animate={
                  storyScene === 'STREET_INTRO'
                    ? { x: 180, opacity: 0 }
                    : storyScene === 'RESTAURANT_ARRIVAL'
                    ? { x: 0, opacity: 1 }
                    : { x: -240, opacity: 0 }
                }
                transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-[23%] right-4 z-10 w-36"
              >
                <RestaurantBuilding
                  staffHandingOver={storyScene === 'RESTAURANT_ARRIVAL'}
                  bagCollected={bagCollected}
                />
              </motion.div>

              {/* Delivery Biker */}
              <motion.div
                key={storyScene === 'STREET_INTRO' ? 'biker-start' : 'biker-move'}
                initial={storyScene === 'STREET_INTRO' ? { x: -120 } : undefined}
                animate={
                  storyScene === 'STREET_INTRO'
                    ? { x: 48 }
                    : storyScene === 'RESTAURANT_ARRIVAL'
                    ? { x: 86 }
                    : { x: 460 }
                }
                transition={{ duration: 2.1, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-[16%] left-0 z-20 w-32"
              >
                <DeliveryBiker
                  isMoving={storyScene !== 'RESTAURANT_ARRIVAL'}
                  braking={storyScene === 'RESTAURANT_ARRIVAL' && !bagCollected}
                  hasBag={bagCollected}
                />
              </motion.div>

              {/* Live Story Caption Pill */}
              <div className="absolute inset-x-3 bottom-2 z-30 flex justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={storyScene + String(bagCollected)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#3D2616] shadow-sm"
                  >
                    <Bike className="h-3.5 w-3.5 text-[#FC8019]" />
                    <span>
                      {storyScene === 'STREET_INTRO' && 'Morning 6:45 AM • Rider rolling out'}
                      {storyScene === 'RESTAURANT_ARRIVAL' &&
                        !bagCollected &&
                        'Arriving at Tiffin Express • Packing fresh'}
                      {storyScene === 'RESTAURANT_ARRIVAL' &&
                        bagCollected &&
                        'Idli, Dosa & Filter Coffee collected!'}
                      {storyScene === 'OUT_FOR_DELIVERY' &&
                        'Heading straight to your hostel drop bay'}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
                Hot South Indian breakfast, delivered to your hostel.
              </h2>
              <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                Fresh idlis, crispy masala dosas, pongal, and filter coffee — order solo or
                coordinate your hostel wing in one tap.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={replayIntro}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-bold text-gray-700 transition hover:border-[#FC8019] hover:text-[#FC8019] dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200"
          >
            <Play className="h-3.5 w-3.5 text-[#FC8019]" />
            Replay delivery story
          </button>
        </div>

        {/* Right: Login Card */}
        <div className="p-6 sm:p-8 lg:p-10">
        {/* Top Brand + Login/Signup Tabs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white">
              {roleTab === 'delivery' ? (
                <Bike className="h-5 w-5" />
              ) : (
                <UtensilsCrossed className="h-5 w-5" />
              )}
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
                Swiggy<span className="text-[#FC8019]">{roleTab === 'delivery' ? 'Partner' : 'Campus'}</span>
              </span>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                Campus Food &amp; Tiffin
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1 dark:border-gray-700 dark:bg-[#242428]">
            <Link
              to="/login"
              className="rounded-lg bg-[#FC8019] px-3.5 py-1.5 text-xs font-bold text-white"
            >
              Login
            </Link>
            <Link
              to={roleTab === 'delivery' ? '/register?role=delivery' : '/register'}
              className="rounded-lg px-3.5 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition"
            >
              Signup
            </Link>
          </div>
        </div>

        {/* Role Switcher: Student | Delivery Partner */}
        <div className="mb-5 grid grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1 dark:border-gray-700 dark:bg-[#242428]">
          <button
            type="button"
            onClick={() => handleRoleSwitch('student')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              roleTab === 'student'
                ? 'bg-white text-gray-900 shadow-sm dark:bg-[#1a1a1d] dark:text-gray-100'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <User className="h-3.5 w-3.5 text-[#FC8019]" />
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
            <Bike className="h-3.5 w-3.5 text-[#FC8019]" />
            Delivery Partner
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-gray-100">
          {roleTab === 'delivery' ? 'Delivery Partner Sign In' : 'Welcome back, Scholar!'}
        </h1>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300"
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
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
                className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-gray-900 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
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
                className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-10 text-sm font-medium text-gray-900 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 rounded-lg p-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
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
                className="text-xs font-semibold text-[#FC8019] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
          </div>

          {roleTab === 'student' && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] dark:border-gray-700 dark:bg-[#242428]">
              <button
                type="button"
                onClick={() => setShowOptionalProfile((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-gray-800 dark:text-gray-200"
              >
                <span>Profile Details (Optional)</span>
                <ChevronDown
                  className={`h-4 w-4 text-gray-400 transition-transform ${
                    showOptionalProfile ? 'rotate-180 text-[#FC8019]' : ''
                  }`}
                />
              </button>

              {showOptionalProfile && (
                <div className="grid gap-2.5 border-t border-[#E5E7EB] p-3.5 sm:grid-cols-2 dark:border-gray-700">
                  <input
                    type="text"
                    value={optFullName}
                    onChange={(e) => setOptFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                  />
                  <input
                    type="text"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="College Name"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                  />
                  <input
                    type="text"
                    value={optDepartment}
                    onChange={(e) => setOptDepartment(e.target.value)}
                    placeholder="Department"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                  />
                  <select
                    aria-label="Year"
                    value={optYear}
                    onChange={(e) => setOptYear(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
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
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                  />
                  <input
                    type="tel"
                    value={optPhone}
                    onChange={(e) => setOptPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
                  />
                  <select
                    aria-label="Hostel Block"
                    value={optHostelBlock}
                    onChange={(e) => setOptHostelBlock(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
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
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#FC8019] focus:outline-none dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100"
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
                              : 'border-[#E5E7EB] bg-white text-gray-800 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200'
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

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={isBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FC8019] py-3 text-sm font-bold text-white transition hover:bg-[#E66E0C] disabled:cursor-not-allowed disabled:opacity-70"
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

            {roleTab === 'student' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleTempStudentLookup}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white py-2.5 text-xs font-bold text-gray-700 transition hover:border-[#FC8019] hover:text-[#FC8019] disabled:opacity-60 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200"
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
            )}
          </div>
        </form>

        {roleTab === 'student' && (
          <>
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-gray-700" />
              <span className="text-xs font-semibold text-gray-400">Or continue with</span>
              <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-gray-700" />
            </div>

            <GoogleAuthButton
              label="Continue with Google"
              loading={googleLoading}
              disabled={isBusy}
              onClick={handleGoogleLogin}
            />
          </>
        )}

        <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
          Don&apos;t have an account?{' '}
          <Link
            to={roleTab === 'delivery' ? '/register?role=delivery' : '/register'}
            className="font-bold text-[#FC8019] hover:underline"
          >
            {roleTab === 'delivery'
              ? 'Create Delivery Partner Account'
              : 'Create Student Account'}
          </Link>
        </p>

        <div className="mt-4 flex justify-center lg:hidden">
          <button
            type="button"
            onClick={replayIntro}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#FC8019] transition dark:text-gray-400"
          >
            <Play className="h-3.5 w-3.5" />
            Replay delivery story
          </button>
        </div>
        </div>
      </motion.div>
    </AuthBackdrop>
  );
}
