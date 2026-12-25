import type { ReactNode, Ref } from 'react'

/** The edge of the ground, over the top of whatever it is in. */
export function Wave() {
  return (
    <svg aria-hidden="true" viewBox="0 0 430 14" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[calc(100%-1px)] h-[14px] w-full">
      <path d="M0 9C52 2 96 3 150 7s98 6 150 1 86-6 130 1v5H0Z" fill="var(--color-bg)" />
      <path d="M0 9C52 2 96 3 150 7s98 6 150 1 86-6 130 1" fill="none" stroke="var(--color-line)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** The dark ground with its waved edge: whatever a screen lets you read or press below the water (Mergulho §2). */
export function Shore({ children, className = '', ref }: { children: ReactNode; className?: string; ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref} data-ashore className={`relative bg-bg px-5 ${className}`}>
      <Wave />
      {children}
    </section>
  )
}
