export function DecorativePanel() {
  return (
    <div
      className="w-1/3 md:flex flex-col h-screen hidden sticky top-0"
      style={{
        backgroundImage: 'url(/ornament.png)',
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top right',
        backgroundSize: '454px 720.5px',
        backgroundAttachment: 'fixed',
      }}
    />
  );
}
