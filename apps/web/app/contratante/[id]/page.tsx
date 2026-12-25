import {
  dados,
  renderizar,
  type Params,
} from '../../(portal)/perfil/[id]/carregar';
export async function generateMetadata(x: Params) {
  return (await dados(x, 'CLIENTE')).meta;
}
export default async function Page(x: Params) {
  return renderizar(x, 'CLIENTE');
}
