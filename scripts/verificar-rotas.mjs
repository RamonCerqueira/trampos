const base = new URL(process.argv[2] || 'http://localhost:3816');
const grupos = [
  [200, '/ /login /cadastro /api/saude /api/categorias /api/missoes'],
  [307, '/painel /perfil /missoes /missoes/criar /carteira /chat /notificacoes /admin /admin/kyc /configuracoes /perfil/verificar'],
  [401, '/api/usuarios/me /api/admin/metricas /api/chats /api/notificacoes /api/carteira/saldo /api/missoes/minhas'],
];

for (const [esperado, caminhos] of grupos) {
  for (const caminho of caminhos.split(' ')) {
    try {
      const res = await fetch(new URL(caminho, base), {
        redirect: 'manual', signal: AbortSignal.timeout(10000),
      });
      if (res.status !== esperado) throw Error('HTTP ' + res.status + ', esperado ' + esperado);
      if (esperado === 307) {
        const destino = new URL(res.headers.get('location'), base);
        if (destino.origin !== base.origin || destino.pathname !== '/login') throw Error('Destino inesperado');
      } else if (caminho.startsWith('/api/')) {
        const dados = await res.json();
        if (caminho === '/api/saude') {
          if (dados.banco !== 'conectado' || dados.status !== 'ok') throw Error('API degradada');
          console.log('Provedor configurado', dados.provedorPagamento);
        }
      } else if (!(await res.text()).includes('</html>')) throw Error('HTML incompleto');
      console.log('OK', caminho);
    } catch (erro) {
      console.error('FALHA', caminho, erro.message);
      process.exitCode = 1;
    }
  }
}
