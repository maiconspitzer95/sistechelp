import { PoolClient } from 'pg';
import { AuthenticatedUser } from '../../middlewares/auth.js';
import { query } from '../../config/database.js';

export function quantity(value: unknown, allowZero = false, unit='M'): number {
 if(typeof value!=='number'||!Number.isFinite(value)||value < (allowZero?0:0.001)||value>999999999999.999||Math.abs(value*1000-Math.round(value*1000))>0.0001|| (unit!=='M'&&!Number.isInteger(value))) throw new Error('Quantidade inválida para '+unit+' (metros: até 3 casas decimais)');
 return Math.round(value*1000)/1000;
}
export const rounded=(n:number)=>Math.round(n*1000)/1000;
export function unit(value:unknown):string {if(!['UN','M','CX'].includes(String(value)))throw new Error('Unidade de medida obrigatória: UN, M ou CX');return String(value);}

export async function permissions(user: AuthenticatedUser): Promise<string[]> {
  if (user.perfil_codigo === 'master') return ['visualizar','materiais','entradas','ajustes','movimentacoes','relatorios','dispensar'];
  const result = await query(`SELECT DISTINCT p.permissao FROM estoque_permissoes p
    WHERE p.setor_id=$2 OR EXISTS (
      SELECT 1 FROM equipes_atendimento e WHERE e.id=p.grupo_id AND e.ativo
      AND (e.gestor_id=$1 OR EXISTS(SELECT 1 FROM usuarios_equipes ue WHERE ue.equipe_id=e.id AND ue.usuario_id=$1 AND ue.ativo)))`, [user.id,user.setor_id]);
  return result.rows.map(r=>r.permissao);
}

// O chamador deve abrir a transação e efetuar COMMIT somente após concluir a OS.
export async function dispense(client: PoolClient, ticketId: string, technicianId: string,
  deliveries: {material_id: string; quantidade: number}[], justification: string) {
  const order = (await client.query(`SELECT p.*,c.setor_solicitante_id,c.solicitante_id,c.status
    FROM estoque_pedidos p JOIN chamados c ON c.id=p.chamado_id
    WHERE p.chamado_id=$1 FOR UPDATE OF p,c`,[ticketId])).rows[0];
  if (!order) throw new Error('Pedido não encontrado');
  if (order.dispensado_em) return; // Reabertura não permite uma segunda baixa.
  if (order.status === 'cancelado') throw new Error('Pedido cancelado');
  const items = (await client.query('SELECT * FROM estoque_pedido_itens WHERE chamado_id=$1 ORDER BY material_id',[ticketId])).rows;
  if (!items.length) throw new Error('Pedido sem materiais');
  const amounts = new Map<string,number>();
  for (const item of deliveries) {
    if (amounts.has(item.material_id) || !items.some(r=>r.material_id===item.material_id)) throw new Error('Material inválido ou repetido na entrega');
    amounts.set(item.material_id,quantity(item.quantidade,true));
  }
  if (amounts.size !== items.length) throw new Error('Informe a quantidade entregue de todos os materiais');
  if (items.some(r=>amounts.get(r.material_id)! < r.solicitado) && !justification?.trim()) throw new Error('Justifique o atendimento parcial');
  for (const item of items) {
    const amount=amounts.get(item.material_id)!;
    if(amount>item.solicitado) throw new Error('Entrega superior à quantidade solicitada');
    const material=(await client.query('SELECT * FROM estoque_materiais WHERE id=$1 FOR UPDATE',[item.material_id])).rows[0];
    quantity(amount,true,material.unidade);
    if(!material.ativo)throw new Error('Material inativo: '+material.nome);
    if(Number(material.saldo)<amount) throw new Error(`Saldo insuficiente: ${material.codigo} — ${material.nome}`);
    if(amount>0){
      await client.query('UPDATE estoque_materiais SET saldo=saldo-$1 WHERE id=$2',[amount,item.material_id]);
      await client.query(`INSERT INTO estoque_movimentacoes(material_id,tipo,quantidade,saldo_anterior,saldo_posterior,usuario_id,setor_id,solicitante_id,chamado_id,unidade)
        VALUES($1,'dispensacao',$2,$3,$4,$5,$6,$7,$8,$9)`,[item.material_id,-amount,material.saldo,rounded(Number(material.saldo)-amount),technicianId,order.setor_solicitante_id,order.solicitante_id,ticketId,material.unidade]);
    }
    await client.query('UPDATE estoque_pedido_itens SET entregue=$1 WHERE chamado_id=$2 AND material_id=$3',[amount,ticketId,item.material_id]);
  }
  await client.query('UPDATE estoque_pedidos SET dispensado_em=now(),tecnico_id=$2,justificativa_parcial=$3 WHERE chamado_id=$1',[ticketId,technicianId,justification?.trim()||null]);
}
