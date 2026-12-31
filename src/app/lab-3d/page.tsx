import type { Metadata } from 'next'
import Lab3DClient from '@/components/lab/Lab3DClient'

export const metadata: Metadata = {
  title: '৩ডি বিজ্ঞান ল্যাব | অনন্য',
  description: 'ইন্টারেক্টিভ ৩ডি সৌরজগৎ অরারি ও কার্বন-১২ পরমাণু মডেল ঘুরিয়ে, জুম করে ও আলাদা স্তরে দেখুন।',
}

export default function Lab3DPage() {
  return <Lab3DClient />
}
