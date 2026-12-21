import { AppNotification, SpecialOffer, SubscriptionPlan } from '../types/campus';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-daily-kickstart',
    name: 'Daily Morning Kickstart',
    tagline: 'Try our hostel doorstep breakfast drop for a single day',
    durationLabel: 'Daily',
    durationDays: 1,
    price: 79,
    originalPrice: 105,
    mealsIncluded: [
      'Choice of 2 Idli, Pongal, or Masala Dosa',
      'Hot Filter Coffee or Masala Tea',
      'Fresh Sambar & 2 Chutneys',
    ],
    benefits: [
      'Zero delivery fee on morning drop',
      'Guaranteed 8:30 AM hostel porch delivery',
      'Switch dishes anytime before 10 PM',
    ],
    imageKey: 'idli',
    badge: 'Trial Pass',
  },
  {
    id: 'plan-weekly-scholar',
    name: 'Weekly Scholar Tiffin',
    tagline: '7 consecutive days of hot South Indian breakfast',
    durationLabel: 'Weekly',
    durationDays: 7,
    price: 499,
    originalPrice: 665,
    mealsIncluded: [
      'Daily rotating South Indian tiffin (7 days)',
      '2 Medu Vadas included on Wednesdays & Sundays',
      'Complimentary Filter Coffee / Tea every morning',
    ],
    benefits: [
      'Save 25% vs daily ordering',
      'Pause up to 2 days for weekend trips',
      'Priority QR locker bay slot',
    ],
    imageKey: 'masala-dosa',
    badge: 'Most Popular',
  },
  {
    id: 'plan-monthly-hostel-pro',
    name: 'Monthly Hostel Pro',
    tagline: 'Complete 30-day breakfast freedom for busy semesters',
    durationLabel: 'Monthly',
    durationDays: 30,
    price: 1899,
    originalPrice: 2850,
    mealsIncluded: [
      '30 mornings of any Breakfast or Combo item',
      'Sunday Special Ghee Pongal + Vada + Sweet',
      'Daily Filter Coffee, Tea, or Badam Milk',
    ],
    benefits: [
      'Save ₹951 every month (33% off)',
      'Unlimited schedule pauses & dish swaps',
      'Free delivery on evening snack add-ons',
    ],
    imageKey: 'pongal',
    badge: 'Best Value',
  },
];

export const SPECIAL_OFFERS: SpecialOffer[] = [
  {
    id: 'offer-campus20',
    code: 'CAMPUS20',
    title: '20% OFF on Orders ₹199+',
    description: 'Valid on all breakfast combos, meals & rice bowls.',
    discountPercent: 20,
    minOrder: 199,
    badge: 'STUDENT DEAL',
  },
  {
    id: 'offer-squad50',
    code: 'SQUAD50',
    title: 'Flat ₹50 OFF on Group Orders',
    description: 'Order together for 5+ hostel mates and save instantly.',
    flatDiscount: 50,
    minOrder: 300,
    badge: 'GROUP SPECIAL',
  },
  {
    id: 'offer-morning15',
    code: 'MORNING15',
    title: 'Flat ₹15 OFF on Tiffin',
    description: 'Applicable on orders above ₹99 before 10:30 AM.',
    flatDiscount: 15,
    minOrder: 99,
    badge: 'EARLY BIRD',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Morning Batch Open (08:30 AM)',
    message: 'Hostel A & B breakfast batch closes at 08:15 AM. Add your group items now!',
    time: '10 mins ago',
    read: false,
    type: 'order',
  },
  {
    id: 'notif-2',
    title: 'Save 33% on Monthly Breakfast',
    message: 'Subscribe to Monthly Hostel Pro and get free Filter Coffee every morning.',
    time: '2 hours ago',
    read: false,
    type: 'subscription',
  },
  {
    id: 'notif-3',
    title: 'Use code SQUAD50',
    message: 'Flat ₹50 off on group orders of ₹300+ for your hostel wing.',
    time: 'Yesterday',
    read: true,
    type: 'offer',
  },
];
