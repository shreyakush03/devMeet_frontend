import { Link, useLocation } from 'react-router-dom'
import AuthCard from './AuthCard'
import ResendVerification from './ResendVerification'

const CheckEmail = () => {
  const emailId = useLocation().state?.emailId // missing on a direct visit

  return (
    <AuthCard title="Check your email">
      {emailId ? (
        <p className="text-center">
          We&apos;ve sent a verification link to <strong className="break-all">{emailId}</strong>. Open it to activate your account.
        </p>
      ) : (
        <p className="text-center">Open the verification link we emailed you. Need a new one? Enter your email address.</p>
      )}
      <p className="text-center text-sm">It can take a minute to arrive. Check your spam folder too.</p>
      <ResendVerification emailId={emailId} />
      <p className="text-center">Already verified? <Link to="/login" className="link link-primary">Login</Link></p>
    </AuthCard>
  )
}

export default CheckEmail
