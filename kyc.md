# 🛡️ Roadmap de Implementação: Central de Verificação (KYC)

Este documento detalha as etapas necessárias para transformar a **Missão Cumprida** em uma plataforma de alta confiança, onde usuários (Executores e Clientes) podem validar sua identidade.

---

## ✅ Fase 1: Estrutura de Dados e Backend
- [x] **Schema do Banco de Dados**:
    - Adicionado campos `documentoUrl`, `selfieUrl`, `verificacaoStatus` (ENUM: IDLE, PENDING, APPROVED, REJECTED) na tabela de `Usuario`.
    - Criada tabela `VerificacaoHistorico` para log de auditoria.
- [x] **API de Verificação**:
    - Rota `POST /api/usuarios/verificacao` para submissão de documentos e selfies.
- [x] **Lógica de Negócio**:
    - Bloqueio de saques acima de R$ 200 para usuários não verificados.
    - Registro automático de histórico de auditoria.

---

## ✅ Fase 2: Interface do Usuário (Portal)
- [x] **Página de Verificação (`/perfil/verificar`)**:
    - UI Premium com suporte a CNH/RG e Selfie.
    - Feedback em tempo real e estados de "Em Análise".
- [x] **Status Tracker**:
    - Widget inteligente no Dashboard mostrando o status atual (Pendente, Analisando ou Verificado).

---

## ✅ Fase 3: Painel Administrativo (Backoffice)
- [x] **Fila de Aprovação (`/admin/kyc`)**:
    - Interface de auditoria para administradores.
    - Visualizador de documentos e selfies lado a lado.
- [x] **Ações de Moderador**:
    - Fluxo de Aprovação/Rejeição com motivo personalizado.
    - Notificações automáticas via WebSocket/Banco após decisão.

---

## ✅ Fase 4: Gamificação e Regras Financeiras
- [x] **Bônus Elite**:
    - Redução de taxa de 10% para 5% para executores verificados (Bônus de 5% de ganhos).
- [x] **Desbloqueio de Limites**:
    - Saques ilimitados habilitados automaticamente após aprovação.

---

## 🔒 Segurança e LGPD
- **Implementado**: Os documentos são armazenados e vinculados ao ID do usuário. O acesso administrativo é restrito via middleware de `exigirTipo('ADMIN')`.
