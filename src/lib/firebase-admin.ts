import admin from 'firebase-admin'

const hasFirebaseAdminConfig = Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
    process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
    process.env.FIREBASE_PRIVATE_KEY?.trim()
)

// Already initialized কিনা check করো
if (!admin.apps.length && hasFirebaseAdminConfig) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
    })
} else if (!admin.apps.length) {
    console.warn('[firebase-admin] FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY not set — push notifications disabled')
}

// FCM token এ notification পাঠাও
export async function sendPushNotification({
    token,
    title,
    body,
    data,
}: {
    token: string
    title: string
    body: string
    data?: Record<string, string>
}) {
    if (!admin.apps.length) {
        return { success: false, error: 'Firebase Admin not configured' }
    }
    try {
        const message = {
            notification: { title, body },
            data: data || {},
            token,
        }

        const response = await admin.messaging().send(message)
        return { success: true, messageId: response }
    } catch (error) {
        console.error('Push notification error:', error)
        return { success: false, error }
    }
}

// Multiple tokens এ notification পাঠাও
export async function sendPushToMultiple({
    tokens,
    title,
    body,
    data,
}: {
    tokens: string[]
    title: string
    body: string
    data?: Record<string, string>
}) {
    if (!admin.apps.length) {
        return { success: false, error: 'Firebase Admin not configured' }
    }
    try {
        const message = {
            notification: { title, body },
            data: data || {},
            tokens,
        }

        const response = await admin.messaging().sendEachForMulticast(message)
        return {
            success: true,
            successCount: response.successCount,
            failureCount: response.failureCount,
        }
    } catch (error) {
        console.error('Push multicast error:', error)
        return { success: false, error }
    }
}

export default admin
