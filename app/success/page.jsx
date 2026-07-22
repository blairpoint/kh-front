import { redirect } from 'next/navigation'

export default async function Success({ searchParams }) {
  const { session_id } = await searchParams

  if (!session_id)
    throw new Error('Please provide a valid session_id (`cs_test_...`)')

  // Logical separation: Retrieve the status from the backend API instead of importing stripe directly
  const apiEndpoint = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3003'
  const response = await fetch(`${apiEndpoint}/api/checkout_sessions?session_id=${encodeURIComponent(session_id)}`, {
    cache: 'no-store'
  })

  if (!response.ok) {
    throw new Error('Failed to verify checkout session status from backend.')
  }

  const session = await response.json()
  const { status, customer_details } = session
  const customerEmail = customer_details?.email

  if (status === 'open') {
    return redirect('/')
  }

  if (status === 'complete') {
    return (
      <section id="success">
        <p>
          We appreciate your business! A confirmation email will be sent to{' '}
          {customerEmail}. If you have any questions, please email{' '}
          <a href="mailto:orders@example.com">orders@example.com</a>.
        </p>
      </section>
    )
  }
}