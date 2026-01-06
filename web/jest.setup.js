/**
 * Jest setup file for web tests
 * This runs before each test file
 */

// Mock the storage utility to use a simple in-memory implementation instead of Capacitor
jest.mock('src/utils/storage')
