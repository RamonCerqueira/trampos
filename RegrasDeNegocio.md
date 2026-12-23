🧠 📜 REGRAS DE NEGÓCIO — TRAMPOS (PRODUÇÃO)
🧩 1. MODELO FUNDAMENTAL DA PLATAFORMA

A plataforma opera como um marketplace de serviços sob demanda, com 3 entidades centrais:

👤 Cliente (quem solicita)
💼 Executor (quem realiza)
🧾 Missão (unidade de trabalho)
📌 Regra base do sistema

Toda missão deve ter valor, escopo, localização, prazo e status rastreável do início ao fim.

🔄 2. CICLO DE VIDA DA MISSÃO (STATE MACHINE OFICIAL)

Toda missão segue estados obrigatórios:

DRAFT (opcional interno)
→ OPEN
→ ASSIGNED
→ IN_PROGRESS
→ SUBMITTED
→ COMPLETED
→ PAID
→ CLOSED

ou

→ CANCELLED
→ DISPUTED
→ REFUNDED
📌 Regras de transição
OPEN → ASSIGNED: quando um executor aceita ou é selecionado
ASSIGNED → IN_PROGRESS: quando executor inicia formalmente
IN_PROGRESS → SUBMITTED: quando executor envia prova
SUBMITTED → COMPLETED: quando cliente aprova OU auto-approve por timeout
COMPLETED → PAID: liberação financeira
PAID → CLOSED: encerramento final
🚨 Regra crítica

Nenhuma missão pode pular estados.

💰 3. REGRAS FINANCEIRAS (CARTEIRA REAL)
💳 3.1 Escrow obrigatório
Todo pagamento é retido pela plataforma antes da execução
Cliente não paga diretamente ao executor
💸 3.2 Liberação de pagamento

Pagamento só é liberado se:

missão status = COMPLETED
não houver disputa ativa
prazo de contestação expirado OU aprovado pelo cliente
🧾 3.3 Comissão da plataforma

Aplicada no momento do pagamento:

padrão: 10% a 20%
pode variar por:
categoria
reputação
volume
🏦 3.4 Saque do executor

Regras:

saldo mínimo configurável (ex: R$ 20)
saque via PIX
prazo de liquidação: T+0 a T+2 dias úteis
antifraude pode reter temporariamente
🚫 3.5 Bloqueio financeiro

Pode ocorrer por:

disputa aberta
suspeita de fraude
comportamento anômalo
chargeback bancário
👤 4. REGRAS DO CLIENTE
➕ 4.1 Criação de missão

Obrigatório:

título objetivo
descrição detalhada
valor fixo (sem ambiguidades)
localização válida
prazo definido
⚠️ 4.2 Validação automática

Sistema pode rejeitar missão se:

valor muito abaixo do mercado (anti exploração)
descrição vaga
comportamento suspeito
❌ 4.3 Cancelamento
Antes de aceitar executor:
livre
Depois de aceito:
taxa de cancelamento pode ser aplicada
impacto na reputação
⭐ 4.4 Avaliação obrigatória
Cliente deve avaliar executor após conclusão
Não pode ser editada depois de enviada
💼 5. REGRAS DO EXECUTOR
📥 5.1 Aceitação de missão
Ao aceitar, executor assume compromisso legal dentro da plataforma
Missão sai do pool público imediatamente
⏱️ 5.2 SLA de resposta
executor deve iniciar contato em até X minutos
falha pode gerar:
reatribuição automática
penalidade de reputação
📸 5.3 Prova de execução (obrigatório)

Tipos aceitos:

foto
geolocalização
confirmação do cliente
upload de evidência
🚫 5.4 Cancelamento pelo executor

Regras rígidas:

antes de iniciar: permitido
depois de iniciar: penalidade
recorrência: suspensão automática
⭐ 5.5 Reputação

Afeta:

ranking no marketplace
prioridade de missões
limite de missões simultâneas
🛒 6. MARKETPLACE (NÚCLEO DO SISTEMA)
📊 6.1 Ordenação de missões

Ranking baseado em:

proximidade
valor
urgência
reputação do cliente
taxa de conclusão histórica
⚡ 6.2 Missões urgentes

Podem ter:

destaque visual
prioridade de entrega para executores
preço dinâmico (premium)
🔁 6.3 Reexposição automática

Se não aceitas:

missão retorna ao topo periodicamente
pode ganhar boost de visibilidade
🛡️ 7. SEGURANÇA E CONFIANÇA
🔐 7.1 Níveis de verificação
nível 1: telefone
nível 2: documento
nível 3: biometria/selfie + validação
🚨 7.2 Sistema anti-fraude

Detecta:

padrão de cancelamentos
comportamento suspeito de pagamento
repetição de contas
localização incoerente
⚖️ 7.3 Sistema de disputa

Fluxo:

usuário abre disputa
missão entra em estado DISPUTED
análise automática + manual
decisão:
liberar pagamento
reembolsar cliente
divisão parcial
📈 8. REPUTAÇÃO (CORE DO ECOSSISTEMA)
⭐ cálculo

Inclui:

avaliações médias
taxa de conclusão
cancelamentos
tempo de resposta
disputas
📊 impacto
ranking no marketplace
acesso a missões melhores
limites operacionais
🔁 9. REGRAS DE ENGAGEMENT (RETENÇÃO)
🔔 notificações obrigatórias
nova missão perto
missão aceita
pagamento liberado
disputa aberta
🎯 lógica de recomendação
histórico de execuções
categorias preferidas
localização ativa
💥 10. REGRAS DE CRESCIMENTO
🎁 referral system
cliente indica executor
executor indica cliente
ambos podem ganhar bônus
💰 boosts pagos
missão pode ser promovida
executor pode pagar para destaque
🚨 11. REGRAS CRÍTICAS (NÃO NEGOCIÁVEIS)

Se isso falhar, o sistema quebra:

escrow obrigatório
reputação real
prova de execução
controle de cancelamento
sistema de disputa
🧠 RESUMO EXECUTIVO

Esse sistema é:

Um marketplace financeiro de trabalho sob demanda com escrow, reputação e validação de execução.