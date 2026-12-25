import {dados,renderizar,type Params} from './carregar';
export async function generateMetadata(x:Params){return (await dados(x,'')).meta}
export default async function Page(x:Params){return renderizar(x,'')}