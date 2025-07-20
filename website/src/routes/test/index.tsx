import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/test/')({
  component: TestScreen,
})

function TestScreen() {
  return (
    <div className="flex font-sans">

      <div className="flex-1 flex flex-col justify-center items-center p-8">
        
        <div className="max-w-sm w-full">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-8" style={{
              backgroundImage: 'url(/logo-horizontal.svg)',
              backgroundSize: '70.6px 32.7px',
              width: 70.6, height: 32.7,
            }}></div>
          </div>
          <h1 className="text-3xl font-semibold text-center mb-6">Just testing</h1>

          <p className="text-xs text-gray-500 text-center mt-4">
          <Link to='/'>
            <Button variant={'outline'}>
              ←&nbsp;&nbsp;Go back
            </Button>
          </Link>
          </p>

        </div>
      </div>
      <div
        className="w-1/3 md:flex flex-col h-screen hidden ornament-scroll"
        style={{
          backgroundImage: 'url(/ornament.png)',
          backgroundRepeat: 'repeat-y',
          backgroundPosition: 'right 0px',
          backgroundSize: '454px 720.5px',
        }}
      ></div>
    </div>
  )
}
