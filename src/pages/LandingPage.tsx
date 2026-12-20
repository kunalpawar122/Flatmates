import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  SprayCan,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { DevModeBanner } from '../components/DevModeBanner';
import { useAuth } from '../context/AuthContext';
import { generateAvatarDataUri } from '../utils/avatar';

const PROBLEMS = [
  {
    icon: Moon,
    title: 'Clashing Sleep Schedules',
    desc: 'Early risers waking up to 2 AM kitchen noise — or night owls dealing with 6 AM blender mornings.',
  },
  {
    icon: SprayCan,
    title: 'Messy vs. Clean Habits',
    desc: 'Piled-up dishes in the sink and mismatched expectations around weekly vs. daily cleaning.',
  },
  {
    icon: PartyPopper,
    title: 'Unexpected Late-Night Parties',
    desc: 'Surprise weekend crowds when you just wanted a quiet Sunday recharge before work.',
  },
  {
    icon: Users,
    title: 'Uncomfortable Shared Spaces',
    desc: 'Awkward boundaries around guests, WFH calls in the living room, and personal space.',
  },
  {
    icon: Wallet,
    title: 'Budget & Expense Friction',
    desc: 'Unclear split expectations on rent, utilities, groceries, and security deposits.',
  },
  {
    icon: CalendarClock,
    title: 'Lifestyle Incompatibility',
    desc: 'Smoking, drinking, pets, and cooking habits that only surface after you have already signed the lease.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    desc: 'Share who you are, what you do, and your move-in timeline in a guided 5-step flow.',
  },
  {
    step: '02',
    title: 'Set lifestyle preferences',
    desc: 'Sleep hours, cleaning cadence, noise comfort, cooking, guests, smoking, and pets.',
  },
  {
    step: '03',
    title: 'Discover compatible flatmates',
    desc: 'Browse weighted compatibility scores with transparent breakdowns — zero guesswork.',
  },
  {
    step: '04',
    title: 'Chat & check compatibility',
    desc: 'Match mutually, inspect shared habits and potential conflicts, and talk in real time.',
  },
  {
    step: '05',
    title: 'Verify & meet before moving in',
    desc: 'Submit ID verification, follow our Meet-First safety checklist, and sign with confidence.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'After two nightmare roommate experiences in Bangalore, ROOMMATE matched me with someone who also sleeps by 11 PM and cooks daily. Six months in, zero friction.',
    name: 'Sneha Kulkarni',
    meta: 'Product Manager • Indiranagar, Bangalore',
    match: '94% Match',
  },
  {
    quote:
      'Seeing potential conflicts upfront — like guest frequency and WFH hours — saved us from an awkward move-in. The Meet-First checklist covered things I never thought to ask.',
    name: 'Arjun Kapoor',
    meta: 'Software Engineer • Koramangala, Bangalore',
    match: '91% Match',
  },
  {
    quote:
      'Way better than chaotic Facebook groups and broker spam. Everyone here actually cares about how they live, not just splitting rent.',
    name: 'Neha Sharma',
    meta: 'UX Designer • Bandra West, Mumbai',
    match: '89% Match',
  },
];

const FAQS = [
  {
    q: 'How is the compatibility percentage calculated?',
    a: 'Our weighted algorithm evaluates budget overlap (22%), city and locality overlap (20%), sleep & wake rhythm (14%), cleaning standards (12%), noise comfort (8%), party habits (7%), guest expectations (5%), cooking style (4%), pet comfort (4%), and daily sharing habits (4%). Nothing is randomized.',
  },
  {
    q: 'Does uploading an ID immediately mark someone as Verified?',
    a: 'No. Submitting an ID puts the account in a Verification Pending state. Verified status is only granted after authorized review in our moderation pipeline.',
  },
  {
    q: 'Can I filter out hard dealbreakers like smoking or budget mismatches?',
    a: 'Yes. You can configure hard dealbreakers (gender preference, smoke-free requirement, pet-friendly requirement) and refine Discovery by location, budget, age, occupation, and minimum compatibility percentage.',
  },
  {
    q: 'Is ROOMMATE free to use?',
    a: 'Creating a profile, calculating compatibility, swiping, matching, and real-time messaging are completely free.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const primaryHref = user ? '/discover' : '/auth?mode=signup';

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#1F1718]">
      <DevModeBanner />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#EBD0C8] bg-[#FFF4DE]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <BrandLogo to="/" showTagline />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6E5A5C]">
            <a href="#problems" className="hover:text-[#1F1718] transition">
              Why ROOMMATE
            </a>
            <a href="#how-it-works" className="hover:text-[#1F1718] transition">
              How It Works
            </a>
            <a href="#trust" className="hover:text-[#1F1718] transition">
              Trust & Safety
            </a>
            <a href="#faq" className="hover:text-[#1F1718] transition">
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#1F1718] px-5 py-2.5 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition shadow-md"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="rounded-full border border-[#EBD0C8] bg-[#FFFBF2] px-4 py-2 text-sm font-medium text-[#1F1718] hover:bg-[#FFE8C4] transition"
                >
                  Log in
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-5 py-2 text-sm font-bold text-[#1F1718] hover:bg-[#ffbfcd] transition shadow-sm"
                >
                  Find My Flatmate
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] p-2 text-[#6E5A5C] hover:text-[#1F1718]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#EBD0C8] bg-[#FFFBF2] px-4 py-4 space-y-3">
            <a
              href="#problems"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm text-[#6E5A5C] hover:text-[#1F1718]"
            >
              Why ROOMMATE
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm text-[#6E5A5C] hover:text-[#1F1718]"
            >
              How It Works
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm text-[#6E5A5C] hover:text-[#1F1718]"
            >
              FAQ
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="w-full rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] py-2.5 text-center text-sm font-medium text-[#1F1718]"
              >
                {user ? 'Go to Dashboard' : 'Log in'}
              </Link>
              <Link
                to={primaryHref}
                className="w-full rounded-xl bg-[#FFCED8] border border-[#EFA8B8] py-2.5 text-center text-sm font-bold text-[#1F1718]"
              >
                Find My Flatmate
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-pattern">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#FFCED8]/55 blur-[110px]" />
        <div className="pointer-events-none absolute top-20 right-1/5 h-96 w-96 rounded-full bg-[#FFE8C4]/75 blur-[110px]" />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8 py-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EFA8B8] bg-[#FFDDDD] px-3.5 py-1.5 text-xs font-semibold text-[#1F1718]">
              <Sparkles className="h-3.5 w-3.5 text-[#B8325D]" />
              Lifestyle-First Flatmate Matching
            </div>

            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.06] tracking-tight text-[#1F1718]">
              Your Flatmate Should{' '}
              <span className="underline decoration-[#FFCED8] decoration-8 underline-offset-4 text-[#B8325D]">
                Match Your Vibe.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base sm:text-lg text-[#6E5A5C] leading-relaxed">
              Don&apos;t just find someone to split rent with. Find someone you can actually live
              with — matched by sleep schedules, cleanliness, budget, and real daily habits.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={primaryHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#1F1718] px-7 py-3.5 text-sm sm:text-base font-bold text-[#FFF4DE] hover:bg-[#332729] transition shadow-lg"
              >
                Find My Flatmate
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-[#EBD0C8] bg-[#FFFBF2] px-6 py-3.5 text-sm sm:text-base font-semibold text-[#1F1718] hover:bg-[#FFE8C4] transition"
              >
                Explore How It Works
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-[#6E5A5C]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#B8325D]" />
                Weighted compatibility scoring
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#B8325D]" />
                ID verification & Meet-First checklist
              </span>
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#B8325D]" />
                Real-time mutual-match chat
              </span>
            </div>
          </motion.div>

          {/* Animated Matching Cards Illustration */}
          <div className="lg:col-span-5 relative flex items-center justify-center py-6">
            <div className="relative w-full max-w-md h-[410px]">
              {/* Back Card - User A */}
              <motion.div
                initial={{ opacity: 0, x: -24, rotate: -6 }}
                animate={{ opacity: 1, x: 0, rotate: -5 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="absolute left-0 top-6 w-64 rounded-3xl border border-[#EBD0C8] bg-[#FFE8C4] p-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={generateAvatarDataUri('Alex Verma', 2)}
                    alt="Alex"
                    className="h-12 w-12 rounded-2xl object-cover border border-[#EBD0C8]"
                  />
                  <div>
                    <p className="font-display font-bold text-[#1F1718] text-sm">Alex, 24</p>
                    <p className="text-xs text-[#6E5A5C]">Koramangala • ₹15K–20K</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {['Sleeps 11 PM', 'Daily cleaner', 'Quiet home'].map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-1 text-[11px] font-medium text-[#1F1718]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </motion.div>

              {/* Front Card - User B */}
              <motion.div
                initial={{ opacity: 0, x: 24, rotate: 4 }}
                animate={{ opacity: 1, x: 0, rotate: 3 }}
                transition={{ duration: 0.6, delay: 0.25 }}
                whileHover={{ y: -4, rotate: 1 }}
                className="absolute right-0 bottom-6 w-72 rounded-3xl border border-[#EFA8B8] bg-[#FFDDDD] p-5 shadow-2xl glow-rose"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={generateAvatarDataUri('Aarav Mehta', 3)}
                      alt="Aarav"
                      className="h-14 w-14 rounded-2xl object-cover border border-[#EFA8B8]"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-display font-bold text-[#1F1718]">Aarav, 23</p>
                        <ShieldCheck className="h-4 w-4 text-emerald-700" />
                      </div>
                      <p className="text-xs text-[#6E5A5C]">Product Designer</p>
                      <p className="text-xs text-[#B8325D] font-semibold">Koramangala • ₹15K–20K</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {['Early sleeper', 'Daily cleaner', 'Non-smoker', 'Loves cooking'].map((badge) => (
                    <span
                      key={badge}
                      className="rounded-full bg-[#FFF4DE] border border-[#EBD0C8] px-2.5 py-1 text-[11px] font-medium text-[#1F1718]"
                    >
                      {badge}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EFA8B8]/70 pt-3">
                  <span className="text-xs font-medium text-[#6E5A5C]">Mutual Match</span>
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFCED8] text-[#B8325D]">
                      <Heart className="h-4 w-4 fill-current" />
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1F1718] text-[#FFF4DE]">
                      <MessageCircle className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Floating Match Pill */}
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.45 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 rounded-2xl border border-[#EFA8B8] bg-[#FFFBF2]/95 px-5 py-3 text-center shadow-2xl backdrop-blur-xl"
              >
                <p className="font-mono text-2xl font-extrabold text-[#B8325D]">94% MATCH</p>
                <p className="text-[11px] font-bold tracking-wider text-[#1F1718]">
                  SAME HABITS. SAME VIBE.
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problems" className="border-t border-[#EBD0C8] bg-[#FFE8C4]/45 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-widest text-[#B8325D] font-bold">
              The Flat-Sharing Reality
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#1F1718]">
              Great apartments turn stressful with the wrong flatmate.
            </h2>
            <p className="mt-3 text-[#6E5A5C]">
              Most platforms stop at rent and pin codes. The real friction starts on week two.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PROBLEMS.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 hover:border-[#EFA8B8] hover:bg-[#FFDDDD]/35 transition"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFCED8] text-[#B8325D]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#1F1718]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#6E5A5C] leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[32px] border border-[#EFA8B8] bg-gradient-to-br from-[#FFDDDD] via-[#FFF4DE] to-[#FFE8C4] p-8 sm:p-12 lg:p-16 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-3 py-1 text-xs font-bold text-[#1F1718]">
                  <Compass className="h-3.5 w-3.5 text-[#B8325D]" />
                  The ROOMMATE Difference
                </span>
                <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-[#1F1718] leading-tight">
                  WE DON&apos;T JUST MATCH PEOPLE BY LOCATION AND RENT. WE MATCH PEOPLE BY HOW THEY
                  ACTUALLY LIVE.
                </h2>
                <p className="mt-4 text-[#6E5A5C] leading-relaxed">
                  Our weighted compatibility engine compares 10 real-life living dimensions —
                  showing you exact alignment scores, shared habits, and potential conflicts before
                  you ever tour a flat together.
                </p>
              </div>
              <div className="lg:col-span-5 space-y-3">
                {[
                  { label: 'Budget & Location Overlap', val: '42% Weight', color: 'bg-[#B8325D]' },
                  { label: 'Sleep, Wake & Noise Rhythm', val: '22% Weight', color: 'bg-[#D97757]' },
                  { label: 'Cleanliness, Parties & Guests', val: '24% Weight', color: 'bg-[#1F1718]' },
                  { label: 'Cooking, Pets & Daily Habits', val: '12% Weight', color: 'bg-[#B8325D]' },
                ].map((bar) => (
                  <div
                    key={bar.label}
                    className="rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2]/90 p-4"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#1F1718]">{bar.label}</span>
                      <span className="font-mono text-[#B8325D]">{bar.val}</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#FFE8C4] overflow-hidden">
                      <div className={`h-full rounded-full ${bar.color} w-4/5`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-[#EBD0C8] bg-[#FFDDDD]/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-mono uppercase tracking-widest text-[#B8325D] font-bold">
              5 Simple Steps
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#1F1718]">
              From profile to move-in, without the drama.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-5 gap-4">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 flex flex-col justify-between hover:border-[#EFA8B8] transition"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#FFE8C4] px-2.5 py-0.5 font-mono text-xs font-bold text-[#1F1718]">
                    {s.step}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold text-[#1F1718]">{s.title}</h3>
                  <p className="mt-2 text-sm text-[#6E5A5C] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Testimonials */}
      <section id="trust" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#B8325D] font-bold">
                Real Stories
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#1F1718]">
                Built for people who value peace at home.
              </h2>
            </div>
            <Link
              to={primaryHref}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#B8325D] hover:underline"
            >
              Start matching now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#FFCED8] px-3 py-1 font-mono text-xs font-bold text-[#1F1718]">
                    {t.match}
                  </span>
                  <p className="mt-4 text-sm text-[#1F1718]/90 leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 border-t border-[#EBD0C8] pt-4">
                  <p className="text-sm font-semibold text-[#1F1718]">{t.name}</p>
                  <p className="text-xs text-[#6E5A5C]">{t.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-[#EBD0C8] bg-[#FFE8C4]/45 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-3xl font-bold text-[#1F1718]">
            Frequently Asked Questions
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm sm:text-base font-semibold text-[#1F1718]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6E5A5C] transition-transform ${
                        isOpen ? 'rotate-180 text-[#B8325D]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#6E5A5C] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EBD0C8] bg-[#FFF4DE] py-12">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-start sm:items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" showTagline />
          <div className="flex flex-wrap gap-6 text-xs text-[#6E5A5C]">
            <Link to="/auth" className="hover:text-[#1F1718]">
              Sign In
            </Link>
            <Link to="/auth?mode=signup" className="hover:text-[#1F1718]">
              Create Profile
            </Link>
            <Link to="/safety" className="hover:text-[#1F1718]">
              Trust & Safety
            </Link>
            <span>© {new Date().getFullYear()} ROOMMATE. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
