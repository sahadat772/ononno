import { NextRequest, NextResponse } from 'next/server'
import { ai } from '@/lib/gemini'

export const runtime = 'nodejs'

const DOC_MODEL = 'gemini-helium'
const MAX_FILE_BYTES = 15 * 1024 * 1024 // 15 MB
const INLINE_THRESHOLD_BYTES = 8 * 1024 * 1024 // 8 MB -> use Files API above this

const ALLOWED_EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

const ALLOWED_MIME_SET = new Set(Object.values(ALLOWED_EXT_MIME))

const RATE_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 15
const rateMap = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = rateMap.get(ip)
  if (!entry || entry.resetAt <= now) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true
  }
  if (entry.count >= RATE_LIMIT_MAX) return false
  entry.count += 1
  return true
}

function resolveDocumentMime(file: File): string | null {
  const rawMime = (file.type || '').toLowerCase().split(';')[0].trim()
  if (ALLOWED_MIME_SET.has(rawMime)) return rawMime
  const dot = file.name.lastIndexOf('.')
  if (dot >= 0) {
    const ext = file.name.slice(dot + 1).toLowerCase()
    if (ext in ALLOWED_EXT_MIME) return ALLOWED_EXT_MIME[ext]
  }
  return null
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; code?: number; message?: string } | null
  const status = typeof errObj?.status === 'number'
    ? errObj.status
    : typeof errObj?.code === 'number'
      ? errObj.code
      : 502
  const raw = typeof errObj?.message === 'string' ? errObj.message : ''

  if (status === 400 || /API_KEY_INVALID/i.test(raw)) {
    return { status: 400, message: 'অনুরোধ বা API কী যাচাই করা যায়নি। Settings > Secrets দেখুন।' }
  }
  if (status === 403 || /PERMISSION_DENIED/i.test(raw)) {
    return { status: 403, message: 'এই মডেলের জন্য অনুমতি পাওয়া যায়নি। Settings > Secrets পরীক্ষা করুন।' }
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(raw)) {
    return { status: 429, message: 'অতিরিক্ত অনুরোধ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' }
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: 'ডকুমেন্ট বিশ্লেষণ করতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।',
  }
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'অনেকবার চেষ্টা করা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।' },
      { status: 429 },
    )
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY সেট করা নেই। Settings > Secrets প্যানেলে API কী যোগ করুন।' },
      { status: 503 },
    )
  }

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'অবৈধ ফাইল আপলোড অনুরোধ।' }, { status: 400 })
  }

  const file = formData.get('file')
  const modeRaw = String(formData.get('mode') || 'summary').trim()
  const question = String(formData.get('question') || '').trim().slice(0, 800)

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'একটি PDF, Word (.docx), Excel (.xlsx), অথবা PowerPoint (.pptx) ফাইল নির্বাচন করুন।' }, { status: 400 })
  }

  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'ফাইলের সাইজ ১ বাইট থেকে ১৫ MB এর মধ্যে হতে হবে।' }, { status: 400 })
  }

  const mimeType = resolveDocumentMime(file)
  if (!mimeType) {
    return NextResponse.json(
      { error: 'শুধু .pdf, .docx, .xlsx অথবা .pptx ফাইল সমর্থিত।' },
      { status: 400 },
    )
  }

  const mode = modeRaw === 'extract' || modeRaw === 'qa' ? modeRaw : 'summary'
  if (mode === 'qa' && !question) {
    return NextResponse.json({ error: 'ফাইল থেকে জানার জন্য আপনার প্রশ্নটি লিখুন।' }, { status: 400 })
  }

  try {
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let documentBlock:
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'document'; mime_type: string; uri: string }

    if (buffer.byteLength <= INLINE_THRESHOLD_BYTES) {
      documentBlock = {
        type: 'document',
        mime_type: mimeType,
        data: buffer.toString('base64'),
      }
    } else {
      const uploaded = await ai.files.upload({
        file: new Blob([new Uint8Array(buffer)], { type: mimeType }),
        config: { mimeType },
      })
      if (!uploaded.uri) {
        return NextResponse.json(
          { error: 'বড় ফাইল আপলোড সম্পন্ন হয়নি। আবার চেষ্টা করুন।' },
          { status: 502 },
        )
      }
      documentBlock = {
        type: 'document',
        mime_type: uploaded.mimeType || mimeType,
        uri: uploaded.uri,
      }
    }

    if (mode === 'extract') {
      const interaction = await ai.interactions.create({
        model: DOC_MODEL,
        store: false,
        system_instruction:
          'You are an academic document extraction assistant for Bangladeshi students. Extract accurate structured facts strictly grounded in the uploaded file. Respond in clear natural Bengali (keeping technical terms, formulas, and numbers exact).',
        input: [
          documentBlock,
          {
            type: 'text',
            text: question
              ? `Extract structured information grounded in this document with special focus on: ${question}`
              : 'Extract the title, document type, key topics, key facts or data rows, definitions, and 3 practice questions strictly grounded in this document.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Document title or inferred heading.' },
              documentType: { type: 'string', description: 'Type such as lecture notes, sheet, report, or slides.' },
              summary: { type: 'string', description: 'Concise 2-3 sentence overview grounded in the document.' },
              keyTopics: {
                type: 'array',
                items: { type: 'string' },
                description: 'Main topics or sections found.',
              },
              keyFacts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    value: { type: 'string' },
                  },
                  required: ['label', 'value'],
                },
                description: 'Important figures, dates, definitions, or table values.',
              },
              practiceQuestions: {
                type: 'array',
                items: { type: 'string' },
                description: 'Up to 3 short study/review questions grounded in the document.',
              },
            },
            required: ['title', 'documentType', 'summary', 'keyTopics', 'keyFacts', 'practiceQuestions'],
          },
        },
      })

      const rawJson = interaction.output_text?.trim() || '{}'
      let structured: unknown = null
      try {
        structured = JSON.parse(rawJson)
      } catch {
        return NextResponse.json(
          { error: 'ফাইল থেকে স্ট্রাকচার্ড ডেটা পার্স করা যায়নি। আবার চেষ্টা করুন।' },
          { status: 502 },
        )
      }

      return NextResponse.json({
        model: DOC_MODEL,
        mode,
        fileName: file.name,
        mimeType,
        structured,
      })
    }

    const promptText =
      mode === 'qa'
        ? `Answer the following question strictly grounded in the uploaded document. If the document does not contain the answer, state that clearly.\n\nQuestion: ${question}`
        : question
          ? `Summarize the key points, takeaways, and important details from this document in clear Bengali with bullet points. Focus especially on: ${question}`
          : 'Summarize this document in clear, well-structured natural Bengali. Include: (1) মূল সারসংক্ষেপ, (2) গুরুত্বপূর্ণ পয়েন্টসমূহ (bullet list), (3) উল্লেখযোগ্য সংখ্যা/সংজ্ঞা/তথ্য (যদি থাকে), এবং (4) দ্রুত রিভিশন টিপস।'

    const interaction = await ai.interactions.create({
      model: DOC_MODEL,
      store: false,
      system_instruction:
        'You are a careful academic reading assistant for Ononno. Ground every claim strictly in the uploaded file. Respond in clean natural Bengali Markdown unless the user asks in another language.',
      input: [
        documentBlock,
        {
          type: 'text',
          text: promptText,
        },
      ],
    })

    const outputText = interaction.output_text?.trim() || ''
    if (!outputText) {
      return NextResponse.json(
        { error: 'ফাইলটি থেকে কোনো উত্তর তৈরি হয়নি।' },
        { status: 502 },
      )
    }

    return NextResponse.json({
      model: DOC_MODEL,
      mode,
      fileName: file.name,
      mimeType,
      text: outputText,
    })
  } catch (error) {
    console.error('[analyze-doc] error:', error)
    const mapped = mapGeminiError(error)
    return NextResponse.json({ error: mapped.message }, { status: mapped.status })
  }
}
