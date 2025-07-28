// import { Link } from "@tanstack/react-router";

function Logo() {
  return (
    <div className="flex justify-center mb-6">
      <div
        className="w-16 h-8"
        style={{
          backgroundImage: 'url(/logo-horizontal.svg)',
          backgroundSize: '70.6px 32.7px',
          width: 70.6,
          height: 32.7,
        }}
      ></div>
    </div>
  );
}

function Title() {
  return <h1 className="text-3xl font-semibold text-center mb-6">Login to AGARI</h1>;
}

function LoginForm() {
  return (
    <div className="space-y-4">
      <input
        type="email"
        placeholder="ernestjust@howard.udu"
        // disabled
        className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
      />
      {/* <Link to='/test'> */}
      <button className="w-full bg-[#348f41] text-white py-2 rounded-md">Continue</button>
      {/* </Link> */}
    </div>
  );
}

function Footer() {
  return (
    <>
      <p className="text-xs text-gray-500 text-center mt-4">
        By continuing, you agree to AGARI’s <a href="#" className="underline">Privacy Policy</a>
      </p>
      <p className="text-xs text-gray-500 text-center mt-2">
        No account? Request access contact your <a href="#" className="underline">National Health Service</a>
      </p>
    </>
  );
}

function DecorativePanel() {
  return (
    <div
      className="w-1/3 md:flex flex-col h-screen hidden"
      style={{
        backgroundImage: 'url(/ornament.png)',
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top right',
        backgroundSize: '454px 720.5px',
      }}
    ></div>
  );
}

export function LoginScreen() {
  return (
    <div className="flex font-sans">
      <div className="flex-1 flex flex-col justify-center items-center p-8">
        <div className="max-w-sm w-full">
          <Logo />
          <Title />
          <LoginForm />
          <Footer />
        </div>
      </div>
      <DecorativePanel />
    </div>
  );
}
