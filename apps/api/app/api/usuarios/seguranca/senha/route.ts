import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { clientePrisma as prisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '@/infraestrutura/logs/logger';
import { validarToken as verificarToken } from '@/infraestrutura/seguranca/jwt';

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ mensagem: 'Não autorizado' }, { status: 401 });

    const payload = verificarToken(token);
    const { senhaAtual, novaSenha } = await req.json();

    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub }
    });

    if (!usuario) return NextResponse.json({ mensagem: 'Usuário não encontrado' }, { status: 404 });

    const senhaOk = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaOk) {
      return NextResponse.json({ mensagem: 'Senha atual incorreta' }, { status: 400 });
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { senha: senhaHash }
    });

    logger.info('Senha alterada com sucesso', { usuarioId: usuario.id });
    return NextResponse.json({ mensagem: 'Senha alterada com sucesso' });

  } catch (err: any) {
    logger.error('Erro ao alterar senha', { erro: err.message });
    return NextResponse.json({ mensagem: 'Erro interno no servidor' }, { status: 500 });
  }
}
