// Palavra de 5: só temas fáceis de adivinhar; o tema aparece como dica (sem acentos nem cedilha)
export const TERMOS = { "🐾 Animal": "cabra cobra tigre zebra porco pombo burro panda coala lhama hiena ganso pulga mosca lesma touro peixe morsa corvo cisne truta polvo aguia arara lince cupim grilo bagre potro urubu lebre pinto", "🍽️ Comida": "arroz pizza carne torta melao limao manga pudim bacon couve milho leite caldo creme molho sushi massa quibe trufa nozes cacau amora caqui canja aipim curau salsa fruta", "📦 Objeto": "prato garfo livro lapis caixa bolsa chave radio vidro porta regua fogao pente balde corda colar pilha disco tampa cesto bacia pinca lousa jarra cofre banco trena skate mouse papel telha rolha serra apito manta piano harpa berco", "👷 Profissão": "atriz chefe padre vigia autor poeta bispo monge tenor coach major juiza frade" };
export const TERMO = 'amigo areia aviao banco barco beijo bicho bolsa bravo brisa busca cabra caixa calma campo canto carne carro carta casal cerca chave cheia chuva cinco circo clima cobra colar conta coral corda corpo creme dança dente disco doido drama festa feliz ferro ficar fogao folha forma forno forte fruta fumar gaita galho ganso garfo gente globo gosto grama greve grito grupo hotel humor ideia igual ilha irmao jarra jogar jovem junho justo lapis largo leite lente letra leque limao lindo linha livro lugar magro manga marca massa medir menta mesmo metal milho mundo museu musica natal navio negro nobre noite norte novela nuvem oculo olhar ontem ordem ouvir padre palco papel parar parte pasta pedra peixe perna pilha pinga piada pluma pobre pneus poder poeta ponte porta prato praia preto primo pular quase queda radio raiva rampa rapaz razao regra reino renda risco ritmo roupa russo sabao sabor salsa santo saude senha serra sinal sitio sobra sonho sorte subir sucos surdo susto tarde tecla tempo terra texto tigre tinta torre trave trigo troca turma unido union urubu vazio velho vento verao verde vidro vinho viola visao vista vital volta zebra zerar'.replace('dança', 'danca').split(' ').filter(w => /^[a-z]{5}$/.test(w) && !['union', 'oculo', 'sucos'].includes(w));
// pergunta|certa|errada|errada|errada
export const QUIZ = `Qual é o maior planeta do Sistema Solar?|Júpiter|Saturno|Netuno|Terra
Qual é a capital da Austrália?|Camberra|Sydney|Melbourne|Perth
Quantos estados tem o Brasil, fora o Distrito Federal?|26|24|25|27
Quem pintou a Mona Lisa?|Leonardo da Vinci|Michelangelo|Van Gogh|Picasso
Em que ano o homem pisou na Lua?|1969|1959|1972|1981
Qual é o maior oceano do mundo?|Pacífico|Atlântico|Índico|Ártico
Quem escreveu “Dom Casmurro”?|Machado de Assis|José de Alencar|Jorge Amado|Graciliano Ramos
Qual é o rio mais extenso que corta o Nordeste e nasce em Minas?|São Francisco|Tocantins|Paraná|Parnaíba
Quantos jogadores de um time ficam em campo no futebol?|11|10|12|9
Em que país foi disputada a Copa de 2002?|Coreia do Sul e Japão|Alemanha|França|Estados Unidos
Qual animal é o mais rápido em terra?|Guepardo|Leão|Cavalo|Antílope
Qual é o símbolo químico do ouro?|Au|Ag|Or|O
Qual cidade é conhecida como Cidade Maravilhosa?|Rio de Janeiro|Salvador|Fortaleza|Recife
Em que ano o Brasil declarou a independência?|1822|1500|1889|1808
Qual é a capital do Ceará?|Fortaleza|Natal|Teresina|São Luís
Qual fruta seca vira uva-passa?|Uva|Ameixa|Tâmara|Figo
Quantas cordas tem um violão comum?|6|5|7|4
Qual é o menor país do mundo?|Vaticano|Mônaco|San Marino|Malta
De que país veio o panetone?|Itália|Portugal|França|Alemanha
Qual é a rena de nariz vermelho?|Rodolfo|Cometa|Cupido|Relâmpago
Quantas ondas se pulam no Réveillon?|7|3|10|12
Qual presente NÃO foi levado pelos Reis Magos?|Prata|Ouro|Incenso|Mirra
Qual instrumento Luiz Gonzaga tocava?|Sanfona|Violão|Zabumba|Flauta
Quantos lados tem um hexágono?|6|5|7|8
Qual órgão bombeia o sangue?|Coração|Pulmão|Fígado|Rim
Qual é a língua mais falada na Argentina?|Espanhol|Português|Inglês|Italiano
Qual é o maior bioma brasileiro?|Amazônia|Cerrado|Caatinga|Pampa
Quem foi o primeiro presidente do Brasil?|Deodoro da Fonseca|Getúlio Vargas|Dom Pedro II|Floriano Peixoto
Em que país ficam as pirâmides de Gizé?|Egito|México|Peru|Sudão
Quantos minutos tem um dia?|1440|1240|3600|1200
Qual planeta é o Planeta Vermelho?|Marte|Vênus|Mercúrio|Júpiter
Quem é o melhor amigo do Bob Esponja?|Patrick|Lula Molusco|Seu Sirigueijo|Gary
Qual é a cor do coelho da Mônica?|Azul|Branco|Amarelo|Rosa
Em que bairro fictício mora o Chaves?|Uma vila|Um castelo|Uma fazenda|Um navio
Quantas Copas do Mundo masculinas o Brasil ganhou até 2022?|5|4|6|3
Qual é a moeda do Japão?|Iene|Yuan|Won|Rúpia
Qual é o maior mamífero do mundo?|Baleia-azul|Elefante|Girafa|Rinoceronte
Quem inventou o 14-Bis?|Santos Dumont|Irmãos Wright|Leonardo da Vinci|Thomas Edison
De que é feito o tradicional guacamole?|Abacate|Pepino|Ervilha|Limão
Qual é a capital da Bahia?|Salvador|Aracaju|Maceió|Ilhéus
Quantos dentes tem, em geral, um adulto?|32|28|30|36
Qual metal é líquido à temperatura ambiente?|Mercúrio|Chumbo|Alumínio|Zinco
Em qual oceano fica Fernando de Noronha?|Atlântico|Pacífico|Índico|Ártico
Quem cantava “Evidências” em dupla com Xororó?|Chitãozinho|Leonardo|Luciano|Zezé
Qual gás as plantas absorvem na fotossíntese?|Gás carbônico|Oxigênio|Hidrogênio|Hélio
Qual é o osso mais longo do corpo?|Fêmur|Tíbia|Úmero|Rádio
Quantas casas tem um tabuleiro de xadrez?|64|100|81|49
Qual destes é um inseto?|Formiga|Aranha|Escorpião|Centopeia
Qual país tem formato de bota?|Itália|Grécia|Chile|Espanha
Qual é o prato feito de feijão-preto com carnes de porco?|Feijoada|Moqueca|Vatapá|Baião de dois
Em que esporte se usa a expressão “strike”?|Boliche|Vôlei|Natação|Judô
Qual é o maior estado do Brasil em área?|Amazonas|Pará|Mato Grosso|Minas Gerais
Quem é o vilão de “O Rei Leão”?|Scar|Mufasa|Jafar|Timão
Quantos anos dura um século?|100|10|1000|50
Qual é a capital de Portugal?|Lisboa|Porto|Coimbra|Braga
Que nome se dá ao filhote da vaca?|Bezerro|Potro|Cabrito|Leitão
Qual é a estrela mais próxima da Terra?|Sol|Sirius|Polar|Vega
Em que mês se comemora São João?|Junho|Maio|Julho|Agosto
Qual cor resulta de azul com amarelo?|Verde|Roxo|Laranja|Marrom
Quantos bits tem um byte?|8|4|16|10`.split('\n').map(l => { const [q, ...a] = l.split('|'); return { q, a }; });
export const NUNCA = 'fingi que não vi alguém na rua|dormi numa ceia de Natal|repassei um presente que ganhei|chorei vendo desenho animado|mandei mensagem para a pessoa errada|comi algo que caiu no chão|menti a idade|fingi estar doente para faltar|esqueci o aniversário de alguém da família|stalkeei alguém por horas|ri na hora errada|cantei no banheiro bem alto|quebrei algo e não contei|entrei no carro errado|dancei sozinho na frente do espelho|comi escondido para não dividir|saí de casa com a roupa do avesso|tive um apelido vergonhoso|caí em público|falei mal de um presente|disse “te ligo” e não liguei|perdi o celular com ele na mão|dormi no cinema|queimei a comida|fui barrado em algum lugar|usei a mesma roupa três dias seguidos|fiz promessa de Ano-Novo que durou uma semana|chamei o professor de mãe ou pai|assisti a uma série inteira num fim de semana|tentei cortar o próprio cabelo|fiquei preso no elevador|soltei a voz no karaokê|fiz xixi na piscina|dei risada até doer a barriga|tomei banho de chuva|errei o nome de alguém na cara dura|fui embora sem me despedir|acreditei numa notícia falsa|comi panetone em janeiro|tive medo de palhaço'.split('|');
export const PROVAVEL = 'dormir antes da meia-noite|comer o último pedaço sem avisar|ficar famoso|chorar no discurso|chegar atrasado|ganhar na loteria e perder o bilhete|sobreviver a um apocalipse zumbi|esquecer o próprio aniversário|virar meme|adotar dez cachorros|se perder com GPS|falar com as plantas|mandar áudio de cinco minutos|dançar em cima da mesa|gastar tudo em comida|morar em outro país|participar de um reality show|queimar o arroz|rir na hora séria|escrever um livro|começar a dieta na segunda e parar na terça|virar presidente|brigar por causa de jogo|postar tudo o que faz|pedir comida e dizer que cozinhou|ter um disco voador no quintal e não notar|cantar no karaokê sem ninguém pedir|esquecer o carregador|casar em Las Vegas|abraçar todo mundo à meia-noite|contar o final do filme|deixar a mensagem no vácuo|fazer amizade na fila|acordar de bom humor|comprar presente na véspera'.split('|');
export const VERDADE = 'Qual foi o pior presente que você já ganhou?|Qual é a sua mania mais estranha?|Qual foi o maior mico da sua vida?|Quem aqui você levaria para uma ilha deserta?|Qual mentira você já contou aos seus pais?|Qual foi a última vez que você chorou?|Do que você tem medo e não admite?|Qual é a pior comida que alguém desta sala já fez?|Que apelido você odiava?|Qual música você ama e tem vergonha de contar?|Quem foi o seu primeiro amor?|O que você faria com um milhão de reais?|Qual foi a sua maior travessura de criança?|Que talento secreto você tem?|Quem daqui dá os melhores conselhos?|Qual promessa de Ano-Novo você nunca cumpriu?|O que você já quebrou e colocou a culpa em outro?|Qual foi a sua compra mais inútil?|Se pudesse trocar de vida com alguém daqui por um dia, com quem seria?|O que mais te irrita em festa de família?|Qual foi o melhor momento do seu ano?|Que coisa você ainda não aprendeu a fazer?|Qual é a foto mais vergonhosa do seu celular?|Por quem daqui você se sente mais grato hoje?'.split('|');
export const DESAFIO = 'Imite um cachorro por 15 segundos.|Cante o refrão de uma música natalina.|Dance sem música por 20 segundos.|Fale com sotaque até a próxima rodada.|Faça um elogio sincero a cada pessoa.|Imite alguém da família até adivinharem.|Conte uma piada. Se ninguém rir, conte outra.|Faça uma pose de estátua por 30 segundos.|Fale o alfabeto de trás para frente até o M.|Faça um discurso de Oscar de 20 segundos.|Equilibre algo na cabeça e dê três passos.|Ande como um pinguim pela sala.|Narre o que todos estão fazendo, como num jogo de futebol.|Invente uma rima com o nome da pessoa ao lado.|Faça a sua melhor risada de vilão.|Mostre a última foto da sua galeria (se puder!).|Fique sem rir por 30 segundos enquanto tentam te fazer rir.|Imite um robô buscando um copo d’água.|Faça dez polichinelos contando em inglês.|Fale uma propaganda do objeto mais próximo.|Diga um trava-língua três vezes sem errar.|Dê um abraço em alguém (ou mande um virtual).|Imite o Papai Noel descendo pela chaminé.|Faça a contagem regressiva do Réveillon com muita emoção.'.split('|');
