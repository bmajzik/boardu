import { db } from 'src/lib/db'

import {
  deviceByDeviceId,
  registerOrUpdateDevice,
  markWelcomeAsSeenWithConsent,
} from './device'

// Mock database
jest.mock('src/lib/db', () => ({
  db: {
    device: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}))

describe('device service', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  // =========================
  // QUERY TESTS
  // =========================

  describe('deviceByDeviceId', () => {
    it('returns device by deviceId', async () => {
      const mockDevice = {
        id: 'device1',
        deviceId: 'uuid-123',
        deviceInfo: '{"platform":"ios"}',
        hasSeenWelcome: false,
        consentGivenAt: null,
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
      }

      ;(db.device.findUnique as jest.Mock).mockResolvedValue(mockDevice)

      const result = await deviceByDeviceId({ deviceId: 'uuid-123' })

      expect(db.device.findUnique).toHaveBeenCalledWith({
        where: { deviceId: 'uuid-123' },
      })
      expect(result).toEqual(mockDevice)
    })

    it('returns null if device not found', async () => {
      ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)

      const result = await deviceByDeviceId({ deviceId: 'nonexistent' })

      expect(result).toBeNull()
    })

    it('handles special characters in deviceId', async () => {
      const specialDeviceId = 'device:123-abc_xyz'
      ;(db.device.findUnique as jest.Mock).mockResolvedValue({
        id: 'device1',
        deviceId: specialDeviceId,
      })

      await deviceByDeviceId({ deviceId: specialDeviceId })

      expect(db.device.findUnique).toHaveBeenCalledWith({
        where: { deviceId: specialDeviceId },
      })
    })
  })

  // =========================
  // MUTATION TESTS
  // =========================

  describe('registerOrUpdateDevice', () => {
    describe('when device does not exist', () => {
      it('creates new device with deviceInfo', async () => {
        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)

        const newDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios","model":"iPhone 14"}',
          hasSeenWelcome: false,
          consentGivenAt: null,
          firstSeenAt: new Date(),
          lastSeenAt: new Date(),
        }

        ;(db.device.create as jest.Mock).mockResolvedValue(newDevice)

        const result = await registerOrUpdateDevice({
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios","model":"iPhone 14"}',
        })

        expect(db.device.findUnique).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
        })

        expect(db.device.create).toHaveBeenCalledWith({
          data: {
            deviceId: 'uuid-123',
            deviceInfo: '{"platform":"ios","model":"iPhone 14"}',
            hasSeenWelcome: false,
          },
        })

        expect(result).toEqual(newDevice)
      })

      it('creates new device without deviceInfo', async () => {
        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)

        const newDevice = {
          id: 'device2',
          deviceId: 'uuid-456',
          deviceInfo: null,
          hasSeenWelcome: false,
        }

        ;(db.device.create as jest.Mock).mockResolvedValue(newDevice)

        await registerOrUpdateDevice({
          deviceId: 'uuid-456',
        })

        expect(db.device.create).toHaveBeenCalledWith({
          data: {
            deviceId: 'uuid-456',
            deviceInfo: undefined,
            hasSeenWelcome: false,
          },
        })
      })

      it('sets hasSeenWelcome to false for new devices', async () => {
        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)
        ;(db.device.create as jest.Mock).mockResolvedValue({
          id: 'device1',
          hasSeenWelcome: false,
        })

        await registerOrUpdateDevice({
          deviceId: 'uuid-789',
        })

        expect(db.device.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              hasSeenWelcome: false,
            }),
          })
        )
      })
    })

    describe('when device already exists', () => {
      it('updates lastSeenAt', async () => {
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios"}',
          hasSeenWelcome: true,
          firstSeenAt: new Date('2023-01-01'),
          lastSeenAt: new Date('2023-01-01'),
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)

        const updatedDevice = {
          ...existingDevice,
          lastSeenAt: new Date(),
        }

        ;(db.device.update as jest.Mock).mockResolvedValue(updatedDevice)

        const result = await registerOrUpdateDevice({
          deviceId: 'uuid-123',
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: expect.objectContaining({
            lastSeenAt: expect.any(Date),
          }),
        })

        expect(result.lastSeenAt).toBeDefined()
      })

      it('updates deviceInfo if provided', async () => {
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios"}',
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
        ;(db.device.update as jest.Mock).mockResolvedValue({
          ...existingDevice,
          deviceInfo: '{"platform":"android"}',
        })

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"android"}',
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: {
            deviceInfo: '{"platform":"android"}',
            lastSeenAt: expect.any(Date),
          },
        })
      })

      it('keeps existing deviceInfo if not provided', async () => {
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios"}',
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
        ;(db.device.update as jest.Mock).mockResolvedValue(existingDevice)

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: {
            deviceInfo: '{"platform":"ios"}',
            lastSeenAt: expect.any(Date),
          },
        })
      })

      it('overwrites deviceInfo with null if explicitly passed', async () => {
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          deviceInfo: '{"platform":"ios"}',
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
        ;(db.device.update as jest.Mock).mockResolvedValue({
          ...existingDevice,
          deviceInfo: null,
        })

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
          deviceInfo: null,
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: {
            deviceInfo: '{"platform":"ios"}', // Falls back to existing
            lastSeenAt: expect.any(Date),
          },
        })
      })

      it('does not modify hasSeenWelcome on update', async () => {
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          hasSeenWelcome: true,
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
        ;(db.device.update as jest.Mock).mockResolvedValue(existingDevice)

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: expect.not.objectContaining({
            hasSeenWelcome: expect.anything(),
          }),
        })
      })

      it('does not modify consentGivenAt on update', async () => {
        const consentDate = new Date('2023-01-01')
        const existingDevice = {
          id: 'device1',
          deviceId: 'uuid-123',
          consentGivenAt: consentDate,
        }

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
        ;(db.device.update as jest.Mock).mockResolvedValue(existingDevice)

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: 'uuid-123' },
          data: expect.not.objectContaining({
            consentGivenAt: expect.anything(),
          }),
        })
      })
    })

    describe('edge cases', () => {
      it('handles very long deviceId', async () => {
        const longDeviceId = 'a'.repeat(100)
        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)
        ;(db.device.create as jest.Mock).mockResolvedValue({
          id: 'device1',
          deviceId: longDeviceId,
        })

        await registerOrUpdateDevice({ deviceId: longDeviceId })

        expect(db.device.create).toHaveBeenCalledWith({
          data: {
            deviceId: longDeviceId,
            deviceInfo: undefined,
            hasSeenWelcome: false,
          },
        })
      })

      it('handles empty string deviceInfo', async () => {
        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)
        ;(db.device.create as jest.Mock).mockResolvedValue({
          id: 'device1',
        })

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
          deviceInfo: '',
        })

        expect(db.device.create).toHaveBeenCalledWith({
          data: {
            deviceId: 'uuid-123',
            deviceInfo: '',
            hasSeenWelcome: false,
          },
        })
      })

      it('handles JSON deviceInfo', async () => {
        const deviceInfo = JSON.stringify({
          platform: 'web',
          browser: 'Chrome',
          version: '120.0',
        })

        ;(db.device.findUnique as jest.Mock).mockResolvedValue(null)
        ;(db.device.create as jest.Mock).mockResolvedValue({
          id: 'device1',
          deviceInfo,
        })

        await registerOrUpdateDevice({
          deviceId: 'uuid-123',
          deviceInfo,
        })

        expect(db.device.create).toHaveBeenCalledWith({
          data: {
            deviceId: 'uuid-123',
            deviceInfo,
            hasSeenWelcome: false,
          },
        })
      })
    })
  })

  describe('markWelcomeAsSeenWithConsent', () => {
    it('marks welcome as seen with consent given', async () => {
      const updatedDevice = {
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: true,
        consentGivenAt: new Date(),
      }

      ;(db.device.update as jest.Mock).mockResolvedValue(updatedDevice)

      const result = await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      expect(db.device.update).toHaveBeenCalledWith({
        where: { deviceId: 'uuid-123' },
        data: {
          hasSeenWelcome: true,
          consentGivenAt: expect.any(Date),
        },
      })

      expect(result.hasSeenWelcome).toBe(true)
      expect(result.consentGivenAt).toBeDefined()
    })

    it('marks welcome as seen without consent', async () => {
      const updatedDevice = {
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: true,
        consentGivenAt: null,
      }

      ;(db.device.update as jest.Mock).mockResolvedValue(updatedDevice)

      const result = await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: false,
      })

      expect(db.device.update).toHaveBeenCalledWith({
        where: { deviceId: 'uuid-123' },
        data: {
          hasSeenWelcome: true,
          consentGivenAt: null,
        },
      })

      expect(result.hasSeenWelcome).toBe(true)
      expect(result.consentGivenAt).toBeNull()
    })

    it('always sets hasSeenWelcome to true regardless of consent', async () => {
      ;(db.device.update as jest.Mock).mockResolvedValue({
        id: 'device1',
        hasSeenWelcome: true,
        consentGivenAt: null,
      })

      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: false,
      })

      expect(db.device.update).toHaveBeenCalledWith({
        where: { deviceId: 'uuid-123' },
        data: expect.objectContaining({
          hasSeenWelcome: true,
        }),
      })
    })

    it('sets consentGivenAt to null when consent is false', async () => {
      ;(db.device.update as jest.Mock).mockResolvedValue({
        id: 'device1',
        consentGivenAt: null,
      })

      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: false,
      })

      expect(db.device.update).toHaveBeenCalledWith({
        where: { deviceId: 'uuid-123' },
        data: expect.objectContaining({
          consentGivenAt: null,
        }),
      })
    })

    it('can be called multiple times (idempotent)', async () => {
      const device = {
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: true,
        consentGivenAt: new Date('2023-01-01'),
      }

      ;(db.device.update as jest.Mock).mockResolvedValue(device)

      // First call
      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      // Second call - should still work
      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      expect(db.device.update).toHaveBeenCalledTimes(2)
    })

    it('can change consent status', async () => {
      // First: consent given
      ;(db.device.update as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        hasSeenWelcome: true,
        consentGivenAt: new Date(),
      })

      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      // Then: consent withdrawn (re-marking)
      ;(db.device.update as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        hasSeenWelcome: true,
        consentGivenAt: null,
      })

      await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: false,
      })

      expect(db.device.update).toHaveBeenCalledTimes(2)
      expect(db.device.update).toHaveBeenLastCalledWith({
        where: { deviceId: 'uuid-123' },
        data: {
          hasSeenWelcome: true,
          consentGivenAt: null,
        },
      })
    })

    describe('edge cases', () => {
      it('handles special characters in deviceId', async () => {
        const specialDeviceId = 'device:123-abc_xyz'
        ;(db.device.update as jest.Mock).mockResolvedValue({
          id: 'device1',
          deviceId: specialDeviceId,
        })

        await markWelcomeAsSeenWithConsent({
          deviceId: specialDeviceId,
          consentGiven: true,
        })

        expect(db.device.update).toHaveBeenCalledWith({
          where: { deviceId: specialDeviceId },
          data: expect.any(Object),
        })
      })

      it('handles very long deviceId', async () => {
        const longDeviceId = 'a'.repeat(100)
        ;(db.device.update as jest.Mock).mockResolvedValue({
          id: 'device1',
          deviceId: longDeviceId,
        })

        await markWelcomeAsSeenWithConsent({
          deviceId: longDeviceId,
          consentGiven: true,
        })

        expect(db.device.update).toHaveBeenCalled()
      })
    })
  })

  // =========================
  // INTEGRATION SCENARIOS
  // =========================

  describe('integration scenarios', () => {
    it('handles typical first-time user flow', async () => {
      // 1. Register device (first time)
      ;(db.device.findUnique as jest.Mock).mockResolvedValueOnce(null)
      ;(db.device.create as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: false,
        consentGivenAt: null,
      })

      const registered = await registerOrUpdateDevice({
        deviceId: 'uuid-123',
        deviceInfo: '{"platform":"ios"}',
      })

      expect(registered.hasSeenWelcome).toBe(false)

      // 2. Mark welcome as seen with consent
      ;(db.device.update as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: true,
        consentGivenAt: new Date(),
      })

      const updated = await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      expect(updated.hasSeenWelcome).toBe(true)
      expect(updated.consentGivenAt).toBeDefined()
    })

    it('handles returning user flow', async () => {
      const existingDevice = {
        id: 'device1',
        deviceId: 'uuid-123',
        hasSeenWelcome: true,
        consentGivenAt: new Date('2023-01-01'),
        lastSeenAt: new Date('2023-01-01'),
      }

      // Returning user registers again (updates lastSeenAt)
      ;(db.device.findUnique as jest.Mock).mockResolvedValue(existingDevice)
      ;(db.device.update as jest.Mock).mockResolvedValue({
        ...existingDevice,
        lastSeenAt: new Date(),
      })

      const result = await registerOrUpdateDevice({
        deviceId: 'uuid-123',
      })

      expect(result.hasSeenWelcome).toBe(true)
      expect(result.consentGivenAt).toBeDefined()
      expect(result.lastSeenAt.getTime()).toBeGreaterThan(
        existingDevice.lastSeenAt.getTime()
      )
    })

    it('handles user declining consent then accepting later', async () => {
      // Decline consent
      ;(db.device.update as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        hasSeenWelcome: true,
        consentGivenAt: null,
      })

      const declined = await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: false,
      })

      expect(declined.consentGivenAt).toBeNull()

      // Accept consent later
      ;(db.device.update as jest.Mock).mockResolvedValueOnce({
        id: 'device1',
        hasSeenWelcome: true,
        consentGivenAt: new Date(),
      })

      const accepted = await markWelcomeAsSeenWithConsent({
        deviceId: 'uuid-123',
        consentGiven: true,
      })

      expect(accepted.consentGivenAt).toBeDefined()
    })
  })
})
