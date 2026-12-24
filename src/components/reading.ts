import { useEffect, useState, type RefObject } from 'react'

export function useReading(plates: RefObject<(HTMLElement | null)[]>) {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const middle = window.innerHeight / 2
      let i = -1
      plates.current?.forEach((el, k) => {
        if (el && el.getBoundingClientRect().top <= middle) i = k
      })
      setActive(i)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [plates])
  return active
}
