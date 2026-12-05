export type Position = [number, number];
export type Prop = 'radio' | 'crate' | 'stake' | 'paper' | 'lantern' | 'lever' | 'door' | 'person';
export interface Objective {
  title: string;
  name: string;
  at: Position;
  prop: Prop;
  line: string;
  choices?: string[];
  answer?: number;
}
export interface Chapter {
  name: string;
  setting: string;
  entry: string;
  biome: 'river' | 'forest' | 'station' | 'cave';
  night: boolean;
  threat?: number;
  objectives: Objective[];
}
export const chapters: Chapter[] = [
  {
    name: 'Dia 1 · A chegada', setting: 'Porto do Igarapé das Pedras', biome: 'river', night: false,
    entry: 'Elias · Atraca pela direita. Essa água subiu dois palmos desde ontem.',
    objectives: [
      {title:'Confira o material no barco', name:'Caixa de instrumentos', at:[0,-4], prop:'crate', line:'Miguel · Bússola, câmera, gravador. Tudo seco, por enquanto.'},
      {title:'Encontre Joana no desembarque', name:'Joana', at:[-1,-14], prop:'person', line:'Joana · Na reunião, confirmamos por onde a equipe pode passar. Quero uma cópia de cada medição.'},
      {title:'Leve o material ao acampamento', name:'Abrigo da expedição', at:[6,-25], prop:'crate', line:'Helena · Amanhã eu quero ouvir essa mata antes de ligar qualquer motor.'},
      {title:'Investigue as batidas perto da barraca', name:'Marcas no tronco', at:[-7,-31], prop:'stake', line:'Miguel · Cinco dedos. Compridos demais.'},
    ],
  },
  {
    name:'Dia 2 · Os marcos', setting:'Trilha de levantamento', biome:'forest', night:false,
    entry:'Joana · A estrada no mapa passa longe do igarapé. A estaca de Renato está na margem.',
    objectives:[
      {title:'Fotografe o marco de referência', name:'Estaca da margem', at:[3,-9], prop:'stake', line:'Miguel · Fotografia registrada. A margem aparece atrás da estaca.'},
      {title:'Compare a coordenada com o croqui', name:'Prancheta de Helena', at:[-7,-19], prop:'paper', line:'Helena · Então a linha foi redesenhada depois do levantamento.', choices:['O papel e o marco indicam o mesmo limite.','A água e a estaca revelam um deslocamento no desenho.'], answer:1},
      {title:'Examine o marco removido por Renato', name:'Bloco de concreto', at:[6,-29], prop:'crate', line:'Renato · Registre a abertura. A gente fecha depois. — Entre as raízes, alguma coisa respira.'},
      {title:'Confira o gravador no retorno ao acampamento', name:'Gravador portátil', at:[-6,-35], prop:'radio', line:'Gravação · Amanhã, quando o Elias chamar, não responde.'},
    ],
  },
  {
    name:'Dia 3 · A floresta devolve', setting:'Clareira da expedição de 1978', biome:'forest', night:true, threat:2,
    entry:'Helena · Miguel, eu vi você perto das estacas antes do amanhecer. Você passou por mim sem olhar.',
    objectives:[
      {title:'Compare a foto com a estaca deslocada', name:'Estaca fora do lugar', at:[-2,-8], prop:'stake', line:'Miguel · A estaca mudou. A árvore da foto continua no mesmo lugar.'},
      {title:'Examine os vestígios da equipe de 1978', name:'Carta de campo', at:[6,-16], prop:'paper', line:'Carta · A ordem veio de Manaus. Abrir a passagem, mesmo se o solo ceder.'},
      {title:'Confira a voz de Elias no gravador', name:'Fita de Elias', at:[-7,-25], prop:'radio', line:'Miguel · Mesma frase, mesma pausa. Mas o som mudou de lado.', choices:['Seguir o pedido de ajuda mata adentro.','Comparar a repetição com a fita original.'], answer:1},
      {title:'Volte pela trilha abrigada junto ao barranco', name:'Saída da clareira', at:[7,-36], prop:'lantern', line:'Joana · A voz já veio do outro lado. Apaga a lanterna e vem comigo.'},
    ],
  },
  {
    name:'Dia 4 · A expedição desaparecida', setting:'Posto de pesquisa', biome:'station', night:true, threat:2,
    entry:'Renato · O casco abriu junto à rabeta. Tem um posto abandonado do outro lado da trilha.',
    objectives:[
      {title:'Restabeleça a energia do posto', name:'Gerador', at:[-6,-12], prop:'lever', line:'Helena · A luz voltou nos dormitórios. Vou tentar a sala de comunicação.'},
      {title:'Compare os documentos no arquivo', name:'Livro de ocorrências', at:[7,-22], prop:'paper', line:'Renato · Eu sabia que a equipe sumiu. A ordem de abertura já estava assinada.'},
      {title:'Tente contato com a cidade', name:'Rádio do posto', at:[-7,-31], prop:'radio', line:'Rádio · Miguel, aqui. Abre a porta. — Do corredor, a voz repete: abre a porta.'},
      {title:'Atravesse o corredor de manutenção', name:'Porta de manutenção', at:[7,-37], prop:'door', line:'Helena · Por aqui! — A luz acaba. Miguel cai antes de alcançar a mão dela.'},
    ],
  },
  {
    name:'Dia 5 · A Boca da Terra', setting:'Caverna e galeria inundada', biome:'cave', night:true, threat:1,
    entry:'Miguel · Tem uma lasca de metal perto do meu pulso. Dá para cortar a corda.',
    objectives:[
      {title:'Corte as amarras', name:'Lasca de prospecção', at:[0,-1.8], prop:'lever', line:'Miguel · Soltou. Devagar.'},
      {title:'Recupere seu equipamento', name:'Mochila de Miguel', at:[-5,-11], prop:'crate', line:'Miguel · Ela guardou a roupa do Elias. Tem fotos de gente que eu nunca vi.'},
      {title:'Identifique Joana pela lembrança da reunião', name:'Joana', at:[6,-23], prop:'person', line:'Joana · Uma cópia de cada medição. Foi o que pedi antes de deixarem vocês entrar.', choices:['Perguntar o nome completo de Miguel.','Perguntar o que Joana pediu na reunião.'], answer:1},
      {title:'Ajude Joana a alcançar o rio subterrâneo', name:'Passagem do rio', at:[-7,-36], prop:'door', line:'Joana · A corrente está subindo. Do outro lado tem uma galeria.'},
    ],
  },
  {
    name:'Dia 6 · Sacrifício', setting:'Galeria de prospecção', biome:'cave', night:true, threat:1,
    entry:'Joana · O rio vai cobrir a galeria. A comporta ainda está presa naquela alavanca.',
    objectives:[
      {title:'Abra a passagem para Joana', name:'Trava da saída', at:[5,-9], prop:'door', line:'Miguel · Leva as fitas. Quando chegar à margem, segue a corrente.'},
      {title:'Use a gravação para atrair Pulka', name:'Gravador na galeria', at:[-6,-20], prop:'radio', line:'Gravação de Miguel · Uma cópia de cada medição. — As garras param por um instante.'},
      {title:'Acione a contenção ao fim da galeria', name:'Comporta danificada', at:[5,-35], prop:'lever', line:'Miguel · Joana, se ouvir minha voz de novo, é só a fita. — A água rompe a contenção. A galeria desaba sobre Miguel e Pulka.'},
    ],
  },
];
