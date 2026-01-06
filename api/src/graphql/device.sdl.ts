export const schema = gql`
  type Device {
    id: String!
    deviceId: String!
    deviceInfo: String
    hasSeenWelcome: Boolean!
    consentGivenAt: DateTime
    firstSeenAt: DateTime!
    lastSeenAt: DateTime!
  }

  type Query {
    deviceByDeviceId(deviceId: String!): Device @skipAuth
  }

  type Mutation {
    registerOrUpdateDevice(deviceId: String!, deviceInfo: String): Device!
      @skipAuth

    markWelcomeAsSeenWithConsent(
      deviceId: String!
      consentGiven: Boolean!
    ): Device! @skipAuth
  }
`
