import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  Globe,
  GraduationCap,
  Landmark,
  Mic,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Sprout,
  UserCheck,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

const CORE_FEATURES = [
  {
    icon: SearchIconPlaceholder,
    title: 'AI Scheme Discovery',
    desc: 'Filter verified Central and State schemes by age, state, income, education, and occupation with official source links.',
    badge: 'Verified Sources',
  },
  {
    icon: ClipboardCheck,
    title: 'Guided Eligibility Checker',
    desc: 'Step-by-step assessment explaining matching criteria, missing requirements, and realistic eligibility status.',
    badge: 'Rule-Backed',
  },
  {
    icon: FileSearch,
    title: 'AI Application Doctor',
    desc: 'OCR extraction, readability scoring, expiry detection, and readiness scoring before you submit on any portal.',
    badge: 'Core Innovation',
  },
  {
    icon: Activity,
    title: 'What-If Simulator',
    desc: 'Simulate applying now vs renewing an expired certificate or uploading a missing document before risking rejection.',
    badge: 'Standout Engine',
  },
  {
    icon: RouteIcon,
    title: 'Digital Government Journey',
    desc: 'Dynamic 8-stage digital twin tracking your goals, tasks, deadlines, and recommended next actions.',
    badge: 'Digital Twin',
  },
  {
    icon: Mic,
    title: 'Voice, Camera & CIVI AI',
    desc: 'Speak in Hindi or English, capture documents with your camera, and ask CIVI context-aware questions.',
    badge: 'EN + हिंदी',
  },
];

function SearchIconPlaceholder(props: React.SVGProps<SVGSVGElement>) {
  return <Landmark {...props} />;
}

const JOURNEY_STEPS = [
  'Goal Selected',
  'Eligibility Checked',
  'Documents Prepared',
  'Readiness Checked',
  'Application Prepared',
  'Submitted by User',
  'Status Tracked',
  'Journey Completed',
];

export function LandingPage() {
  const { user, lang, setLang, enterDemo } = useAuth();
  const navigate = useNavigate();

  const handleDemoLaunch = async (persona: 'student' | 'farmer' | 'professional' = 'student') => {
    await enterDemo(persona);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#172B4D]">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B]">
            <a href="#top" className="hover:text-[#142D50] transition-colors">
              {lang === 'hi' ? 'होम' : 'Home'}
            </a>
            <a href="#features" className="hover:text-[#142D50] transition-colors">
              {lang === 'hi' ? 'सुविधाएं' : 'Features'}
            </a>
            <a href="#how-it-works" className="hover:text-[#142D50] transition-colors">
              {lang === 'hi' ? 'यह कैसे काम करता है' : 'How It Works'}
            </a>
            <a href="#about" className="hover:text-[#142D50] transition-colors">
              {lang === 'hi' ? 'परिचय' : 'About'}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void setLang(lang === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#142D50] hover:bg-slate-50"
            >
              <Globe className="h-3.5 w-3.5 text-[#2563EB]" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>

            {user ? (
              <Link to="/dashboard" className="btn-primary">
                {lang === 'hi' ? 'डैशबोर्ड खोलें' : 'Open Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex btn-secondary !py-2">
                  {lang === 'hi' ? 'लॉगिन' : 'Login'}
                </Link>
                <Link to="/register" className="btn-primary !py-2">
                  {lang === 'hi' ? 'शुरू करें' : 'Get Started'}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB]">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Coderelay 5.0 – AI for Bharat • Citizen Digital Infrastructure</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#142D50] leading-[1.12]">
                {lang === 'hi'
                  ? 'सरकारी सेवाएं, बुद्धिमत्ता से सरल।'
                  : 'Government Services, Simplified by Intelligence.'}
              </h1>

              <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                {lang === 'hi'
                  ? 'अपने व्यक्तिगत AI सहायक के साथ सरकारी योजनाएं खोजें, पात्रता जांचें, दस्तावेज़ सत्यापित करें और अपनी सरकारी यात्रा को आसानी से आगे बढ़ाएं।'
                  : 'Discover schemes, check eligibility, validate documents, and navigate your government journey with your personal AI assistant.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleDemoLaunch('student')}
                  className="btn-primary !px-6 !py-3 text-base"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  {lang === 'hi' ? 'डेमो मोड में देखें' : 'Get Started — Try Live Demo'}
                </button>
                <a href="#features" className="btn-secondary !px-5 !py-3 text-base">
                  {lang === 'hi' ? 'सुविधाएं देखें' : 'Explore Features'}
                </a>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#16A34A]" /> Verified Official Sources
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB]" /> OCR Application Doctor
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-[#F59E0B]" /> English & हिंदी Support
                </span>
              </div>
            </motion.div>

            {/* Custom Interactive Hero Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl bg-[#142D50] p-6 sm:p-8 text-white shadow-elevated overflow-hidden">
                <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#2563EB]/25 blur-3xl" />
                <div className="absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-[#F59E0B]/15 blur-3xl" />

                <div className="relative space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-[#2563EB] flex items-center justify-center">
                        <Bot className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-300">CIVIXA Intelligence Hub</p>
                        <p className="text-sm font-bold">Student Scholarship Readiness</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-400/30">
                      Live Simulation
                    </span>
                  </div>

                  {/* Visual Readiness & Doc Pipeline */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="rounded-2xl bg-white/10 border border-white/10 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-slate-300">Application Doctor</p>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-white">69</span>
                        <span className="text-xs text-slate-300">/ 100 Current</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-white/15 overflow-hidden">
                        <div className="h-full w-[69%] rounded-full bg-[#F59E0B]" />
                      </div>
                      <p className="mt-2 text-[11px] text-amber-200">
                        1 Expired Income Cert • 1 Missing Caste Cert
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/10 border border-white/10 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-slate-300">What-If Simulator</p>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-emerald-300">98</span>
                        <span className="text-xs text-slate-300">/ 100 Projected</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-white/15 overflow-hidden">
                        <div className="h-full w-[98%] rounded-full bg-[#16A34A]" />
                      </div>
                      <p className="mt-2 text-[11px] text-emerald-200">
                        +29 pts gain after resolving 2 blockers
                      </p>
                    </div>
                  </div>

                  {/* Connected Citizen Flow */}
                  <div className="rounded-2xl bg-white text-[#172B4D] p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                      <span className="text-[#142D50]">Digital Government Journey</span>
                      <span className="text-[#2563EB]">Stage 3 of 8</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => (
                        <div
                          key={step}
                          className={`h-2 flex-1 rounded-full ${
                            step <= 3 ? 'bg-[#2563EB]' : step === 4 ? 'bg-[#F59E0B]' : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2.5 text-xs text-[#64748B]">
                      <strong className="text-[#142D50]">CIVI AI Recommendation:</strong> Renew your Income Certificate first before applying on scholarships.gov.in.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section id="about" className="py-16 bg-white border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#142D50]">
              From Confusing Portals to One Guided Citizen Experience
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#64748B]">
              Instead of only listing scheme links, CIVIXA AI prepares your documents, tests eligibility, and prevents avoidable rejections.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-6 space-y-3">
              <span className="inline-block rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                THE PROBLEM
              </span>
              <h3 className="text-lg font-bold text-[#142D50]">Why Citizens Struggle Today</h3>
              <ul className="space-y-2.5 text-sm text-[#475569]">
                <li>• Information scattered across dozens of Central and State portals.</li>
                <li>• Applications rejected due to expired certificates or blurry scans.</li>
                <li>• Citizens don’t know what happens if a document is missing before applying.</li>
                <li>• Complex English terminology excludes first-time digital users.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-6 space-y-3">
              <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                THE CIVIXA AI SOLUTION
              </span>
              <h3 className="text-lg font-bold text-[#142D50]">Intelligent Preparation End-to-End</h3>
              <ul className="space-y-2.5 text-sm text-[#475569]">
                <li>• Verified scheme discovery matched to your real citizen profile.</li>
                <li>• AI Application Doctor runs OCR & expiry checks before submission.</li>
                <li>• What-If Simulator shows how fixing a document boosts readiness.</li>
                <li>• Bilingual (EN + हिंदी) voice, camera, and CIVI personal AI guide.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#142D50]">How CIVIXA AI Works</h2>
            <p className="mt-2 text-sm sm:text-base text-[#64748B]">
              Four intuitive steps from scheme discovery to confident submission.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Discover & Check', desc: 'Filter verified schemes and run our guided 5-step Eligibility Checker.' },
              { step: '02', title: 'Scan & Diagnose', desc: 'Upload or camera-scan documents. AI Application Doctor detects expiry and gaps.' },
              { step: '03', title: 'Simulate Outcomes', desc: 'Test What-If scenarios to see which document is blocking your application.' },
              { step: '04', title: 'Track Your Journey', desc: 'Follow your 8-stage Digital Government Journey and manage tasks safely.' },
            ].map((item) => (
              <div key={item.step} className="card-surface p-6 relative">
                <span className="text-xs font-extrabold tracking-widest text-[#2563EB]">STEP {item.step}</span>
                <h3 className="mt-2 text-base font-bold text-[#142D50]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Six Core Features */}
      <section id="features" className="py-16 bg-white border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#142D50]">Six Core AI Capabilities</h2>
            <p className="mt-2 text-sm sm:text-base text-[#64748B]">
              Built for accuracy, simplicity, and responsible citizen guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-surface p-6 hover:shadow-elevated transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-11 w-11 rounded-xl bg-blue-50 flex items-center justify-center text-[#2563EB]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#142D50]">
                      {f.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#142D50]">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Digital Government Journey Preview + Who Can Use */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="card-surface p-6 sm:p-8 bg-gradient-to-br from-white to-blue-50/40">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Digital Twin Innovation</span>
                <h2 className="text-2xl font-extrabold text-[#142D50] mt-1">My Digital Government Journey</h2>
              </div>
              <button type="button" onClick={() => void handleDemoLaunch('student')} className="btn-navy">
                Explore Student Journey Demo <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {JOURNEY_STEPS.map((stage, idx) => (
                <div
                  key={stage}
                  className={`rounded-xl p-3 border text-center ${
                    idx < 3
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : idx === 3
                      ? 'bg-amber-50 text-[#142D50] border-amber-300'
                      : 'bg-white text-[#64748B] border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-bold opacity-80">STAGE {idx + 1}</div>
                  <div className="mt-1 text-xs font-semibold leading-snug">{stage}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Who Can Use CIVIXA */}
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#142D50] text-center mb-8">
              Who Can Use CIVIXA AI?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  persona: 'student' as const,
                  icon: GraduationCap,
                  title: 'College & School Students',
                  desc: 'Discover NSP & PM-YASASVI scholarships, validate income & caste certificates, and track institute verification.',
                },
                {
                  persona: 'farmer' as const,
                  icon: Sprout,
                  title: 'Farmers & Rural Citizens',
                  desc: 'Check PM-KISAN & Fasal Bima requirements, manage 7/12 land records, and use Hindi voice assistance.',
                },
                {
                  persona: 'professional' as const,
                  icon: Briefcase,
                  title: 'Professionals & Entrepreneurs',
                  desc: 'Evaluate PMAY-U housing subsidies, MUDRA micro-business loans, and Ayushman Bharat health coverage.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="card-surface p-6 flex flex-col justify-between">
                    <div>
                      <div className="h-11 w-11 rounded-xl bg-[#142D50]/5 flex items-center justify-center text-[#142D50] mb-4">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-bold text-[#142D50]">{card.title}</h3>
                      <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{card.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDemoLaunch(card.persona)}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                    >
                      Launch {card.persona} demo <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Why CIVIXA + Final CTA */}
          <div className="rounded-3xl bg-[#142D50] p-8 sm:p-12 text-white text-center space-y-5 shadow-elevated">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <UserCheck className="h-3.5 w-3.5" /> Responsible & Transparent AI for Bharat
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold max-w-2xl mx-auto">
              Ready to Experience Your Intelligent Government Guide?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
              Start immediately with our Hackathon Demo Mode or register a citizen account to save your own document vault and applications.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button type="button" onClick={() => void handleDemoLaunch('student')} className="btn-primary !bg-[#F59E0B] hover:!bg-amber-600 !text-[#142D50] !px-6 !py-3">
                Launch Demo Mode Now
              </button>
              <Link to="/register" className="btn-secondary !bg-white/10 !border-white/20 !text-white hover:!bg-white/20 !px-6 !py-3">
                Create Citizen Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            <FileCheck2 className="h-4 w-4 text-[#2563EB]" />
            <span className="font-semibold text-[#142D50]">CIVIXA AI</span>
            <span>— Your Government. Your Journey. One Intelligent Guide.</span>
          </div>
          <p className="text-center sm:text-right">
            Built for Coderelay 5.0 (AI for Bharat). AI checks & simulations are advisory; official decisions rest solely with government portals.
          </p>
        </div>
      </footer>
    </div>
  );
}
