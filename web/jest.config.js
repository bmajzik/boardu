// More info at https://redwoodjs.com/docs/project-configuration-dev-test-build

const config = {
  rootDir: '../',
  preset: '@redwoodjs/testing/config/jest/web',
  setupFilesAfterEnv: ['<rootDir>/web/jest.setup.js'],
  coveragePathIgnorePatterns: [
    '<rootDir>/web/src/utils/storage.js',
    '\\.stories\\.(js|jsx|ts|tsx)$',
    '\\.styles\\.(js|jsx|ts|tsx)$',
    '<rootDir>/web/src/graphql/',
    '/index\\.(js|jsx|ts|tsx)$',
  ],
}

module.exports = config
