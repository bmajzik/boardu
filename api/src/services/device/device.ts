import { db } from 'src/lib/db'

// =========================
// QUERIES
// =========================

export const deviceByDeviceId = ({ deviceId }: { deviceId: string }) => {
  return db.device.findUnique({
    where: { deviceId },
  })
}

// =========================
// MUTATIONS
// =========================

export const registerOrUpdateDevice = async ({
  deviceId,
  deviceInfo,
}: {
  deviceId: string
  deviceInfo?: string | null
}) => {
  const existing = await db.device.findUnique({
    where: { deviceId },
  })

  if (existing) {
    // Update lastSeenAt
    return db.device.update({
      where: { deviceId },
      data: {
        deviceInfo: deviceInfo || existing.deviceInfo,
        lastSeenAt: new Date(),
      },
    })
  }

  // Create new device record
  return db.device.create({
    data: {
      deviceId,
      deviceInfo,
      hasSeenWelcome: false,
    },
  })
}

export const markWelcomeAsSeenWithConsent = async ({
  deviceId,
  consentGiven,
}: {
  deviceId: string
  consentGiven: boolean
}) => {
  return db.device.update({
    where: { deviceId },
    data: {
      hasSeenWelcome: true,
      consentGivenAt: consentGiven ? new Date() : null,
    },
  })
}
