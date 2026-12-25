import {clientePrisma as db} from '@/infraestrutura/bancoDeDados/clientePrisma';
export async function bloqueado(a:string,b:string){
 return !!await db.bloqueio.findFirst({where:{OR:[{autorId:a,alvoId:b},{autorId:b,alvoId:a}]},select:{autorId:true}});
}