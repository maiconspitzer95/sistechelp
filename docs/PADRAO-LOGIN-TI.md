# Padrão de tela de login — T.I. Santa Casa de Pelotas

Estilo aprovado em 11/11/2026 no SIC (Sistema Integrado de Chamados). Usar como padrão nas telas de login dos demais sistemas da T.I.

Este arquivo substitui o `Logos e Avatares/CONTEXTO-LOGIN-SIC.md` como referência de estilo: o contexto antigo descreve a primeira versão (Chip fora do cartão, ícones flutuantes), que foi alterada.

## Implementação de referência

Projeto `C:\Users\maicon\Documents\Projetos\sistechelp` (React + Vite + Tailwind), commit `6f45a79`:

| Arquivo | O que é |
|---|---|
| `client/src/pages/auth/LoginPage.tsx` | Tela (estrutura, camada SVG do fundo, efeitos de ponteiro) |
| `client/src/pages/auth/LoginPage.css` | Todos os estilos, isolados sob a classe `.sic-login` |
| `client/src/utils/fundoAgua.ts` | Efeito de água em WebGL, reutilizável: `iniciarFundoAgua({ canvas, imagem, intensidade, brilho })` devolve a função de parada |
| `client/src/assets/login/` | `fundo-base.jpg`, `logo-santa-casa.png`, `chip-corpo.png`, `chip-avatar.png` |

Para outro projeto: copiar esses arquivos e adaptar. Em projeto sem React, o `login.html` e o `fundo-agua.js` da pasta `Logos e Avatares` são a versão em HTML puro da primeira versão; aplicar por cima as mudanças descritas abaixo.

## Visual

- **Fundo:** azul-noite bem escuro e limpo. Imagem base (`fundo-base.jpg`) coberta por um véu radial escuro, com só um leve clarão atrás do cartão. Sem ícones flutuantes. Por cima, discretas (opacidade 0,55): luz correndo em trilhas de circuito nas laterais e poucas partículas subindo.
- **Cartão:** um único cartão central de vidro fosco ("liquid glass"), largura máxima 640px, cantos de 22px, `backdrop-filter: blur(20px) saturate(150%)`, borda clara fina e sombra profunda.
- **Duas colunas dentro do cartão:** formulário à esquerda; mascote de corpo inteiro à direita (coluna de 232px, imagem com 372px de altura), com divisória sutil, brilho ciano atrás e sombra de contato no chão. O mascote fica **dentro** do cartão, nunca fora.
- **Telas com menos de 700px:** uma coluna só (máx. 380px); o mascote vira avatar redondo de 84px no topo, dentro do cartão, com bolinha verde de "online".
- **Coluna do formulário, em ordem:** logo branco da Santa Casa (170px), sigla do sistema (título), nome completo do sistema, subtítulo, campos Usuário e Senha com ícone à esquerda e botão de mostrar senha, linha "Lembrar usuário" + "Esqueceu a senha?", botão "Entrar", mensagem. Rodapé abaixo do cartão: "Santa Casa de Pelotas / Tecnologia da Informação, versão X".
- **Fonte:** Segoe UI (do sistema), funciona na rede interna sem internet.

### Cores

| Uso | Valor |
|---|---|
| Fundo base | `#01040e` |
| Vidro do cartão | `rgba(14, 32, 78, 0.52)` |
| Vidro dos campos | `rgba(8, 22, 58, 0.55)` |
| Borda do vidro | `rgba(150, 195, 255, 0.22)` |
| Texto | `#eef4ff` |
| Texto suave | `#a9bde3` |
| Destaque (foco, brilhos) | ciano `#5ee7ff` |
| Botão | gradiente `#4f8ff0` → `#1f56c9` |
| Erro | `#ff8a9a` |

Em outro sistema, o que muda é o mascote, a sigla/nome, o subtítulo e, se quiser, a cor de destaque (e o `brilho` do efeito de água). O resto fica igual.

## Efeitos

- **Vidro reativo:** ao passar o mouse no cartão, um brilho especular (branco + ciano) acompanha o ponteiro e a borda do vidro acende perto dele. O JS atualiza `--gx` e `--gy` no cartão.
- **Água:** o fundo é desenhado em WebGL; mover o mouse solta ondas com reflexo ciano e um clique solta uma onda maior (`intensidade: 1.5`). Há também uma ondulação contínua bem lenta.
- **Parallax** leve da camada de trilhas e partículas.
- **Entrada:** o cartão sobe 18px com fade em 0,7s.
- **Desempenho:** o efeito de água mede o FPS, reduz a resolução sozinho e congela se o PC for lento; pausa com a aba oculta; sem WebGL mostra a imagem parada.
- **"Reduzir movimento" do sistema:** as animações contínuas (ondulação, trilhas, partículas, parallax, entrada) param, mas os efeitos que reagem ao mouse (vidro e ondas) continuam funcionando.

## Comportamento

- Manter a autenticação que o projeto já tem; só trocar a tela.
- Campos vazios: mensagem "Preencha usuário e senha para entrar." e foco no campo que falta.
- Erros do backend aparecem abaixo do botão "Entrar".
- "Lembrar usuário" grava só o nome de usuário no `localStorage` (no SIC, chave `sic_usuario`; usar uma chave por sistema). Nunca a senha. Com usuário lembrado, o foco inicial vai para a senha.
- "Esqueceu a senha?": se o sistema não tiver recuperação, mostrar no cartão a orientação de procurar a T.I. ou o gestor do setor.
- Botão mostra "Autenticando..." e fica desabilitado durante o login.

## Cuidados ao portar

- Em projeto com Tailwind, imagens recebem `max-width: 100%`; manter `max-width: none` no mascote.
- Em SPA, chamar a função de parada do `iniciarFundoAgua` ao sair da tela.
- Manter todos os estilos sob uma classe raiz para não afetar o resto do sistema.
