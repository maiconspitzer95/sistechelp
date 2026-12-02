"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.askAssistant = askAssistant;
const database_js_1 = require("../../config/database.js");
const extensions_controller_js_1 = require("../extensions/extensions.controller.js");
async function askAssistant(req, res) {
    try {
        const { question } = req.body;
        const user = req.user;
        if (!question || question.trim().length === 0) {
            return res.status(400).json({ error: 'Pergunta não informada' });
        }
        const qLower = question.toLowerCase().trim();
        // 0. Consulta Prioritária à Lista Oficial de Ramais da Santa Casa (Se for pergunta de ramal/contato)
        const ramalResult = await (0, extensions_controller_js_1.searchRamalForChip)(question);
        if (ramalResult) {
            return res.json(ramalResult);
        }
        if (/(solicit|pedir|pedido|mais de um material)/.test(qLower) && /(material|mouse|toner|teclado|pedido)/.test(qLower)) {
            return res.json({ reply: 'Para solicitar materiais, acesse Portal Principal > Pedidos. Selecione seu setor, procure o material pelo código ou nome e informe a quantidade. Você pode usar + Adicionar Material para pedir vários itens na mesma OS. Acompanhe a entrega e converse com a T.I. pelo chat do chamado.', suggestions: ['Como acompanhar meu pedido?'] });
        }
        // 0. Saudação e Apresentação Oficial do Chip
        if (qLower === 'oi' ||
            qLower === 'olá' ||
            qLower === 'ola' ||
            qLower === 'bom dia' ||
            qLower === 'boa tarde' ||
            qLower === 'boa noite' ||
            qLower.startsWith('oi ') ||
            qLower.startsWith('olá ') ||
            qLower.startsWith('ola ') ||
            qLower.includes('quem é você') ||
            qLower.includes('quem e voce') ||
            qLower.includes('qual o seu nome') ||
            qLower.includes('qual seu nome') ||
            qLower.includes('seu nome') ||
            qLower.includes('chip')) {
            return res.json({
                reply: `Olá, ${user.nome.split(' ')[0]}! Eu sou o **Chip**, assistente virtual do SIC da **Santa Casa de Pelotas**! 👋\n\nEstou aqui para tirar dúvidas, orientar sobre sistemas, equipamentos ou te ajudar a abrir chamados para **TI**, **Comunicação e Marketing** ou **Manutenção**. Como posso te apoiar hoje?`,
                suggestions: [
                    'Meu computador não liga',
                    'Preciso solicitar uma arte para divulgação',
                    'Ar-condicionado estragou',
                    'Solicitar novo login',
                ],
            });
        }
        // 1. Consulta ao andamento de chamados do usuário logado
        if (qLower.includes('meus chamado') ||
            qLower.includes('meu chamado') ||
            qLower.includes('andamento') ||
            qLower.includes('status') ||
            qLower.includes('sc-')) {
            const myTicketsRes = await (0, database_js_1.query)(`SELECT c.id, c.protocolo, c.titulo, c.status, c.created_at, cat.nome as categoria_nome,
                tec.nome as tecnico_nome, ea.nome as grupo_nome
         FROM chamados c
         JOIN categorias cat ON cat.id = c.categoria_id
         LEFT JOIN usuarios tec ON tec.id = c.tecnico_id
         LEFT JOIN equipes_atendimento ea ON ea.id = c.grupo_atendimento_id
         WHERE c.solicitante_id = $1
         ORDER BY c.created_at DESC
         LIMIT 3`, [user.id]);
            if (myTicketsRes.rows.length === 0) {
                return res.json({
                    reply: `Olá ${user.nome}! Você não possui nenhum chamado em aberto no momento. Se precisar de suporte com TI, Manutenção ou Comunicação, posso te ajudar a abrir um agora!`,
                    action: 'open_ticket',
                    suggestions: ['Meu computador não liga', 'Preciso solicitar uma arte', 'Ar-condicionado estragou'],
                });
            }
            const listStr = myTicketsRes.rows
                .map((t) => {
                const statusMap = {
                    aberto: 'Aberto (na fila de triagem)',
                    em_triagem: 'Em triagem',
                    em_atendimento: `Em atendimento com ${t.tecnico_nome || t.grupo_nome || 'a equipe responsável'}`,
                    aguardando_usuario: 'Aguardando suas informações adicionais',
                    aguardando_terceiro: 'Aguardando suporte terceiro',
                    resolvido: 'Resolvido (aguardando sua confirmação)',
                    concluido: 'Concluído',
                    cancelado: 'Cancelado',
                };
                return `• **${t.protocolo}** — *${t.titulo}* [${t.grupo_nome || t.categoria_nome}]\n  Status: ${statusMap[t.status] || t.status}`;
            })
                .join('\n\n');
            return res.json({
                reply: `Localizei seus chamados recentes na Santa Casa de Pelotas:\n\n${listStr}\n\nVocê pode clicar no chamado na sua lista para ver a conversa completa com a equipe responsável.`,
                tickets: myTicketsRes.rows,
                suggestions: ['Consultar meus chamados', 'Abrir novo chamado', 'Como encontrar o VNC?'],
            });
        }
        // 2. Orientação para Comunicação e Marketing
        if (qLower.includes('arte') ||
            qLower.includes('divulga') ||
            qLower.includes('marketing') ||
            qLower.includes('comunica') ||
            qLower.includes('banner') ||
            qLower.includes('cartaz') ||
            qLower.includes('material gráfico') ||
            qLower.includes('material grafico') ||
            qLower.includes('campanha') ||
            qLower.includes('folder') ||
            qLower.includes('panfleto') ||
            qLower.includes('post') ||
            qLower.includes('rede social') ||
            qLower.includes('redes sociais') ||
            qLower.includes('comunicação visual')) {
            return res.json({
                reply: `📢 **Solicitação para Comunicação e Marketing:**\n\nPara pedidos de divulgação, confecção de artes gráficas, campanhas internas ou comunicação institucional:\n\n1. Selecione a categoria **"Comunicação e Marketing"** no SIC.\n2. Informe o **Título do Chamado** (ex: *Solicitação de arte para campanha de vacinação*).\n3. Descreva detalhadamente o objetivo, público-alvo, prazos e formato desejado.\n4. O chamado será encaminhado diretamente para a fila da equipe de **Comunicação e Marketing**!`,
                action: 'open_ticket_marketing',
                categoria_slug: 'marketing',
                suggestions: ['Abrir chamado de Comunicação e Marketing', 'Consultar meus chamados'],
            });
        }
        // 3. Orientação para Manutenção Predial
        if (qLower.includes('ar condicionado') ||
            qLower.includes('ar-condicionado') ||
            qLower.includes('estragou') ||
            qLower.includes('quebrado') ||
            qLower.includes('vazamento') ||
            qLower.includes('torneira') ||
            qLower.includes('lâmpada') ||
            qLower.includes('lampada') ||
            qLower.includes('luz queimada') ||
            qLower.includes('tomada') ||
            qLower.includes('fechadura') ||
            qLower.includes('porta emperrada') ||
            qLower.includes('janela') ||
            qLower.includes('pintura') ||
            qLower.includes('encanamento') ||
            qLower.includes('infiltração') ||
            qLower.includes('infiltracao') ||
            qLower.includes('manutenção') ||
            qLower.includes('manutencao') ||
            qLower.includes('reparo predial') ||
            qLower.includes('conserto')) {
            return res.json({
                reply: `🔧 **Solicitação para a Equipe de Manutenção:**\n\nPara reparos prediais, instalações elétricas, hidráulicas, mobiliário ou problemas estruturais:\n\n1. Selecione a categoria **"Manutenção"** no SIC.\n2. Informe o **Título do Chamado** (ex: *Ar-condicionado não está funcionando*).\n3. Na descrição, relate o problema e a **localização exata** do equipamento ou sala.\n4. O chamado será direcionado imediatamente para a equipe de **Manutenção** da Santa Casa!`,
                action: 'open_ticket_manutencao',
                categoria_slug: 'manutencao',
                suggestions: ['Abrir chamado de Manutenção', 'Consultar meus chamados'],
            });
        }
        // 4. Orientação para Hardware e Rede / Computador que não liga (TI)
        if (qLower.includes('não liga') ||
            qLower.includes('nao liga') ||
            qLower.includes('computador não liga') ||
            qLower.includes('pc não liga') ||
            qLower.includes('tela preta') ||
            qLower.includes('ponto de rede') ||
            qLower.includes('sem internet') ||
            qLower.includes('cabo de rede') ||
            qLower.includes('teclado') ||
            qLower.includes('mouse') ||
            qLower.includes('estabilizador') ||
            qLower.includes('nobreak')) {
            return res.json({
                reply: `🖥️ **Problema de Computador / Hardware:**\n\n1. **Verificação rápida:** Certifique-se de que os cabos de energia e do monitor estão bem firmes na tomada ou régua.\n2. Se o computador continuar sem ligar ou responder, abra um chamado na categoria **"Hardware e Rede"**.\n3. O chamado será direcionado diretamente para a equipe técnica de **Tecnologia da Informação (TI)** para atendimento presencial no seu setor!`,
                action: 'open_ticket_hardware',
                categoria_slug: 'hardware-rede',
                suggestions: ['Abrir chamado de Hardware e Rede', 'Como encontrar o VNC?', 'Consultar meus chamados'],
            });
        }
        // 5. Orientação de VNC
        if (qLower.includes('vnc') || qLower.includes('ip') || qLower.includes('acesso remoto') || qLower.includes('identificação do computador')) {
            return res.json({
                reply: `💻 **Como encontrar o VNC ou IP do seu computador:**\n\n1. Olhe no canto inferior direito da tela (perto do relógio do Windows).\n2. Procure pelo ícone azul com a letra **"V"** ou um desenho de monitor.\n3. Passe o mouse por cima ou clique com o botão direito: o endereço IP aparecerá (ex: **10.0.14.45** ou **TI-BC-02**).\n4. Se não encontrar perto do relógio, clique no menu Iniciar e digite **"VNC"**.\n\nInforme esse número ao abrir seu chamado para que a TI possa realizar o acesso remoto!`,
                action: 'open_ticket_software',
                categoria_slug: 'software',
                suggestions: ['Abrir chamado de Software', 'Problema na impressora', 'Consultar meus chamados'],
            });
        }
        // 6. Orientação de Impressora / Luz Vermelha
        if (qLower.includes('impressora') ||
            qLower.includes('luz vermelha') ||
            qLower.includes('não imprime') ||
            qLower.includes('papel preso') ||
            qLower.includes('toner')) {
            return res.json({
                reply: `🖨️ **Problemas comuns com impressora:**\n\n1. **Luz vermelha piscando?** Abra a tampa frontal e certifique-se de que não há papel preso nos roletes e que o toner está bem travado.\n2. **Reinicialização:** Desligue no botão de energia, aguarde 10 segundos e ligue novamente.\n3. **Cabo de rede:** Verifique se o cabo azul conectado atrás da impressora está firme com as luzes verde/laranja acesas.\n\nSe continuar travada, posso abrir um chamado de **Hardware e Rede** direto para a equipe de TI ir até o seu setor!`,
                action: 'open_ticket_hardware',
                categoria_slug: 'hardware-rede',
                suggestions: ['Abrir chamado de Hardware e Rede', 'Como encontrar o VNC?', 'Consultar meus chamados'],
            });
        }
        // 7. Solicitação de Logins
        if (qLower.includes('login') || qLower.includes('senha') || qLower.includes('novo usuario') || qLower.includes('acesso') || qLower.includes('cadastrar funcionario')) {
            return res.json({
                reply: `👤 **Como solicitar novos logins ou acessos:**\n\n1. Utilize a opção **"Solicitar Login"** no menu inicial do SIC.\n2. Você pode incluir mais de um funcionário no mesmo chamado através do botão **"Adicionar Colaborador"**.\n3. Tenha em mãos o Nome Completo, R.E. e o setor do colaborador.\n4. O chamado será encaminhado para a equipe de **Tecnologia da Informação (TI)**.`,
                action: 'open_ticket_login',
                categoria_slug: 'solicitar-login',
                suggestions: ['Abrir Solicitação de Login', 'Como encontrar o VNC?', 'Problema na impressora'],
            });
        }
        // 8. Orientação de Relatório
        if (qLower.includes('relatório') || qLower.includes('relatorio') || qLower.includes('extração de dados') || qLower.includes('extracao de dados')) {
            return res.json({
                reply: "📊 **Como solicitar Relatórios ou Extração de Dados:**\n\n1. Acesse a categoria **\"Relatório\"** no SIC.\n2. Preencha o **Título do Relatório** e o **Sistema ou Módulo de Origem** (ex.: SISHOS / PEP — Módulo de Internação).\n3. Descreva detalhadamente **o que é necessário para o relatório** e, se houver, os **filtros necessários** (período, setor, convênio, etc.).\n4. O chamado será direcionado imediatamente para a fila da TI!",
                action: 'open_ticket_relatorio',
                categoria_slug: 'relatorio',
                suggestions: ['Abrir chamado de Relatório', 'Como encontrar o VNC?', 'Consultar meus chamados'],
            });
        }
        // 9. Proposta de Novo Software
        if (qLower.includes('novo software') ||
            qLower.includes('novo programa') ||
            qLower.includes('novo sistema') ||
            qLower.includes('desenvolver software') ||
            qLower.includes('automação') ||
            qLower.includes('automacao')) {
            return res.json({
                reply: "🚀 **Como propor um Novo Software ou Automação:**\n\n1. Selecione a opção **\"Novo Software\"** no SIC.\n2. Preencha os 3 campos da proposta:\n   • **Descreva o Novo Software:** funcionalidades e problema a resolver;\n   • **Como o Processo Funciona Atualmente:** rotina atual do setor;\n   • **Benefícios Esperados para a Santa Casa:** ganhos de eficiência e tempo.\n3. O chamado será encaminhado para a equipe de desenvolvimento da TI!",
                action: 'open_ticket_novo_software',
                categoria_slug: 'novo-programa',
                suggestions: ['Abrir chamado de Novo Software', 'Como encontrar o VNC?', 'Consultar meus chamados'],
            });
        }
        // 10. Pesquisa na Base de Conhecimento do SIC
        const kbExact = await (0, database_js_1.query)(`SELECT titulo, conteudo, resumo
       FROM base_conhecimento
       WHERE ativo = true AND (
         titulo ILIKE $1 OR conteudo ILIKE $1 OR resumo ILIKE $1
       )
       LIMIT 1`, [`%${qLower}%`]);
        let art = kbExact.rows[0];
        if (!art) {
            const words = qLower.split(/\s+/).filter((w) => w.length > 2);
            for (const w of words) {
                if (['como', 'para', 'onde', 'qual', 'quando', 'fazer', 'esta', 'está', 'tenho', 'pode'].includes(w))
                    continue;
                const wRes = await (0, database_js_1.query)(`SELECT titulo, conteudo, resumo
           FROM base_conhecimento
           WHERE ativo = true AND (
             titulo ILIKE $1 OR conteudo ILIKE $1 OR $2 = ANY(palavras_chave)
           )
           LIMIT 1`, [`%${w}%`, w]);
                if (wRes.rows.length > 0) {
                    art = wRes.rows[0];
                    break;
                }
            }
        }
        if (art) {
            return res.json({
                reply: `💡 **${art.titulo}**\n\n${art.conteudo}`,
                suggestions: ['Abrir um chamado de suporte', 'Como encontrar o VNC?', 'Consultar meus chamados'],
            });
        }
        // 11. Resposta padrão inteligente com sugestões dos grupos da Santa Casa
        return res.json({
            reply: "Não encontrei uma resposta exata para a sua dúvida na minha base de conhecimento, mas as equipes da Santa Casa de Pelotas estão prontas para te atender!\n\nVocê gostaria de abrir um chamado agora? Escolha o setor responsável abaixo:",
            action: 'open_ticket',
            suggestions: [
                'Abrir chamado de Software (TI)',
                'Abrir chamado de Hardware e Rede (TI)',
                'Comunicação e Marketing',
                'Manutenção Predial',
                'Solicitar Login de acesso',
            ],
        });
    }
    catch (error) {
        console.error('Erro no assistente Chip:', error);
        return res.status(500).json({ error: 'Erro ao processar mensagem do assistente' });
    }
}
