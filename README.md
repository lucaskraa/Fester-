# FESTER — A terra que apodrece

Jogo de terror folclórico em primeira pessoa, ambientado em uma região fictícia do Amazonas em 2004. Miguel Duarte integra uma expedição territorial. Quando a equipe remove um marco antigo, uma criatura começa a devolver as vozes que ouviu.

[Executar a edição de desenvolvimento no GitHub Pages](https://lucaskraa.github.io/Fester-/)

## O que esta edição entrega

O percurso jogável inclui o prólogo em texto, os seis dias, escolhas de investigação, o sacrifício de Miguel, o relatório de Joana e créditos. A progressão usa checkpoints locais por objetivo. Floresta, porto, posto e caverna são cenários em Three.js. A Pulka tem malha procedural baseada na referência do criador e navegação por obstáculos. Ela patrulha, investiga som, persegue, recua e reage à luz e às distrações. O áudio usa síntese local, posicionamento espacial, distância e reverberação.

A edição usa uma narrativa condensada e dublagem parcial em PT-BR. A dublagem restante, a interpretação facial, a animação esquelética com IK, os modelos GLB finais e as interações e cenários detalhados necessários para uma campanha de 2–3 horas seguem pendentes. As versões de Pulka e Joana são modelos de desenvolvimento. A movimentação inclui inclinação, agachamento e corrida. Natação, escalada, rastejo completo e manipulação física com as mãos estão pendentes.

## Controles

| Ação | Entrada |
| --- | --- |
| Mover e olhar | WASD e mouse ou setas |
| Correr ou agachar | Shift ou Ctrl/C |
| Inclinar e conter a respiração | Q/Z e X |
| Interagir | E |
| Lanterna e rádio | F e R |
| Caderno e distração | M e G |
| Pausar | Esc |

A build requer um navegador de computador com WebGL 2. Clique no cenário para voltar a capturar o mouse. O teclado continua disponível para olhar onde o navegador bloquear a captura.

## Desenvolvimento

Use Node.js 24.

```sh
npm ci
npm run dev
npm run build
npx playwright install chromium
npm test
```

A integração testa entrada real de teclado no desembarque, escolhas e transições do prólogo aos créditos, além de captura e reabertura de checkpoints. O teste de progressão posiciona Miguel junto às interações para isolar a lógica narrativa, e o de captura prepara o encontro. A fluidez de uma travessia manual completa e o desempenho em máquinas intermediárias ainda precisam de avaliação.

A configuração atual do GitHub Pages serve a raiz da branch `main`. `npm run pages:legacy` atualiza a cópia estática rastreada em `pages/`, servida pelo redirecionamento da raiz. Envie a atualização dessa cópia com qualquer mudança no jogo. O workflow confere a paridade com a build e, quando o Pages estiver configurado com GitHub Actions como origem, publica `dist/` diretamente.

## Recursos

- [Estudo de volume de Pulka](docs/pulka-estudo.webp), com vistas frontal, lateral e posterior do modelo de desenvolvimento.
- [Dublagem em PT-BR](docs/dublagem.md), com falas, vozes e origem dos arquivos.
- Conceito, texto-base e referência anatômica de Pulka fornecidos por lucaskraa. A imagem anatômica orientou a malha e não é carregada durante o jogo.
- Ilustração do menu gerada para o projeto com OpenAI ImageGen. Terreno, vegetação, malhas, materiais e áudio ambiente são gerados pelo código do projeto.
- Código do repositório sob a licença MIT existente. Three.js, Vite, TypeScript e Playwright mantêm as licenças de suas respectivas distribuições.
- Referência de ritmo e premissa de horror em primeira pessoa, sem recursos incorporados ao projeto. [Curse of the Abandoned Floor, Lakecho Studio](https://lakecho.itch.io/mezzanine)
