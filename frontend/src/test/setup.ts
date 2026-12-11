import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'

import { localeProvider } from '../utils/currency'

beforeEach(() => {
  localeProvider.getTimeZone = () => 'UTC'
  localeProvider.getLanguage = () => 'en-US'
})
