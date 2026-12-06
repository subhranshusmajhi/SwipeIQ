import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export function Experience() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const page = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const sectionById = new Map([
      ['top', 'discovery'],
      ['iridescence', 'iridescence'],
      ['holographic-studio', 'holographic'],
      ['networks', 'networks'],
      ['payment-flow', 'flow'],
      ['directory', 'finder'],
      ['costs', 'compare'],
      ['compare', 'compare'],
      ['calculators', 'compare'],
      ['finder', 'finder'],
      ['discovery-hub', 'finder'],
      ['connectivity', 'connectivity'],
      ['education', 'flow'],
      ['convergence', 'closing'],
    ])

    const sections = Array.from(sectionById, ([id]) => document.getElementById(id)).filter(
      (section): section is HTMLElement => !!section,
    )

    const observer = new IntersectionObserver(
      (entries) => {
        const active = entries.find((entry) => entry.isIntersecting)
        if (active) page.dataset.scene = sectionById.get(active.target.id)
      },
      { rootMargin: '-24% 0px -58% 0px' },
    )
    for (const section of sections) observer.observe(section)

    const updateProgress = () => {
      const height = page.scrollHeight - window.innerHeight
      page.style.setProperty('--scroll-progress', String(height > 0 ? window.scrollY / height : 0))
    }
    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress, { passive: true })

    const ctx = gsap.context(() => {
      if (reduced) return

      for (const art of document.querySelectorAll<HTMLElement>('.network-chapter-art img')) {
        gsap.fromTo(
          art,
          { yPercent: 6 },
          {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: art.closest('.network-chapter') ?? art,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        )
      }

      const convergence = document.querySelector<HTMLElement>('#convergence .convergence-art')
      if (convergence) {
        const imgs = convergence.querySelectorAll('img')
        if (imgs.length === 4) {
          gsap.fromTo(
            imgs[0],
            { xPercent: 18, rotate: -18 },
            {
              xPercent: 4,
              rotate: -11,
              ease: 'none',
              scrollTrigger: { trigger: convergence, start: 'top bottom', end: 'center center', scrub: 0.7 },
            },
          )
          gsap.fromTo(
            imgs[3],
            { xPercent: -18, rotate: 18 },
            {
              xPercent: -4,
              rotate: 11,
              ease: 'none',
              scrollTrigger: { trigger: convergence, start: 'top bottom', end: 'center center', scrub: 0.7 },
            },
          )
        }
      }
    })

    const pointerEffects = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    const buttons = document.querySelectorAll<HTMLElement>('.studio-copy .button, .guidance-closing .button')
    const unbindButtons = Array.from(buttons, (button) => {
      const move = (event: PointerEvent) => {
        if (!pointerEffects.matches || event.pointerType !== 'mouse') return
        const bounds = button.getBoundingClientRect()
        const x = Math.max(-6, Math.min(6, (event.clientX - bounds.x - bounds.width / 2) * 0.12))
        const y = Math.max(-4, Math.min(4, (event.clientY - bounds.y - bounds.height / 2) * 0.12))
        button.style.setProperty('--button-pull-x', x + 'px')
        button.style.setProperty('--button-pull-y', y + 'px')
      }
      const reset = () => {
        button.style.removeProperty('--button-pull-x')
        button.style.removeProperty('--button-pull-y')
      }
      button.addEventListener('pointermove', move, { passive: true })
      button.addEventListener('pointerleave', reset)
      return () => {
        reset()
        button.removeEventListener('pointermove', move)
        button.removeEventListener('pointerleave', reset)
      }
    })

    return () => {
      ctx.revert()
      observer.disconnect()
      for (const unbind of unbindButtons) unbind()
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
      delete page.dataset.scene
      page.style.removeProperty('--scroll-progress')
    }
  }, [])

  return <div className="site-progress" aria-hidden="true" />
}
