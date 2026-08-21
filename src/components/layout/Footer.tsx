const Footer = () => {
  return (
    <footer>
      <div className='text-muted-foreground mx-auto flex size-full max-w-360 items-center justify-between gap-3 px-4 py-3 sm:px-6'>
        <p className='text-sm text-balance'>{`©${new Date().getFullYear()}`} Budget WTF · Camino al verde</p>
        <p className='text-muted-foreground hidden text-sm sm:block'>Cero deuda → empezar a ahorrar</p>
      </div>
    </footer>
  )
}

export default Footer
