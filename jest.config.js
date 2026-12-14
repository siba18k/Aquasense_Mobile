module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  moduleNameMapper: {
    '^@/lib/(.*)$': '<rootDir>/app/lib/$1',
    '^@/utils/(.*)$': '<rootDir>/app/utils/$1',
    '^@/hooks/(.*)$': '<rootDir>/app/hooks/$1',
    '^@/components/(.*)$': '<rootDir>/app/components/$1',
  },
  transform: {
    '^.+\\.jsx?$': [
      'babel-jest',
      {
        babelrc: false,
        configFile: false,
        presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
      },
    ],
  },
  collectCoverageFrom: [
    'app/utils/sans241.js',
    'app/lib/campus.js',
  ],
};
