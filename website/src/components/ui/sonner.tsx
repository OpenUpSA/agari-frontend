import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      closeButton
      duration={4000}
      position="top-center"
      toastOptions={{
        classNames: {
          toast: 'bg-white text-gray-900 border shadow-lg dark:bg-gray-900 dark:text-gray-100 !w-96',
          success: '!bg-green-50 !border-green-200 !text-green-800 dark:!bg-green-900/20 dark:!border-green-500/30 dark:!text-green-200',
          error: '!bg-red-50 !border-red-200 !text-red-800 dark:!bg-red-900/20 dark:!border-red-500/30 dark:!text-red-200',
          warning: '!bg-amber-50 !border-amber-200 !text-amber-800 dark:!bg-amber-900/20 dark:!border-amber-500/30 dark:!text-amber-200',
          info: '!bg-blue-50 !border-blue-200 !text-blue-800 dark:!bg-blue-900/20 dark:!border-blue-500/30 dark:!text-blue-200',
        },
      }}
      style={{ width: '384px' }}
      {...props}
    />
  )
}

export { Toaster }
