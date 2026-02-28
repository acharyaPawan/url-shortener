import { useEffect, useState } from 'react'

type RateLimitCountdown = {
  isActive: boolean
  remainingSeconds: number
}

export const useRateLimitCountdown = (initialSeconds: number | null): RateLimitCountdown => {
  const [remainingSeconds, setRemainingSeconds] = useState(0)

  useEffect(() => {
    if (!initialSeconds || initialSeconds <= 0) {
      setRemainingSeconds(0)
      return
    }

    setRemainingSeconds(initialSeconds)
  }, [initialSeconds])

  useEffect(() => {
    if (remainingSeconds <= 0) return

    const timerId = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [remainingSeconds])

  return {
    isActive: remainingSeconds > 0,
    remainingSeconds,
  }
}
