export function Rodape() {
  return (
    <footer className="w-full border-t border-gray-200 bg-black py-6 px-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-gray-500">
          © {new Date().getFullYear()} Missão Cumprida. Todos os direitos reservados.
        </p>
        <nav className="flex gap-6">
          <a href="#" className="text-xs text-gray-500 hover:text-blue-600 transition-colors">Ajuda</a>
          <a href="#" className="text-xs text-gray-500 hover:text-blue-600 transition-colors">Termos</a>
          <a href="#" className="text-xs text-gray-500 hover:text-blue-600 transition-colors">Privacidade</a>
        </nav>
      </div>
    </footer>
  );
}
