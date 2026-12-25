import type { Metadata } from 'next'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import CoursesCatalogClient from '@/components/marketing/CoursesCatalogClient'

export const metadata: Metadata = {
  title: 'সব কোর্স | অনন্য',
  description:
    'নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত NCTB শ্রেণিভিত্তিক রিভিউড কোর্স, কিডস জোন, কুইজ ও অগ্রগতি ট্র্যাকিং।',
}

export default function CoursesIndexPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />
      <main>
        <CoursesCatalogClient />
      </main>
      <SiteFooter />
    </div>
  )
}
