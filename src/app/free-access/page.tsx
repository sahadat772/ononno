'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, ShieldCheck, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import TypewriterText from '@/components/ui/TypewriterText'

const FREE_ACCESS_HEADING = ['বিনামূল্যে শিক্ষার আবেদন']

const categories = [
  { id: 'orphan', label: 'এতিম শিক্ষার্থী', desc: 'পিতা বা মাতা অথবা উভয়কে হারিয়েছেন' },
  { id: 'poor', label: 'দরিদ্র শিক্ষার্থী', desc: 'আর্থিক সংকটে পড়াশোনা চালিয়ে নেওয়া কঠিন' },
  { id: 'disabled', label: 'প্রতিবন্ধী শিক্ষার্থী', desc: 'শারীরিক বা মানসিক প্রতিবন্ধকতা রয়েছে' },
  { id: 'other', label: 'অন্যান্য', desc: 'অন্য কোনো বিশেষ মানবিক কারণ' },
]

const districts = [
  'ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'নওগাঁ', 'খুলনা', 'বরিশাল', 'সিলেট',
  'রংপুর', 'ময়মনসিংহ', 'কুমিল্লা', 'গাজীপুর', 'নারায়ণগঞ্জ',
  'টাঙ্গাইল', 'যশোর', 'দিনাজপুর', 'বগুড়া', 'পাবনা', 'নোয়াখালী',
  'ফেনী', 'লক্ষ্মীপুর', 'ব্রাহ্মণবাড়িয়া', 'হবিগঞ্জ', 'মৌলভীবাজার',
  'সুনামগঞ্জ', 'নেত্রকোণা', 'কিশোরগঞ্জ', 'মানিকগঞ্জ', 'মুন্সীগঞ্জ',
  'শরীয়তপুর', 'মাদারীপুর', 'গোপালগঞ্জ', 'ফরিদপুর', 'রাজবাড়ী',
  'অন্যান্য',
]

const classLevels = [
  'নার্সারি', 'কেজি', 'প্রথম শ্রেণি', 'দ্বিতীয় শ্রেণি', 'তৃতীয় শ্রেণি', 'চতুর্থ শ্রেণি',
  'পঞ্চম শ্রেণি', 'ষষ্ঠ শ্রেণি', 'সপ্তম শ্রেণি', 'অষ্টম শ্রেণি', 'নবম শ্রেণি', 'দশম শ্রেণি',
  'একাদশ শ্রেণি', 'দ্বাদশ শ্রেণি', 'বিশ্ববিদ্যালয়', 'অন্যান্য',
]

const STEPS = [
  { id: 1, title: 'ব্যক্তিগত তথ্য' },
  { id: 2, title: 'পরিবারের তথ্য' },
  { id: 3, title: 'প্রমাণ ও নথি' },
]

const inputClass =
  'mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700'

export default function FreeAccessPage() {
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentStep, setCurrentStep] = useState(1)

  // Form data
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [age, setAge] = useState('')
  const [district, setDistrict] = useState('')
  const [classLevel, setClassLevel] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [fatherOccupation, setFatherOccupation] = useState('')
  const [motherName, setMotherName] = useState('')
  const [motherOccupation, setMotherOccupation] = useState('')
  const [monthlyIncome, setMonthlyIncome] = useState('')
  const [familyMembers, setFamilyMembers] = useState('')
  const [chairmanCertificate, setChairmanCertificate] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [disabilityCertificate, setDisabilityCertificate] = useState<File | null>(null)
  const [disabilityPhoto, setDisabilityPhoto] = useState<File | null>(null)

  async function uploadFile(file: File, path: string): Promise<string | null> {
    const supabase = createClient()
    const { data, error: uploadError } = await supabase.storage
      .from('free-access-docs')
      .upload(path, file, { upsert: true })
    if (uploadError) return null
    return data.path
  }

  function validateStep1(): boolean {
    if (!selectedCategory) {
      setError('অনুগ্রহ করে একটি বিভাগ নির্বাচন করুন।')
      return false
    }
    if (reason.trim().length < 20) {
      setError('অনুগ্রহ করে অন্তত ২০ অক্ষরে আপনার পরিস্থিতি লিখুন।')
      return false
    }
    const numericAge = parseInt(age, 10)
    if (!age || Number.isNaN(numericAge) || numericAge < 4 || numericAge > 40) {
      setError('অনুগ্রহ করে সঠিক বয়স লিখুন।')
      return false
    }
    if (!district) {
      setError('অনুগ্রহ করে জেলা নির্বাচন করুন।')
      return false
    }
    if (!classLevel) {
      setError('অনুগ্রহ করে শ্রেণি নির্বাচন করুন।')
      return false
    }
    return true
  }

  function validateStep2(): boolean {
    if (!fatherName.trim()) {
      setError('অনুগ্রহ করে পিতার নাম লিখুন।')
      return false
    }
    if (!fatherOccupation.trim()) {
      setError('অনুগ্রহ করে পিতার পেশা লিখুন।')
      return false
    }
    if (!motherName.trim()) {
      setError('অনুগ্রহ করে মাতার নাম লিখুন।')
      return false
    }
    if (!motherOccupation.trim()) {
      setError('অনুগ্রহ করে মাতার পেশা লিখুন।')
      return false
    }
    if (!monthlyIncome) {
      setError('অনুগ্রহ করে মাসিক আয় নির্বাচন করুন।')
      return false
    }
    const members = parseInt(familyMembers, 10)
    if (!familyMembers || Number.isNaN(members) || members < 1) {
      setError('অনুগ্রহ করে পরিবারের সদস্য সংখ্যা লিখুন।')
      return false
    }
    return true
  }

  function validateStep3(): boolean {
    if (!schoolName.trim()) {
      setError('অনুগ্রহ করে স্কুল বা কলেজের নাম লিখুন।')
      return false
    }
    if (selectedCategory === 'disabled' && !disabilityPhoto) {
      setError('প্রতিবন্ধী বিভাগের ক্ষেত্রে সাম্প্রতিক ছবি আপলোড করা আবশ্যক।')
      return false
    }
    return true
  }

  function nextStep() {
    setError(null)
    if (currentStep === 1 && !validateStep1()) return
    if (currentStep === 2 && !validateStep2()) return
    setCurrentStep((prev) => prev + 1)
  }

  async function handleSubmit() {
    setError(null)
    if (!validateStep3()) return

    setLoading(true)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login?redirect=/free-access')
        return
      }

      const { data: existingList } = await supabase
        .from('free_access_requests')
        .select('id, status')
        .eq('user_id', user.id)
        .limit(1)

      const existing = existingList?.[0] || null

      if (existing) {
        if (existing.status === 'pending') {
          setError('আপনার একটি আবেদন ইতোমধ্যে পর্যালোচনাধীন রয়েছে।')
        } else if (existing.status === 'approved') {
          setError('আপনার আবেদনটি ইতোমধ্যে অনুমোদিত হয়েছে।')
        } else {
          setError('আপনার আগের আবেদনটি গৃহীত হয়নি। প্রয়োজনে যোগাযোগ পাতায় বার্তা পাঠান।')
        }
        return
      }

      let certificateUrl: string | null = null
      let photoUrl: string | null = null

      if (disabilityCertificate) {
        certificateUrl = await uploadFile(
          disabilityCertificate,
          `${user.id}/certificate_${Date.now()}`,
        )
      }

      if (disabilityPhoto) {
        photoUrl = await uploadFile(disabilityPhoto, `${user.id}/photo_${Date.now()}`)
      }

      const { error: dbError } = await supabase
        .from('free_access_requests')
        .insert({
          user_id: user.id,
          category: selectedCategory,
          reason: reason.trim(),
          age: parseInt(age, 10),
          district,
          class_level: classLevel,
          father_name: fatherName.trim(),
          father_occupation: fatherOccupation.trim(),
          mother_name: motherName.trim(),
          mother_occupation: motherOccupation.trim(),
          monthly_income: monthlyIncome,
          family_members: parseInt(familyMembers, 10),
          chairman_certificate: chairmanCertificate.trim(),
          school_name: schoolName.trim(),
          student_id: studentId.trim(),
          disability_certificate_url: certificateUrl,
          disability_photo_url: photoUrl,
          status: 'pending',
          reason_type: selectedCategory,
        })
        .select()

      if (dbError) {
        setError('আবেদন সংরক্ষণ করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।')
        return
      }

      setStep('success')
    } catch {
      setError('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {step === 'success' ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-lg rounded-xl border border-slate-200/90 bg-white p-8 text-center sm:p-10"
          >
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <h1
              className="mt-5 text-2xl font-semibold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              আপনার আবেদন জমা হয়েছে
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              আমরা আপনার তথ্য পেয়েছি। সাধারণত ১ থেকে ২ কর্মদিবসের মধ্যে যাচাই করে আপনার সাথে
              যোগাযোগ করা হবে।
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/dashboard/student"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                ড্যাশবোর্ডে যান
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                হোমে ফিরে যান
              </Link>
            </div>
          </motion.div>
        ) : (
          <>
            <div className="text-center">
              <p className="text-xs font-medium text-slate-500">
                <span>এতিম</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span>দরিদ্র</span>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span>প্রতিবন্ধী শিক্ষার্থী</span>
              </p>
              <h1
                className="mt-3 text-balance font-semibold tracking-tight text-slate-900"
                style={{
                  fontFamily: '"Noto Serif Bengali", Georgia, serif',
                  fontSize: 'clamp(1.875rem, 3.4vw, 2.75rem)',
                }}
              >
                <TypewriterText texts={FREE_ACCESS_HEADING} mode="once" speed={42} delay={80} />
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                আর্থিকভাবে অসচ্ছল ও বিশেষ চাহিদাসম্পন্ন শিক্ষার্থীদের জন্য যাচাই সাপেক্ষে সম্পূর্ণ
                বিনামূল্যে এক বছরের পূর্ণ অ্যাক্সেস।
              </p>
            </div>

            {/* Step progress */}
            <ol
              aria-label="আবেদনের ধাপসমূহ"
              className="mt-10 grid grid-cols-3 gap-2 border-y border-slate-200/80 py-4 sm:gap-4"
            >
              {STEPS.map((s) => {
                const isDone = currentStep > s.id
                const isCurrent = currentStep === s.id
                return (
                  <li key={s.id} className="flex items-center justify-center gap-2 text-center">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${
                        isCurrent || isDone
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.id}
                    </span>
                    <span
                      className={`hidden text-xs font-medium sm:inline sm:text-sm ${
                        isCurrent ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {s.title}
                    </span>
                  </li>
                )
              })}
            </ol>

            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-8 rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8"
            >
              {currentStep === 1 && (
                <div className="space-y-5">
                  <h2
                    className="text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    ধাপ ১: ব্যক্তিগত তথ্য
                  </h2>

                  <div>
                    <p className="text-sm font-medium text-slate-700">আবেদনের বিভাগ *</p>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      {categories.map((cat) => {
                        const active = selectedCategory === cat.id
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`rounded-lg border p-3.5 text-left transition-colors ${
                              active
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <p className="text-sm font-semibold">{cat.label}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{cat.desc}</p>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-sm font-medium text-slate-700">
                      বয়স *
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="যেমন: ১৪"
                        min="4"
                        max="40"
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      জেলা *
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {districts.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      শ্রেণি *
                      <select
                        value={classLevel}
                        onChange={(e) => setClassLevel(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {classLevels.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block text-sm font-medium text-slate-700">
                    আপনার পরিস্থিতি সংক্ষেপে লিখুন *
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="কেন বিনামূল্যে পড়াশোনার সহায়তা প্রয়োজন তা সংক্ষেপে উল্লেখ করুন..."
                      rows={4}
                      className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                    />
                    <span className="mt-1 block text-xs text-slate-500 tabular-nums">
                      {reason.length} অক্ষর (কমপক্ষে ২০)
                    </span>
                  </label>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-5">
                  <h2
                    className="text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    ধাপ ২: পরিবারের তথ্য
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      পিতার নাম *
                      <input
                        type="text"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        placeholder="পিতার পূর্ণ নাম"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      পিতার পেশা *
                      <input
                        type="text"
                        value={fatherOccupation}
                        onChange={(e) => setFatherOccupation(e.target.value)}
                        placeholder="যেমন: কৃষক, দিনমজুর"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      মাতার নাম *
                      <input
                        type="text"
                        value={motherName}
                        onChange={(e) => setMotherName(e.target.value)}
                        placeholder="মাতার পূর্ণ নাম"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      মাতার পেশা *
                      <input
                        type="text"
                        value={motherOccupation}
                        onChange={(e) => setMotherOccupation(e.target.value)}
                        placeholder="যেমন: গৃহিণী"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      পরিবারের মাসিক আয় *
                      <select
                        value={monthlyIncome}
                        onChange={(e) => setMonthlyIncome(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        <option value="0">কোনো নিয়মিত আয় নেই</option>
                        <option value="0-5000">৳০ – ৳৫,০০০</option>
                        <option value="5000-10000">৳৫,০০০ – ৳১০,০০০</option>
                        <option value="10000-20000">৳১০,০০০ – ৳২০,০০০</option>
                        <option value="20000+">৳২০,০০০+</option>
                      </select>
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      পরিবারের সদস্য সংখ্যা *
                      <input
                        type="number"
                        value={familyMembers}
                        onChange={(e) => setFamilyMembers(e.target.value)}
                        placeholder="যেমন: ৫"
                        min="1"
                        max="20"
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-5">
                  <h2
                    className="text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    ধাপ ৩: প্রমাণ ও নথি
                  </h2>

                  <label className="block text-sm font-medium text-slate-700">
                    স্কুল বা কলেজের নাম *
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="আপনার শিক্ষাপ্রতিষ্ঠানের নাম"
                      className={inputClass}
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      জন্মনিবন্ধন নম্বর (ঐচ্ছিক)
                      <input
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="জন্মনিবন্ধন নম্বর"
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      চেয়ারম্যান বা কাউন্সিলর সনদ নম্বর
                      <input
                        type="text"
                        value={chairmanCertificate}
                        onChange={(e) => setChairmanCertificate(e.target.value)}
                        placeholder="সনদ নম্বর"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  {selectedCategory === 'disabled' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-slate-700">
                        প্রতিবন্ধী সনদ (PDF বা ছবি)
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setDisabilityCertificate(e.target.files?.[0] || null)}
                          className="mt-1.5 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        সাম্প্রতিক ছবি *
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          onChange={(e) => setDisabilityPhoto(e.target.files?.[0] || null)}
                          className="mt-1.5 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                        />
                      </label>
                    </div>
                  )}

                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                    অনুগ্রহ করে সঠিক তথ্য প্রদান করুন। মিথ্যা তথ্য দিলে আবেদন বাতিল হতে পারে এবং
                    অ্যাকাউন্ট সাময়িকভাবে বন্ধ করা হতে পারে।
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setCurrentStep((prev) => prev - 1)
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    পূর্ববর্তী ধাপ
                  </button>
                ) : (
                  <span />
                )}

                {currentStep < 3 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    পরবর্তী ধাপ
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {loading ? 'জমা দেওয়া হচ্ছে...' : 'আবেদন জমা দিন'}
                  </button>
                )}
              </div>
            </motion.div>

            {/* Quiet assurances strip */}
            <div className="mt-8 grid gap-6 border-t border-slate-200/80 pt-8 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">১–২ কর্মদিবস</p>
                  <p className="mt-0.5 text-xs text-slate-500">আবেদন যাচাইয়ের সময়</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">সম্পূর্ণ বিনামূল্যে</p>
                  <p className="mt-0.5 text-xs text-slate-500">অনুমোদিত শিক্ষার্থীদের জন্য</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">গোপনীয়তা সুরক্ষিত</p>
                  <p className="mt-0.5 text-xs text-slate-500">তথ্য কেবল যাচাইয়ে ব্যবহৃত</p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}