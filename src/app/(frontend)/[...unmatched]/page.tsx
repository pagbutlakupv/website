import { notFound } from 'next/navigation'

/**
 * Catches URLs that match no other route, so they show the custom 404 page.
 * A root `not-found.tsx` can't do this because the frontend and admin have separate root layouts.
 */
export default function UnmatchedPage() {
  notFound()
}
