import { Router, Route } from '@redwoodjs/router'

const Routes = () => {
  return (
    <Router>
      <Route path="/privacy-policy" page={PrivacyPolicyPage} name="privacyPolicy" />
      <Route path="/" page={HomePage} name="home" />
      <Route path="/game/{id}" page={GamePage} name="game" />
      <Route path="/in-game/{id}" page={InGamePage} name="inGame" />
      <Route notfound page={NotFoundPage} />
    </Router>
  )
}

export default Routes
