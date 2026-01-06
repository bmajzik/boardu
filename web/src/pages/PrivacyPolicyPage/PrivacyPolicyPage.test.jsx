// Mock react-i18next to avoid warnings
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
  }),
}))

import { render } from '@redwoodjs/testing/web'

import PrivacyPolicyPage from './PrivacyPolicyPage'

describe('PrivacyPolicyPage', () => {
  it('renders successfully', () => {
    expect(() => {
      render(<PrivacyPolicyPage />)
    }).not.toThrow()
  })
})
