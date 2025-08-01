import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/utils/utils'
import React from 'react'

const textVariants = cva('', {
  variants: {
    variant: {
      h1: 'text-4xl font-bold leading-10',
      h2: 'text-3xl font-semibold leading-9',
      h3: 'text-2xl font-semibold leading-8',
      h4: 'text-xl font-semibold leading-7',
      lead: 'text-xl leading-7 text-muted-foreground',
      large: 'text-lg font-semibold leading-7',
      p: 'text-base leading-7',
      body: 'text-base leading-6',
      'body-medium': 'text-base font-medium leading-6',
      small: 'text-sm leading-5',
      muted: 'text-sm leading-5 text-muted-foreground',
    },
    size: {
      xs: 'text-xs',
      sm: 'text-sm',
      base: 'text-base',
      lg: 'text-lg',
      xl: 'text-xl',
      '2xl': 'text-2xl',
      '3xl': 'text-3xl',
      '4xl': 'text-4xl',
      '5xl': 'text-5xl',
      '6xl': 'text-6xl',
      '7xl': 'text-7xl',
      '8xl': 'text-8xl',
      '9xl': 'text-9xl',
    },
    weight: {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
      extrabold: 'font-extrabold',
    },
    leading: {
      '4': 'leading-4',
      '5': 'leading-5',
      '6': 'leading-6',
      '7': 'leading-7',
      '8': 'leading-8',
      '9': 'leading-9',
      '10': 'leading-10',
      none: 'leading-none',
    },
  },
  defaultVariants: {},
})

const variantTagMapping = {
  h1: 'div',
  h2: 'div',
  h3: 'div',
  h4: 'div',
  lead: 'p',
  large: 'p',
  p: 'p',
  body: 'span',
  'body-medium': 'span',
  small: 'span',
  muted: 'span',
} as const

export interface TextProps extends React.HTMLAttributes<HTMLElement>, VariantProps<typeof textVariants> {
  asChild?: boolean
  as?: React.ElementType
}

const Text = React.forwardRef<HTMLElement, TextProps>(
  ({ className, variant, size, weight, leading, as, asChild = false, ...props }, ref) => {
    // console.log(cn(textVariants({ variant, size, weight, leading, className })));
    const Comp = asChild ? Slot : as || (variant && variantTagMapping[variant]) || 'span'
    return (
      <Comp
        className={cn(textVariants({ variant, size, weight, leading, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Text.displayName = 'Text'

export { Text, textVariants }
