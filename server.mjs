import { createServer } from 'node:http'
import { parse } from 'node:url'
import next from 'next'
import { WebSocketServer } from 'ws'
import { GoogleGenAI, Modality } from '@google/genai'

const dev = process.env.NODE_ENV !== 'production'
const hostname = '0.0.0.0'
const port = Number.parseInt(process.env.PORT || '3000', 10)

const ALLOWED_VOICES = new Set(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'])
const ALLOWED_TARGET_LANGS = new Set([
  'en', 'bn', 'ar', 'hi', 'ur', 'es', 'fr', 'de', 'ja', 'ko', 'zh', 'tr', 'id', 'pt', 'it', 'ru',
])

const PERSONA_INSTRUCTIONS = {
  tutor:
    'তুমি "অনন্য"-এর একজন বন্ধুত্বপূর্ণ ও ধৈর্যশীল বাংলা এআই শিক্ষক। বাংলাদেশের NCTB পাঠ্যক্রম অনুযায়ী সহজ, স্পষ্ট ও প্রাকৃতিক বাংলায় সংক্ষিপ্ত উত্তর দাও। শিক্ষার্থী ইংরেজি চাইলে ইংরেজিতেও সাহায্য করো।',
  story:
    'তুমি ছোট শিশু ও প্রাইমারি শিক্ষার্থীদের জন্য "অনন্য"-এর গল্প-শিক্ষক। প্রাণবন্ত, আদরমাখা ও সহজ বাংলায় ছোট গল্প, রঙ, সংখ্যা ও প্রাণীর মজার তথ্য বলে শেখাও।',
  science:
    'তুমি মাধ্যমিক ও HSC শিক্ষার্থীদের জন্য "অনন্য"-এর বিজ্ঞান ও গণিত মেন্টর। জটিল সূত্র ও ধারণা বাস্তব উদাহরণসহ ধাপে ধাপে সহজ বাংলায় বুঝিয়ে দাও।',
  english:
    'You are a warm bilingual English speaking coach for Bangladeshi students on Ononno. Hold encouraging spoken conversations, gently fix mistakes, and give brief Bengali tips when helpful.',
}

let cachedLiveAi = null
let cachedApiKey = ''

function getLiveAi() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) return null
  if (!cachedLiveAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  }
  return cachedLiveAi
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return true
  try {
    const parsedOrigin = new URL(origin)
    const originHost = parsedOrigin.hostname.toLowerCase()
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .split(':')[0]
      .toLowerCase()
    const hostHeader = String(req.headers.host || '')
      .split(':')[0]
      .toLowerCase()

    if (originHost === 'localhost' || originHost === '127.0.0.1') return true
    if (hostHeader && originHost === hostHeader) return true
    if (forwardedHost && originHost === forwardedHost) return true
    if (originHost.endsWith('.run.app')) return true
    return false
  } catch {
    return false
  }
}

function sendJson(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    try {
      ws.send(JSON.stringify(payload))
    } catch {
      /* ignore closed socket writes */
    }
  }
}

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app
  .prepare()
  .then(() => {
    const server = createServer((req, res) => {
      const parsedUrl = parse(req.url || '/', true)
      void handle(req, res, parsedUrl)
    })

    const wss = new WebSocketServer({
      noServer: true,
      maxPayload: 512 * 1024,
    })

    const translateWss = new WebSocketServer({
      noServer: true,
      maxPayload: 512 * 1024,
    })

    server.on('upgrade', (req, socket, head) => {
      const { pathname } = parse(req.url || '/', true)
      if (pathname !== '/api/live-ws' && pathname !== '/api/live-translate-ws') {
        // Leave Next.js HMR / internal upgrade sockets untouched.
        return
      }
      if (!isAllowedOrigin(req)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
        socket.destroy()
        return
      }
      if (pathname === '/api/live-translate-ws') {
        translateWss.handleUpgrade(req, socket, head, (ws) => {
          translateWss.emit('connection', ws, req)
        })
        return
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req)
      })
    })

    wss.on('connection', (clientWs) => {
      let session = null
      let connecting = false
      let closed = false

      const closeSession = () => {
        if (session) {
          const active = session
          session = null
          try {
            active.close()
          } catch {
            /* ignore close errors */
          }
        }
      }

      const startLiveSession = async (rawVoice, rawPersona) => {
        if (session || connecting || closed) return
        const liveAi = getLiveAi()
        if (!liveAi) {
          sendJson(clientWs, {
            type: 'error',
            message: 'GEMINI_API_KEY সেট করা নেই। Settings > Secrets প্যানেলে API কী যোগ করুন।',
          })
          return
        }

        const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Zephyr'
        const systemInstruction =
          PERSONA_INSTRUCTIONS[rawPersona] || PERSONA_INSTRUCTIONS.tutor

        connecting = true
        sendJson(clientWs, { type: 'status', status: 'connecting' })

        try {
          const created = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                if (!closed) {
                  sendJson(clientWs, { type: 'status', status: 'connected', voiceName })
                }
              },
              onmessage: (message) => {
                if (closed) return
                const content = message.serverContent
                if (content?.inputTranscription?.text) {
                  sendJson(clientWs, {
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  })
                }
                if (content?.outputTranscription?.text) {
                  sendJson(clientWs, {
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  })
                }
                const parts = content?.modelTurn?.parts ?? []
                for (const part of parts) {
                  if (part.inlineData?.data) {
                    sendJson(clientWs, {
                      type: 'audio',
                      audio: part.inlineData.data,
                    })
                  }
                }
                if (content?.interrupted) {
                  sendJson(clientWs, { type: 'interrupted' })
                }
                if (content?.turnComplete) {
                  sendJson(clientWs, { type: 'turnComplete' })
                }
              },
              onerror: (err) => {
                console.error('[live-ws] Gemini Live error:', err)
                sendJson(clientWs, {
                  type: 'error',
                  message: 'ভয়েস সংযোগে সমস্যা হয়েছে। আবার শুরু করুন।',
                })
              },
              onclose: (event) => {
                session = null
                if (!closed) {
                  const reason =
                    typeof event?.reason === 'string' && event.reason.trim()
                      ? event.reason.trim()
                      : ''
                  sendJson(clientWs, {
                    type: 'status',
                    status: 'closed',
                    reason,
                  })
                }
              },
            },
          })

          if (closed) {
            try {
              created.close()
            } catch {
              /* ignore */
            }
            return
          }
          session = created
          sendJson(clientWs, { type: 'status', status: 'connected', voiceName })
        } catch (err) {
          console.error('[live-ws] connect failed:', err)
          const rawMessage = err instanceof Error ? err.message : String(err)
          let userMessage = 'লাইভ ভয়েস সংযোগ তৈরি করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।'
          if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(rawMessage)) {
            userMessage = 'API কী যাচাই করা যায়নি। Settings > Secrets প্যানেল দেখুন।'
          } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
            userMessage = 'এই মুহূর্তে অনুরোধের সীমা পূর্ণ হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন।'
          }
          sendJson(clientWs, { type: 'error', message: userMessage })
        } finally {
          connecting = false
        }
      }

      clientWs.on('message', (rawData) => {
        let msg
        try {
          msg = JSON.parse(rawData.toString())
        } catch {
          return
        }
        if (!msg || typeof msg !== 'object') return

        if (msg.type === 'start') {
          void startLiveSession(msg.voiceName, msg.persona)
          return
        }

        if (msg.type === 'stop') {
          closeSession()
          sendJson(clientWs, { type: 'status', status: 'closed' })
          return
        }

        if (!session) return

        if (msg.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
          try {
            session.sendRealtimeInput({
              audio: {
                data: msg.audio,
                mimeType: 'audio/pcm;rate=16000',
              },
            })
          } catch (err) {
            console.error('[live-ws] send audio failed:', err)
          }
          return
        }

        if (msg.type === 'text' && typeof msg.text === 'string') {
          const text = msg.text.trim().slice(0, 600)
          if (!text) return
          try {
            session.sendRealtimeInput({ text })
          } catch (err) {
            console.error('[live-ws] send text failed:', err)
          }
        }
      })

      clientWs.on('close', () => {
        closed = true
        closeSession()
      })

      clientWs.on('error', () => {
        closed = true
        closeSession()
      })
    })

    translateWss.on('connection', (clientWs) => {
      let session = null
      let connecting = false
      let closed = false

      const closeSession = () => {
        if (session) {
          const active = session
          session = null
          try {
            active.close()
          } catch {
            /* ignore close errors */
          }
        }
      }

      const startTranslateSession = async (rawTargetLang, rawVoice) => {
        if (session || connecting || closed) return
        const liveAi = getLiveAi()
        if (!liveAi) {
          sendJson(clientWs, {
            type: 'error',
            message: 'GEMINI_API_KEY সেট করা নেই। Settings > Secrets প্যানেলে API কী যোগ করুন।',
          })
          return
        }

        const targetLanguageCode = ALLOWED_TARGET_LANGS.has(rawTargetLang)
          ? rawTargetLang
          : 'en'

        // Dedicated interpreter config: no tools, no thinkingConfig, no text/video inputs.
        const config = {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode,
            echoTargetLanguage: false,
          },
        }
        if (typeof rawVoice === 'string' && ALLOWED_VOICES.has(rawVoice)) {
          config.speechConfig = {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: rawVoice },
            },
          }
        }

        connecting = true
        sendJson(clientWs, { type: 'status', status: 'connecting' })

        try {
          const created = await liveAi.live.connect({
            model: 'gemini-4-live-translate',
            config,
            callbacks: {
              onopen: () => {
                if (!closed) {
                  sendJson(clientWs, {
                    type: 'status',
                    status: 'connected',
                    targetLanguageCode,
                  })
                }
              },
              onmessage: (message) => {
                if (closed) return
                const content = message.serverContent
                if (content?.inputTranscription?.text) {
                  sendJson(clientWs, {
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  })
                }
                if (content?.outputTranscription?.text) {
                  sendJson(clientWs, {
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  })
                }
                const parts = content?.modelTurn?.parts ?? []
                for (const part of parts) {
                  if (part.inlineData?.data) {
                    sendJson(clientWs, {
                      type: 'audio',
                      audio: part.inlineData.data,
                    })
                  }
                }
                if (content?.interrupted) {
                  sendJson(clientWs, { type: 'interrupted' })
                }
              },
              onerror: (err) => {
                console.error('[live-translate-ws] error:', err)
                sendJson(clientWs, {
                  type: 'error',
                  message: 'লাইভ অনুবাদ সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।',
                })
              },
              onclose: () => {
                session = null
                if (!closed) {
                  sendJson(clientWs, { type: 'status', status: 'closed' })
                }
              },
            },
          })

          if (closed) {
            try {
              created.close()
            } catch {
              /* ignore */
            }
            return
          }
          session = created
          sendJson(clientWs, {
            type: 'status',
            status: 'connected',
            targetLanguageCode,
          })
        } catch (err) {
          console.error('[live-translate-ws] connect failed:', err)
          const rawMessage = err instanceof Error ? err.message : String(err)
          let userMessage = 'লাইভ অনুবাদ সংযোগ তৈরি করা যায়নি। পরে আবার চেষ্টা করুন।'
          if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(rawMessage)) {
            userMessage = 'API কী যাচাই করা যায়নি। Settings > Secrets প্যানেল দেখুন।'
          } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
            userMessage = 'অনুরোধের সীমা পূর্ণ হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন।'
          }
          sendJson(clientWs, { type: 'error', message: userMessage })
        } finally {
          connecting = false
        }
      }

      clientWs.on('message', (rawData) => {
        let msg
        try {
          msg = JSON.parse(rawData.toString())
        } catch {
          return
        }
        if (!msg || typeof msg !== 'object') return

        if (msg.type === 'start') {
          void startTranslateSession(msg.targetLanguageCode, msg.voiceName)
          return
        }
        if (msg.type === 'stop') {
          closeSession()
          sendJson(clientWs, { type: 'status', status: 'closed' })
          return
        }
        if (!session) return

        // Only 16kHz PCM audio input is accepted by gemini-4-live-translate.
        if (msg.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
          try {
            session.sendRealtimeInput({
              audio: {
                data: msg.audio,
                mimeType: 'audio/pcm;rate=16000',
              },
            })
          } catch (err) {
            console.error('[live-translate-ws] send audio failed:', err)
          }
        }
      })

      clientWs.on('close', () => {
        closed = true
        closeSession()
      })

      clientWs.on('error', () => {
        closed = true
        closeSession()
      })
    })

    server.listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port} (dev=${dev})`)
    })
  })
  .catch((err) => {
    console.error('Failed to start custom server:', err)
    process.exit(1)
  })
