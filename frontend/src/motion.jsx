/* Motion for the site: Lenis smooth scrolling and a few GSAP reveals.
   Everything here is switched off when the visitor asks for reduced motion in their system settings.
   GSAP (with SplitText and ScrollTrigger) is free under the GSAP Standard License; Lenis is MIT. */
import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Starts Lenis once for the whole app and keeps ScrollTrigger in step with it. */
export function startSmoothScroll() {
  if (reducedMotion() || window.__lenis) return
  const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
  window.__lenis = lenis
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
}

/** Scrolls to the top on a page change, without the smooth glide. */
export function jumpToTop() {
  if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true })
  else window.scrollTo(0, 0)
}

/**
 * A heading whose words rise into place one after another, and an optional hand-drawn underline that draws itself.
 * Adapted from the SplitText text animation in React Bits by David Haz (https://github.com/DavidHDev/react-bits,
 * MIT + Commons Clause): same idea (GSAP SplitText, staggered words, fonts awaited first), trimmed to what this site uses.
 */
export function SplitHeading({ as: Tag = 'h1', className = '', children, delay = 0 }) {
  const ref = useRef(null)
  useGSAP(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    let split
    const run = () => {
      split = new SplitText(el, { type: 'words', mask: 'words', ignore: '.scribble svg' })
      gsap.from(split.words, { yPercent: 105, duration: 0.8, ease: 'power3.out', stagger: 0.045, delay })
      const line = el.querySelector('.scribble path')
      if (line) {
        const len = line.getTotalLength()
        gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', delay: delay + 0.55 })
      }
    }
    if (document.fonts?.status === 'loaded') run()
    else document.fonts.ready.then(run)
    return () => split?.revert()
  }, { scope: ref })
  return <Tag ref={ref} className={className}>{children}</Tag>
}

/** Fades and lifts the children marked data-reveal as they scroll into view. */
export function useReveal() {
  const ref = useRef(null)
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.utils.toArray('[data-reveal]', ref.current).forEach((el) => {
      gsap.from(el, { opacity: 0, y: 24, duration: 0.7, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
    })
  }, { scope: ref })
  return ref
}

/** A loose, hand-drawn underline. Put it inside a <span className="scribble">. */
export function Scribble() {
  return (
    <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3 13 C 40 6, 75 16, 110 9 S 170 7, 197 11" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
