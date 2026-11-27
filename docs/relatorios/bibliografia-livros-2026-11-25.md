# Bibliografia dos livros — conferência de existência

Gerado em 2026-11-26. Pesquisa só de catálogo. O arquivo `conteudo/fontes/fontes.json` não foi editado.

Este relatório responde três perguntas por livro: o registro existe, com que autor e ano o catálogo o conhece, e qual URL estável aponta para a ficha. Editora entra quando o catálogo a devolve. Onde o acervo já tinha `publicacao`, ela permanece na coluna do acervo para comparação.

## O que isto não faz

- Não verifica se a edição citada é a do acervo.
- Não verifica se o livro sustenta a frase guardada em `citacao`.
- Não preenche URL em `fontes.json`. `aplicar: true` no JSON marca só o que este script considerou confirmado.

## Método

1. Cada item com `tipo: "livro"` e sem `url` foi buscado no Open Library pelo título (parte antes dos dois-pontos) e pelo sobrenome do autor.
2. A correspondência exige o sobrenome no registro e título igual, contido ou com sobreposição alta de palavras. Resumos e guias de estudo foram descartados.
3. Obra anterior a 1500 aceita a ficha da obra, com nota de que a URL não é uma edição específica.
4. Ano do acervo que diverge mais de 5 anos da primeira edição catalogada (em obras de 1500 em diante) fica anotado, sem derrubar sozinho uma confirmação de título e autor.
5. Sem candidato aproveitável no Open Library, a mesma busca foi ao Internet Archive.
6. URL sugerida: ficha da obra no Open Library (`https://openlibrary.org/works/...`). Quando o melhor registro vem do Internet Archive, a URL é `https://archive.org/details/...`. Identificador de scan achado pelo Open Library fica em separado.
7. Título curto com subtítulo no acervo e ano divergente, e registro que é só um volume, ficam em revisar. Nome invertido no catálogo (`Sobrenome, Nome`) ainda confirma se o sobrenome aparece.

## Números

| status | quantidade |
| --- | --- |
| livros no acervo | 394 |
| já tinham URL | 1 |
| confirmado | 352 |
| provável | 1 |
| revisar | 15 |
| ambíguo | 1 |
| não encontrado | 24 |
| com URL de Internet Archive entre os consultados | 223 |

## Não encontrados (24)

| id | autor | ano | título |
| --- | --- | --- | --- |
| arriano-anabase | Arriano de Nicomédia | 150 | Anabasis de Alexandre |
| asimov-imperio-romano | Isaac Asimov | 2023-11-27 | O império romano |
| asimov-os-egipcios | Isaac Asimov | 1967 | Os egípcios |
| bar-hebraeus-cronica | Bar Hebraeus | 1286 | Mukhtasar ta'rikh al-duwal |
| bowden-cruzada-secreta | Oliver Bowden | 2012-09-12 | A Cruzada Secreta — Assassin's Creed |
| estrabao-geografia | Estrabão | — | Geografia |
| john-thornton-reino-congo | John Thornton | 2020 | The Kongo Kingdom: The Origins, Dynamics, and Cosmology of an African State |
| kars-sangue-no-rio | Marjoleine Kars | 2020 | Blood on the River: A Chronicle of Mutiny and Freedom on the Wild Coast |
| kenneth-morgan-jamaica | Kenneth Morgan | 2023 | A Concise History of Jamaica |
| kimambo-maddox-nyanto-tanzania | Isaria N. Kimambo, Gregory Maddox e Salvatory Nyanto | 2017 | A New History of Tanzania |
| le-goff-ocidente-medieval | Jacques Le Goff | 1964 | A civilização do Ocidente medieval |
| livro-senhor-shang | atribuído a Shang Yang e à escola legista | — | Livro do Senhor Shang (Shangjunshu) |
| mario-azevedo-chade | Mario Azevedo | 2005 | Historical Dictionary of Chad |
| marion-wallace-namibia | Marion Wallace | 2011 | A History of Namibia: From the Beginning to 1990 |
| price-vikings | Neil Price | 2021-10-20 | Vikings (Children of Ash and Elm: A History of the Vikings) |
| reyntjens-ruanda | Filip Reyntjens | 2013 | Political Governance in Post-Genocide Rwanda |
| robert-collins-sudao | Robert O. Collins | 2008 | A History of Modern Sudan |
| roy-economia-india-colonial | Tirthankar Roy | 2011 | The Economic History of India, 1857–2010 |
| sarah-cameron-fome-cazaquistao | Sarah Cameron | 2018 | The Hungry Steppe: Famine, Violence, and the Making of Soviet Kazakhstan |
| serhii-plokhy-guerra-russo-ucraniana | Serhii Plokhy | 2023 | The Russo-Ukrainian War |
| shoman-treze-capitulos-belize | Assad Shoman | 1994 | Thirteen Chapters of a History of Belize |
| sima-qian-shiji | Sima Qian | — | Shiji (Registros do Historiador) |
| suetonio-doze-cesares | Suetônio | 121 | Vida dos doze césares |
| yang-jisheng-lapide | Yang Jisheng | 2008 | Lápide (Mubei): a grande fome chinesa, 1958–1962 |

## Revisar (15)

| id | autor no acervo | título no acervo | candidato | url |
| --- | --- | --- | --- | --- |
| carr-espanha | Raymond Carr (org.) | Spain: A History | Spain | https://openlibrary.org/works/OL5605316W |
| cr-pennell-marrocos | C. R. Pennell | Morocco: From Empire to Independence | Morocco | https://openlibrary.org/works/OL9036282W |
| don-oberdorfer-duas-coreias | Don Oberdorfer e Robert Carlin | The Two Koreas: A Contemporary History | The two Koreas | https://openlibrary.org/works/OL2261365W |
| erik-zurcher-turquia | Erik J. Zürcher | Turkey: A Modern History | Turkey | https://openlibrary.org/works/OL9085451W |
| florescu-mcnally-dracula | Radu R. Florescu e Raymond T. McNally | Dracula: Prince of Many Faces — His Life and His Times | Dracula | https://openlibrary.org/works/OL13196935M |
| gad-historia-groenlandia | Finn Gad | The History of Greenland | The History of Greenland III 1782-1808 | https://openlibrary.org/works/OL5450105W |
| gus-liebenow-liberia | J. Gus Liebenow | Liberia: The Quest for Democracy | Liberia | https://openlibrary.org/works/OL9174849W |
| kamen-inquisicao-espanhola | Henry Kamen | The Spanish Inquisition: A Historical Revision | The Spanish Inquisition | https://openlibrary.org/works/OL34669270W |
| kershaw-hitler-hubris | Ian Kershaw | Hitler: 1889–1936 Hubris | Hitler | https://openlibrary.org/works/OL20653283W |
| kojiki-712 | — | Kojiki (Registro de Assuntos Antigos) | Kojiki | https://openlibrary.org/works/OL18115322W |
| martin-meredith-mugabe | Martin Meredith | Mugabe: Power, Plunder, and the Struggle for Zimbabwe's Future | Mugabe | https://openlibrary.org/works/OL25829875W |
| misha-glenny-balcas | Misha Glenny | The Balkans: Nationalism, War, and the Great Powers, 1804-2012 | The Balkans | https://openlibrary.org/works/OL78975W |
| nourzhanov-bleuer-tajiquistao | Kirill Nourzhanov e Christian Bleuer | Tajikistan: A Political and Social History | Tajikistan | https://openlibrary.org/works/OL9799163W |
| stanislav-kirschbaum-eslovaquia | Stanislav J. Kirschbaum | A History of Slovakia: The Struggle for Survival | A History of Slovakia | https://openlibrary.org/works/OL9266857W |
| tanach | — | Tanach — Bíblia hebraica | Tanach | https://openlibrary.org/works/OL22743610W |

## Ambíguos (1)

| id | título no acervo | candidato 1 | candidato 2 |
| --- | --- | --- | --- |
| boxer-holandeses-no-brasil | The Dutch in Brazil, 1624-1654 | The Dutch in Brazil, 1624-1654 | The Dutch in Brazil,1624 to 1654 |

## Prováveis (1)

| id | autor | ano acervo | ano catálogo | editoras | url |
| --- | --- | --- | --- | --- | --- |
| lobban-mendy-guine-bissau | Richard Lobban e Peter Mendy | 2013 | 1979 | The Scarecrow Press, Inc.; Rowman & Littlefield Publishers, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL3278465W |

## Confirmados (352)

| id | autor | ano acervo | ano catálogo | editoras | url | notas |
| --- | --- | --- | --- | --- | --- | --- |
| abbas-amanat-ira | Abbas Amanat | 2017 | 2017 | Yale University Press; Tantor Audio | https://openlibrary.org/works/OL19725872W |  |
| abun-nasr-maghrib | Jamil M. Abun-Nasr | 1987 | 1987 | Cambridge University Press | https://openlibrary.org/works/OL5272392W |  |
| adeeb-khalid-asia-central | Adeeb Khalid | 2021 | 2021 | Princeton University Press | https://openlibrary.org/works/OL25476757W |  |
| al-sayyid-marsot-egito-moderno | Afaf Lutfi al-Sayyid-Marsot | 2007 | 2007 | Cambridge University Press | https://openlibrary.org/works/OL2919081W |  |
| alan-booth-essuatini | Alan R. Booth | 2000 | 1900 | Scarecrow Press, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL19367268W | ano do acervo 2000 difere da primeira edição catalogada 1900 |
| alistair-horne-guerra-argelia | Alistair Horne | 1977 | 1977 | Pan; New York Review Books; Books on Tape, Inc. | https://openlibrary.org/works/OL1412411W |  |
| allen-fromherz-catar | Allen J. Fromherz | 2012 | 2012 | Georgetown University Press; Bloomsbury Publishing Plc; I. B. Tauris & Company, Limited | https://openlibrary.org/works/OL20200429W |  |
| alwan-mibrathu-djibuti | Daoud A. Alwan e Yohanis Mibrathu | 2000 | 2000 | Scarecrow Press | https://openlibrary.org/works/OL1015324W |  |
| ambedkar-aniquilacao-casta | B. R. Ambedkar | 1936 | 1937 | Prakash Book Depot; Nasadiya Technologies Private Limited; Verso Books | https://openlibrary.org/works/OL19988447W | edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| analectos-confucio | atribuído a discípulos de Confúcio | — | 1904 | Philosophical Library; [distributed by Book Sales, inc.; Penguin Books, 1982, c1979.; Random House | https://openlibrary.org/works/OL9056207W | acervo sem ano |
| andaya-andaya-malasia | Barbara Watson Andaya e Leonard Y. Andaya | 2001 | 2017 | MacMillan Education UK | https://openlibrary.org/works/OL24338614W | ano do acervo 2001 difere da primeira edição catalogada 2017 |
| andres-kasekamp-baltico | Andres Kasekamp | 2010 | 2010 | Red Globe Press; Palgrave Macmillan Limited | https://openlibrary.org/works/OL20721308W |  |
| andrew-roberts-zambia | Andrew Roberts | 1976 | 1976 | Africana Pub. Co.; Heinemann | https://openlibrary.org/works/OL2379108W |  |
| andrew-rossos-macedonia | Andrew Rossos | 2008 | 2008 | Hoover Institution Press | https://openlibrary.org/works/OL26474065W |  |
| andrew-wilson-bielorrussia | Andrew Wilson | 2011 | 2011 | Yale University Press | https://openlibrary.org/works/OL21488962W |  |
| anne-applebaum-holodomor | Anne Applebaum | 2017 | 2017 | Anchor; Allen Lane; DEBATE | https://openlibrary.org/works/OL19722136W |  |
| anthony-pazzanita-mauritania | Anthony G. Pazzanita | 2008 | 2008 | Scarecrow Press, Incorporated | https://openlibrary.org/works/OL29362902W |  |
| applebaum-fome-vermelha | Anne Applebaum | 2017 | 2017 | Anchor; Allen Lane; DEBATE | https://openlibrary.org/works/OL19722136W |  |
| applebaum-gulag | Anne Applebaum | 2003 | 2003 | Doubleday; Penguin Books, Limited; Penguin Books Ltd | https://openlibrary.org/works/OL3460650W |  |
| arthashastra | atribuído a Kautilya | — | 2016 | CreateSpace Independent Publishing Platform | https://archive.org/details/arthashastra0000kaut | acervo sem ano; edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| asbridge-primeira-cruzada | Thomas Asbridge | 2004 | 2004 | Free Press; Oxford University Press | https://openlibrary.org/works/OL531803W |  |
| audrey-altstadt-azerbaijao | Audrey L. Altstadt | 1992 | 1992 | Hoover Institution Press; Hoover Institution Press, Stanford University | https://openlibrary.org/works/OL4118879W |  |
| ayala-bernabe-porto-rico | César J. Ayala e Rafael Bernabe | 2007 | 2009 | ReadHowYouWant.com, Limited; University of North Carolina Press | https://openlibrary.org/works/OL25010036W |  |
| ayala-mora-equador | Enrique Ayala Mora | 1993 | 1993 | Corporación Editora Nacional; Corporación Editora Nacional; Universidad Andina Simón Bolívar del Ecuador | https://openlibrary.org/works/OL990823W |  |
| bakewell-prata-zacatecas | P. J. Bakewell | 1971 | 1971 | University Press | https://openlibrary.org/works/OL12359373W |  |
| barman-forjando-nacao | Roderick J. Barman | 1988 | 1988 | Stanford University Press | https://openlibrary.org/works/OL4623984W |  |
| beard-spqr | Mary Beard | 2015 | 2015 | Profile Books Limited; Альпина нон-фикшн; Pegasus Yayincilik | https://openlibrary.org/works/OL17340134W |  |
| beaune-joana-lendas | Colette Beaune | 2008 | 2008 | Perrin | https://openlibrary.org/works/OL2409751W |  |
| beller-historia-austria | Steven Beller | 2006 | 2006 | Cambridge University Press | https://openlibrary.org/works/OL3270803W |  |
| ben-ghiat-fuller-colonialismo-italiano | Ruth Ben-Ghiat e Mia Fuller (orgs.) | 2005 | 2005 | Palgrave Macmillan | https://openlibrary.org/works/OL18251458W |  |
| berman-lonsdale-unhappy-valley | Bruce J. Berman e John Lonsdale | 1992 | 1992 | J. Currey; Ohio University Press; Heinemann Kenya | https://openlibrary.org/works/OL4103724W |  |
| birmingham-historia-portugal | David Birmingham | 1993 | 1993 | University of Cambridge ESOL Examinations; Cambridge University Press | https://openlibrary.org/works/OL14849265W |  |
| blackmon-servidao-penal | Douglas A. Blackmon | 2008 | 2008 | Doubleday; Icon Books, Limited; Anchor Books | https://openlibrary.org/works/OL9334405W |  |
| boubacar-barry-senegambia | Boubacar Barry | 1998 | 1998 | Cambridge University Press | https://openlibrary.org/works/OL2635273W |  |
| bourne-lula-of-brazil | Richard Bourne | 2008 | 2008 | University of California Press; Zed Books, Limited | https://openlibrary.org/works/OL21524949W |  |
| boxer-imperio-maritimo-portugues | Charles R. Boxer | 1969 | 1969 | C.R. BOXER | https://openlibrary.org/works/OL43061866W |  |
| brij-lal-fiji | Brij V. Lal | 1992 | 1992 | University of Hawaii Press | https://openlibrary.org/works/OL1712789W |  |
| browne-darwin-voyaging | Janet Browne | 1995 | 1995 | Knopf; Distributed by Random House; Princeton University Press | https://openlibrary.org/works/OL2988822W |  |
| browning-homens-comuns | Christopher R. Browning | 1992 | 1992 | Omniboek; Rowohlt Tb.; HarperPerennial | https://openlibrary.org/works/OL85351W |  |
| bruce-cumings-coreia | Bruce Cumings | 1997 | 1997 | W. W. Norton & Company; W. W. Norton; W.W. Norton | https://openlibrary.org/works/OL1933907W |  |
| bushnell-colombia | David Bushnell | 1993 | 1993 | Editorial Planeta; Univ. of California Press; PLANETA | https://openlibrary.org/works/OL3903226W |  |
| cabral-de-mello-negocio-do-brasil | Evaldo Cabral de Mello | 1998 | 1998 | Topbooks; Capivara | https://openlibrary.org/works/OL1002274W |  |
| cabral-de-mello-olinda-restaurada | Evaldo Cabral de Mello | 1975 | 1975 | Editora Forense-Universitária; Topbooks | https://openlibrary.org/works/OL1002280W |  |
| cahen-turquia-pre-otomana | Claude Cahen | 1968 | 1968 | ACLS Humanities E-Book; Taplinger; Taplinger Pub. Co. | https://openlibrary.org/works/OL18506468W |  |
| caroline-elkins-mau-mau | Caroline Elkins | 2005 | 2004 | Holt & Company, Henry; Henry Holt and Co.; H. Holt | https://openlibrary.org/works/OL5732581W |  |
| caroline-finkel-otomanos | Caroline Finkel | 2005 | 2005 | Hodder & Stoughton; Perseus Books Group; Basic Books | https://openlibrary.org/works/OL8203300W |  |
| carter-tumba-de-tutancamon | Howard Carter e A. C. Mace | 1923 | 1923 | Excalibur Books; George H. Doran Company; Cooper Square Publishers | https://openlibrary.org/works/OL10333235W |  |
| carvalho-bestializados | José Murilo de Carvalho | 1987 | 1987 | Cia. das Letras | https://openlibrary.org/works/OL1001677W |  |
| charles-hornsby-quenia | Charles Hornsby | 2012 | 2012 | I. B. Tauris & Company, Limited; I. B. Tauris; Distributed in the U.S. and Canada exclusively by Palgrave Macmillan | https://openlibrary.org/works/OL16703390W |  |
| charles-king-moldova | Charles King | 2000 | 2000 | Hoover Institution Press | https://openlibrary.org/works/OL15326798W |  |
| charles-tripp-iraque | Charles Tripp | 2007 | 2000 | Arab Scientific Publishers; Cambridge University Press | https://openlibrary.org/works/OL6016821W | ano do acervo 2007 difere da primeira edição catalogada 2000 |
| christopher-atwood-mongolia | Christopher P. Atwood | 2004 | 2004 | New York, NY : Facts On File | https://archive.org/details/encyclopediaofmo0000atwo | sobrenome confere; o catálogo traz o nome invertido ou com títulos |
| christopher-davidson-emirados | Christopher M. Davidson | 2005 | 2005 | Lynne Rienner Publishers | https://openlibrary.org/works/OL8964666W |  |
| christopher-goscha-vietna | Christopher Goscha | 2016 | 2011 | Vendémiaire; Armand Colin; Basic Books | https://openlibrary.org/works/OL19665878W |  |
| church-historia-suica | Clive H. Church e Randolph C. Head | 2013 | 2013 | Cambridge University Press | https://openlibrary.org/works/OL17402320W |  |
| clark-sonambulos | Christopher Clark | 2012 | 2012 | Allen Lane | https://openlibrary.org/works/OL23200051W |  |
| coe-koontz-mexico-antigo | Michael D. Coe e Rex Koontz | 2013 | 2002 | THAMES & HUDSON | https://openlibrary.org/works/OL13603391W | ano do acervo 2013 difere da primeira edição catalogada 2002 |
| coe-os-maias | Michael D. Coe | 1966 | 1966 | Praeger; Thames and Hudson; Penguin Putnam~mass | https://openlibrary.org/works/OL526755W |  |
| coedes-estados-indianizados | George Coedès | 1968 | 1968 | University of Hawaii Press | https://openlibrary.org/works/OL9246210W |  |
| colin-waugh-taylor-liberia | Colin M. Waugh | 2011 | 2011 | Zed Books; Zed Books, Limited | https://openlibrary.org/works/OL16451978W |  |
| collier-sater-chile | Simon Collier e William F. Sater | 2004 | 2004 | Cambridge University Press | https://openlibrary.org/works/OL2974646W |  |
| conto-de-genji | Murasaki Shikibu | 1010 | 1900 | HongFan; Kawade Shobō Shinsha; C.E. Tuttle | https://openlibrary.org/works/OL2564006W | obra antiga: a URL identifica a obra, não uma edição citada |
| cormac-o-grada-grande-fome | Cormac Ó Gráda | 1999 | 1999 | Princeton University Press | https://openlibrary.org/works/OL1915509W |  |
| coronil-estado-magico | Fernando Coronil | 1997 | 1997 | University of Chicago Press | https://openlibrary.org/works/OL2641094W |  |
| costa-coroa-de-gloria | Emília Viotti da Costa | 1994 | 1994 | Oxford University Press | https://openlibrary.org/works/OL3355736W |  |
| costas-kyrris-chipre | Costas P. Kyrris | 1985 | 1985 | Nicodes Publishing House | https://openlibrary.org/works/OL12771955W |  |
| craig-taylor-la-pucelle | Craig Taylor | 2006 | 2007 | Manchester University Press | https://openlibrary.org/works/OL8332713W |  |
| craton-bahamas | Michael Craton | 1962 | 1962 | Collins; San Salvador Press | https://openlibrary.org/works/OL2653684W |  |
| daddieh-dicionario-costa-marfim | Cyril K. Daddieh | 2016 | 2016 | Rowman & Littlefield; Rowman & Littlefield Publishers | https://openlibrary.org/works/OL20477760W |  |
| darwin-empire-project | John Darwin | 2009 | 2009 | Cambridge University Press | https://openlibrary.org/works/OL18650825W |  |
| darwin-origem-1859 | Charles Darwin | 1859-11-24 | 1859 | Pocket; Debate; Books on Tape, Inc. | https://openlibrary.org/works/OL515051W | edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| david-beach-shona-zimbabue | David Beach | 1980 | 1980 | Africana Pub. Co.; Mambo; Africana Pub. Co., 1980. | https://openlibrary.org/works/OL3229763W |  |
| david-birmingham-angola | David Birmingham | 2015 | 2015 | Oxford University Press; C Hurst & Co Publishers Ltd | https://openlibrary.org/works/OL20310981W |  |
| david-chandler-camboja | David Chandler | 2007 | 2008 | Silkworm Books | https://openlibrary.org/works/OL28599816W |  |
| david-wyatt-tailandia | David K. Wyatt | 2003 | 2001 | Silkworm Books | https://openlibrary.org/works/OL45275487W |  |
| davies-campo-de-jogo-deus | Norman Davies | 1981 | 1981 | Columbia University Press | https://openlibrary.org/works/OL12378250W |  |
| davies-wheatcroft-anos-fome | R. W. Davies e Stephen G. Wheatcroft | 2004 | 2003 | Springer; Palgrave Macmillan | https://openlibrary.org/works/OL16306502W |  |
| davies-wheatcroft-fome | R. W. Davies e Stephen G. Wheatcroft | 2004 | 2003 | Springer; Palgrave Macmillan | https://openlibrary.org/works/OL16306502W |  |
| davis-holocaustos-vitorianos | Mike Davis | 2001 | 2001 | Verso Books; Verso; Tantor Audio | https://openlibrary.org/works/OL150679W |  |
| decalo-congo | Samuel Decalo | 1996 | 1996 | Rowman & Littlefield Publishers, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL2518203W |  |
| dejan-djokic-iugoslavia | Dejan Djokić | 2007 | 2007 | Columbia University Press; Oxford University Press | https://openlibrary.org/works/OL9189499W |  |
| delancey-camaroes | Mark DeLancey, Rebecca Neh Mbuh e Mark W. DeLancey | 2010 | 2010 | Scarecrow Press | https://openlibrary.org/works/OL15452596W |  |
| dennis-deletant-ceausescu | Dennis Deletant | 1995 | 1995 | M.E. Sharpe; C. Hurst | https://openlibrary.org/works/OL60213W |  |
| derek-sayer-boemia | Derek Sayer | 1998 | 1998 | Princeton University Press | https://openlibrary.org/works/OL2730967W |  |
| derry-historia-noruega | T. K. Derry | 1973 | 1973 | Clarendon Press | https://openlibrary.org/works/OL13555443W |  |
| dikotter-grande-fome | Frank Dikötter | 2010 | 2010 | Xin shi ji chu ban she; Walker & Company; Walker & Co. | https://openlibrary.org/works/OL15632797W |  |
| dirk-vandewalle-libia | Dirk Vandewalle | 2012 | 2012 | Cambridge University Press | https://openlibrary.org/works/OL16176885W |  |
| dobbs-um-minuto | Michael Dobbs | 2008 | 1998 | Thorndike Press; Alfred A. Knopf; Vintage | https://openlibrary.org/works/OL2006844W | ano do acervo 2008 difere da primeira edição catalogada 1998 |
| dower-abracando-derrota | John W. Dower | 1999 | 1999 | Blackstone Audio; W.W. Norton & Co.; Blackstone Audiobooks | https://openlibrary.org/works/OL1894081W |  |
| dubois-haiti | Laurent Dubois | 2012 | 2012 | Picador; Metropolitan Books; Holt & Company, Henry | https://openlibrary.org/works/OL16589024W |  |
| duby-historia-franca | Georges Duby (dir.) | — | 1991 | Divers; Larousse | https://openlibrary.org/works/OL19991551W | acervo sem ano |
| duggan-historia-italia | Christopher Duggan | 1994 | 1994 | Cambridge University Press | https://openlibrary.org/works/OL2941461W |  |
| dunant-souvenir-solferino-1862 | Henry Dunant | 1862 | 1862 | Imprimerie Jules-Guillaume Fick; J.-G. Fick; Fick | https://openlibrary.org/works/OL17358466W |  |
| dunbar-ortiz-historia-indigena | Roxanne Dunbar-Ortiz | 2014 | 2014 | Beacon Press; Tantor Media Inc; Tantor Audio | https://openlibrary.org/works/OL17640485W |  |
| echenberg-tirailleurs | Myron Echenberg | 1991 | 1990 | Heinemann; J. Currey; Heinemann (Txt) | https://openlibrary.org/works/OL4475070W |  |
| eisenhower-mandate-for-change | Dwight D. Eisenhower | 1963 | 1963 | New American Library; Doubleday | https://openlibrary.org/works/OL18431413W |  |
| elias-ross-tarikh-i-rashidi | Mirza Muhammad Haidar Dughlat (org. N. Elias, trad. E. Denison Ross) | 1895 | 2003 | Adamant Media Corporation | https://openlibrary.org/works/OL9270589W | ano do acervo 1895 difere da primeira edição catalogada 2003 |
| elizabeth-eldredge-lesoto | Elizabeth A. Eldredge | 1993 | 1993 | Cambridge Univ; Wits University Press; Cambridge University Press | https://openlibrary.org/works/OL4303640W |  |
| elizabeth-roberts-montenegro | Elizabeth Roberts | 2007 | 2007 | Cornell University Press; Cornell Univ. Press,; Hurst & Company | https://openlibrary.org/works/OL3913987W |  |
| elizabeth-schmidt-guine | Elizabeth Schmidt | 2005 | 2005 | Heinemann | https://openlibrary.org/works/OL5722333W |  |
| ellen-johnson-sirleaf-memoria | Ellen Johnson Sirleaf | 2009 | 2009 | Harper; HarperCollins | https://openlibrary.org/works/OL13780296W |  |
| elvin-padrao-passado-chines | Mark Elvin | 1973 | 1973 | Eyre Methuen; Stanford U.P.; Stanford University Press | https://openlibrary.org/works/OL2720322W |  |
| ernest-harsch-sankara | Ernest Harsch | 2014 | 2014 | Ohio University Press; Jacana Education | https://openlibrary.org/works/OL21548905W |  |
| euraque-republica-banana | Darío Euraque | 1996 | 1996 | The University of North Carolina Press; University of North Carolina Press | https://openlibrary.org/works/OL2550721W |  |
| evans-terceiro-reich | Richard J. Evans | — | 2008 | Allen Lane | https://openlibrary.org/works/OL20695739W | acervo sem ano; sobrenome confere; o catálogo traz o nome invertido ou com títulos |
| evans-terceiro-reich-chegada | Richard J. Evans | 2003 | 2004 | ALLEN LANE; Penguin Books, Limited; The Penguin Press | https://openlibrary.org/works/OL13618538W |  |
| ewell-venezuela | Judith Ewell | 1984 | 1984 | Hurst | https://openlibrary.org/works/OL3741939W |  |
| expugnatio-hibernica | Giraldo de Barri (Gerald of Wales) | 1189 | 1896 | D.S.Brewer; Greenwood Press; Pub. for the Early English text society, by K. Paul, Trench, Tr/UMubner & co., limited | https://openlibrary.org/works/OL4576626W | obra antiga: a URL identifica a obra, não uma edição citada; sobrenome confere; o catálogo traz o nome invertido ou com títulos |
| fairbank-china | John King Fairbank e Merle Goldman | — | 1978 | Belknap Press of Harvard University Press; Belknap Pr; Houghton Mifflin Co. | https://openlibrary.org/works/OL1355284W | acervo sem ano |
| falola-heaton-nigeria | Toyin Falola e Matthew M. Heaton | 2008 | 2008 | Cambridge University Press | https://openlibrary.org/works/OL19568637W |  |
| fausto-historia-brasil | Boris Fausto | 1994 | 1994 | Fundação para o Desenvolvimento da Educação; Edusp | https://openlibrary.org/works/OL1755822W |  |
| fawwaz-traboulsi-libano | Fawwaz Traboulsi | 2012 | 2007 | Pluto Press; PLUTO; Pluto | https://openlibrary.org/works/OL8457161W |  |
| figes-tragedia-de-um-povo | Orlando Figes | 1996 | 1996 | Audible Studios on Brilliance Audio; Johnathan Cape; Viking | https://openlibrary.org/works/OL72141W |  |
| figes-tragedia-russa | Orlando Figes | 1996 | 1996 | Audible Studios on Brilliance Audio; Johnathan Cape; Viking | https://openlibrary.org/works/OL72141W |  |
| finkelstein-silberman-biblia | Israel Finkelstein e Neil Asher Silberman | 2001 | 2001 | Touchstone; Free Press; Universiṭat Tel-Aviv | https://openlibrary.org/works/OL2183242W |  |
| finn-fuglestad-niger | Finn Fuglestad | 1983 | 1983 | Cambridge University Press | https://openlibrary.org/works/OL5589112W |  |
| fischer-objetivos-guerra | Fritz Fischer | 1961 | 1962 | Droste; Chatto & Windus; Athenäum Verlag | https://openlibrary.org/works/OL5113305W |  |
| fitzpatrick-revolucao-russa | Sheila Fitzpatrick | — | 1982 | Oxford University Press, USA; Oxford University Press; New York | https://openlibrary.org/works/OL1863447W | acervo sem ano |
| foner-give-me-liberty | Eric Foner | — | 0 |  | https://openlibrary.org/works/OL12100984W | acervo sem ano |
| foner-reconstruction | Eric Foner | 1988 | 1988 | Peter Smith Pub Inc; Perennial (HarperCollins); Foner Eric | https://openlibrary.org/works/OL1805114W |  |
| frankopan-chamado-do-oriente | Peter Frankopan | 2012 | 2012 | Vintage; W.F. Howes; Belknap Press of Harvard University Press | https://openlibrary.org/works/OL16343374W |  |
| furet-revolucao-francesa | François Furet | 1978 | 1978 | Gallimard | https://openlibrary.org/works/OL780282W |  |
| ganson-guarani-rio-prata | Barbara Ganson | 2003 | 2003 | Stanford University Press | https://openlibrary.org/works/OL8444369W |  |
| gardinier-yates-gabao | David E. Gardinier e Douglas A. Yates | 2006 | 2006 |  | https://openlibrary.org/works/OL43114959W |  |
| gerard-prunier-ruanda | Gérard Prunier | 1995 | 1995 | Columbia University Press; Fountain Publishers Ltd; Hurst | https://openlibrary.org/works/OL9245850W |  |
| gibson-astecas-sob-espanha | Charles Gibson | 1964 | 1964 | Siglo XXI de España Editores, S.A.; Stanford University Press; Siglo Veintiuno | https://openlibrary.org/works/OL1247032W |  |
| gilbert-mussolini-fascismo | Martin Blinkhorn | 1984 | 1984 | Routledge; Methuen | https://openlibrary.org/works/OL3957310W |  |
| ginsborg-italia-contemporanea | Paul Ginsborg | 1990 | 1989 | Penguin Books; Palgrave Macmillan; Einaudi | https://openlibrary.org/works/OL644205W |  |
| ginsborg-italy-discontents | Paul Ginsborg | 2001 | 2001 | Penguin; Penguin UK; Palgrave Macmillan | https://openlibrary.org/works/OL644197W |  |
| gjerset-povo-noruegues | Knut Gjerset | 1915 | 1915 | MacMillan; AMS Press; Macmillan | https://openlibrary.org/works/OL6586791W |  |
| gleijeses-esperanca-destrocada | Piero Gleijeses | 1991 | 1991 | Sine nomine; Princeton University Press; Princeton U.P. | https://openlibrary.org/works/OL4447527W |  |
| gomes-invencao-trabalhismo | Ângela Maria de Castro Gomes | 1988 | 1988 | Vértice ; Rio de Janeiro : IUPERJ; Vértice; Instituto Universitário de Pesquisas do Rio de Janeiro | https://openlibrary.org/works/OL2596253W |  |
| graham-saunders-brunei | Graham Saunders | 2002 | 1994 | RoutledgeCurzon; Oxford University Press | https://openlibrary.org/works/OL2685517W | ano do acervo 2002 difere da primeira edição catalogada 1994 |
| guha-india-after-gandhi | Ramachandra Guha | 2007 | 2007 | Harper Perennial; Gardners Books; Macmillan | https://openlibrary.org/works/OL15858520W |  |
| gutas-pensamento-grego | Dimitri Gutas | 1998 | 1998 | Routledge; Taylor & Francis Group | https://openlibrary.org/works/OL2733919W |  |
| halil-inalcik-otomanos-classico | Halil İnalcık | 1973 | 1973 | Orion Publishing Group, Limited; Weidenfeld & Nicolson; A. Caratzas | https://openlibrary.org/works/OL2332628W |  |
| halperin-donghi-america-latina | Tulio Halperín Donghi | 1969 | 1970 | Latin Amer Literary Review Pr; Alianza; Alianza Editorial | https://openlibrary.org/works/OL12159899W |  |
| harold-marcus-etiopia | Harold G. Marcus | 2002 | 1994 | University of California Press | https://openlibrary.org/works/OL3528365W | ano do acervo 2002 difere da primeira edição catalogada 1994 |
| harsch-burkina-faso-2017 | Ernest Harsch | 2017 | 2017 | Zed Books, Limited; Zed Books | https://openlibrary.org/works/OL19728326W |  |
| hasegawa-corrida-inimigo | Tsuyoshi Hasegawa | 2005 | 2005 | Belknap Press; Belknap Press of Harvard University Press | https://openlibrary.org/works/OL1860151W |  |
| heather-queda-de-roma | Peter Heather | 2005 | 2005 | Oxford University Press; Macmillan | https://openlibrary.org/works/OL3242717W |  |
| hemming-conquista-incas | John Hemming | 1970 | 1970 | Book Club Associates.; Papermac; Harcourt Brace & Co. | https://openlibrary.org/works/OL4463013W |  |
| herodoto-historias | Heródoto de Halicarnasso | -430 | 1900 | Consejo Superior de Investigaciones Científicas; Ediciones Alma Mater | https://openlibrary.org/works/OL985207W | obra antiga: a URL identifica a obra, não uma edição citada |
| hochschild-fantasma-rei-leopoldo | Adam Hochschild | 1998 | 1998 | Pan Macmillan; Houghton Mifflin Harcourt Publishing Company; Ediciones Península | https://openlibrary.org/works/OL1869541W |  |
| hoefte-suriname | Rosemarijn Hoefte | 2014 | 2013 | Palgrave Macmillan | https://openlibrary.org/works/OL20869957W |  |
| hoyland-arabia-e-os-arabes | Robert G. Hoyland | 2001 | 2001 | Taylor & Francis Group | https://openlibrary.org/works/OL21636771W |  |
| hughes-perfect-gambia | Arnold Hughes e David Perfect | 2008 | 2016 | Rowman & Littlefield Publishers, Incorporated; Rowman & Littlefield Publishers | https://openlibrary.org/works/OL20474419W | ano do acervo 2008 difere da primeira edição catalogada 2016 |
| ian-phimister-historia-economica-zimbabue | Ian Phimister | 1988 | 1988 | Longman | https://openlibrary.org/works/OL9532394W |  |
| ian-shaw-egito-antigo | Ian Shaw (org.) | 2000 | 2000 | Oxford University Press; OUP Oxford | https://openlibrary.org/works/OL16314246W |  |
| ian-talbot-paquistao | Ian Talbot | 2009 | 2010 | Palgrave Macmillan; C Hurst & Co Publishers Ltd; Oxford University Press | https://openlibrary.org/works/OL19934091W |  |
| idrissa-dicionario-niger | Rahmane Idrissa | 2020 | 2020 | Rowman & Littlefield Publishers, Incorporated | https://openlibrary.org/works/OL20746529W |  |
| im-lewis-somalia | I. M. Lewis | 2002 | 1980 | Longman; Westview Press | https://openlibrary.org/works/OL135971W | ano do acervo 2002 difere da primeira edição catalogada 1980 |
| imperato-dicionario-mali | Pascal James Imperato e Gavin H. Imperato | 2008 | 2000 | Rowman & Littlefield Publishers, Incorporated; Scarecrow Press, Incorporated | https://openlibrary.org/works/OL26458412W | ano do acervo 2008 difere da primeira edição catalogada 2000 |
| innocent-pikirayi-cultura-zimbabue | Innocent Pikirayi | 2001 | 2001 | Rowman & Littlefield Publishers, Incorporated; AltaMira Press | https://openlibrary.org/works/OL3660185W |  |
| islanders-in-the-stream-2 | Michael Craton e Gail Saunders | 1998 | 2000 | University of Georgia Press | https://openlibrary.org/works/OL19534248W |  |
| israel-republica-holandesa | Jonathan I. Israel | 1995 | 1995 | Oxford University Press, Incorporated; Oxford University Press, USA; Clarendon Press | https://openlibrary.org/works/OL1737419W |  |
| james-dunn-timor-leste | James Dunn | 2003 | 2003 | Longueville Books | https://openlibrary.org/works/OL2786591W |  |
| james-jacobinos-negros | C. L. R. James | 1938 | 1935 | Dial Press; University Microfilms International; Penguin Books | https://openlibrary.org/works/OL1155988W |  |
| james-mcdougall-argelia | James McDougall | 2017 | 2008 | Cambridge University Press | https://openlibrary.org/works/OL19722834W | ano do acervo 2017 difere da primeira edição catalogada 2008 |
| jan-bart-gewald-herero | Jan-Bart Gewald | 1999 | 1998 | David Phillips Publishers; James Currey; Ohio University Press | https://openlibrary.org/works/OL1654005W |  |
| jansen-japao-moderno | Marius B. Jansen | 2000 | 2000 | Belknap Press; Belknap Press of Harvard University Press | https://openlibrary.org/works/OL3513934W |  |
| jeremy-maclancy-vanuatu | Jeremy MacClancy | 1980 | 1980 | Vanuatu Cultural Centre; Vanuatu Cultural Centre? | https://openlibrary.org/works/OL4314007W |  |
| jespersen-historia-dinamarca | Knud J. V. Jespersen | 2004 | 2011 | Red Globe Press; Palgrave Macmillan | https://openlibrary.org/works/OL16167321W | ano do acervo 2004 difere da primeira edição catalogada 2011 |
| joe-alie-serra-leoa | Joe A. D. Alie | 1990 | 1985 | St. Martin's Press; J & M Publishers; Macmillan | https://openlibrary.org/works/OL4779423W |  |
| john-clark-congo-democracia | John F. Clark | 2008 | 2008 | Lynne Rienner Publishers; Lynne Rienner Pub | https://openlibrary.org/works/OL1980078W |  |
| john-davies-historia-de-gales | John Davies | 1993 | 2014 | Penguin Books, Limited | https://openlibrary.org/works/OL28347424W | ano do acervo 1993 difere da primeira edição catalogada 2014 |
| john-mccracken-malaui | John McCracken | 2012 | 2012 | James Currey; Boydell & Brewer, Limited | https://openlibrary.org/works/OL21040978W |  |
| john-mchugo-siria | John McHugo | 2014 | 2014 | Saqi Books; The New Press | https://openlibrary.org/works/OL19998704W |  |
| john-waiko-papua-nova-guine | John Dademo Waiko | 1993 | 1993 | OxfordUniversity Press; Oxford University Press; Oxford University Press Australia & New Zealand | https://openlibrary.org/works/OL13593368W |  |
| john-whelpton-nepal | John Whelpton | 2005 | 2005 | Cambridge University Press | https://openlibrary.org/works/OL4262826W |  |
| john-wilkinson-imamado-oma | John C. Wilkinson | 1987 | 1987 | Cambridge University Press | https://openlibrary.org/works/OL4486989W |  |
| johnson-historia-dos-piratas-1724 | Charles Johnson | 1724 | 1925 | Printed & sold by Philip Saintsbury at the Cayme Press; The Perfect Library; CreateSpace Independent Publishing Platform | https://openlibrary.org/works/OL24476788W | ano do acervo 1724 difere da primeira edição catalogada 1925; edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| josef-wiesehofer-persia-antiga | Josef Wiesehöfer | 1996 | 2001 | I. B. Tauris | https://openlibrary.org/works/OL8865682W |  |
| judge-pascoa-kishinev | Edward H. Judge | 1992 | 1992 | New York University Press | https://openlibrary.org/works/OL2954000W |  |
| judith-bennett-ilhas-salomao | Judith Bennett | 1987 | 1987 | University of Hawaii Press | https://openlibrary.org/works/OL13621186W |  |
| judson-imperio-habsburgo | Pieter M. Judson | 2016 | 2016 | Tantor Audio; The Belknap Press of Harvard University Press; Harvard University Press | https://openlibrary.org/works/OL17768452W |  |
| justin-marozzi-timur | Justin Marozzi | 2004 | 2004 | Da Capo Press; Perseus Books Group; HarperCollins Publishers | https://openlibrary.org/works/OL5934301W |  |
| kamal-salibi-jordania | Kamal Salibi | 1998 | 1993 | I.B. Tauris; Naufal; In the United States and Canada distributed by St. Martin's Press | https://openlibrary.org/works/OL3982450W |  |
| karlsson-historia-islandia | Gunnar Karlsson | 2000 | 2000 | University of Minnesota Press | https://openlibrary.org/works/OL495702W |  |
| karma-phuntsho-butao | Karma Phuntsho | 2013 | 2013 | Penguin Random House; Haus Publishing; Random House India | https://openlibrary.org/works/OL16804162W |  |
| katznelson-acao-afirmativa-branca | Ira Katznelson | 2005 | 2005 | W. W. Norton; W.W. Norton; Tantor Audio | https://openlibrary.org/works/OL2969377W |  |
| keck-pt-workers-party | Margaret E. Keck | 1992 | 1992 | Yale University Press | https://openlibrary.org/works/OL2709755W |  |
| keith-hitchins-romenia | Keith Hitchins | 2014 | 2014 | Cambridge University Press | https://openlibrary.org/works/OL19350155W |  |
| kennedy-bagda-governou | Hugh Kennedy | 2004 | 2005 | Da Capo Press | https://openlibrary.org/works/OL3275649W |  |
| kennedy-tapes | Ernest R. May e Philip D. Zelikow | 1997 | 1997 | Belknap Press; Belknap Press of Harvard University Press | https://openlibrary.org/works/OL18250140W |  |
| kenneth-perkins-tunisia | Kenneth Perkins | 2014 | 2013 | Cambridge University Press; University of Cambridge ESOL Examinations | https://openlibrary.org/works/OL17533312W |  |
| kershaw-hitler | Ian Kershaw | — | 2008 | W.W. Norton | https://openlibrary.org/works/OL20653283W | acervo sem ano |
| kinealy-fome-irlandesa | Christine Kinealy | 1994 | 1994 | Gill & Macmillan; M.H. Gill & Co. U. C.; Distributed in the U.S. and Canada by Publishers Group West | https://openlibrary.org/works/OL850049W |  |
| kinzer-homens-do-xa | Stephen Kinzer | 2003 | 2003 | John Wiley & Sons, Inc.; Wiley; Akhtarān | https://openlibrary.org/works/OL4452488W |  |
| kiwanuka-buganda | M. S. M. Kiwanuka | 1971 | 1971 | Africana Pub. Corp.; Longman; Holmes & Meier Pub | https://openlibrary.org/works/OL2336154W |  |
| klaren-peru-nacao | Peter Flindell Klarén | 2000 | 2000 | Oxford University Press | https://openlibrary.org/works/OL18268464W |  |
| klein-bolivia | Herbert S. Klein | 2003 | 2003 | Cambridge University Press; University of Cambridge ESOL Examinations; CAMBRIDGE UNIV PRESS | https://openlibrary.org/works/OL1940885W |  |
| km-de-silva-sri-lanka | K. M. de Silva | 2005 | 2005 | Educa Books /PNGN | https://openlibrary.org/works/OL8832437W |  |
| knight-caribe | Franklin W. Knight | 1978 | 1978 | Oxford University Press; OUP | https://openlibrary.org/works/OL3369026W |  |
| knight-revolucao-mexicana | Alan Knight | 1986 | 1986 | Cambridge University Press; University of Nebraska Press | https://openlibrary.org/works/OL3507717W |  |
| kotkin-stalin | Stephen Kotkin | — | 2014 | Penguin Press; Penguin Books; Penguin Books, Limited | https://openlibrary.org/works/OL19990022W | acervo sem ano |
| kotkin-stalin-1 | Stephen Kotkin | 2014 | 2014 | Penguin Press; Penguin Books; Penguin Books, Limited | https://openlibrary.org/works/OL19990022W |  |
| krauze-mexico-biografia-poder | Enrique Krauze | 1997 | 1997 | New York, NY : HarperCollinsPublishers | https://archive.org/details/mexico00enri |  |
| kreins-historia-luxemburgo | Jean-Marie Kreins | 1996 | 1996 | Presses Universitaires de France | https://openlibrary.org/works/OL12179391W |  |
| kyle-suez | Keith Kyle | 1991 | 1991 | Brand: I. B. Tauris; Weidenfeld & Nicolson; St. Martin's Press | https://openlibrary.org/works/OL2000797W |  |
| lafeber-revolucoes-inevitaveis | Walter LaFeber | 1983 | 1983 | W. W. Norton; W.W. Norton; Norton | https://openlibrary.org/works/OL580960W |  |
| lane-fox-alexandre | Robin Lane Fox | 1973 | 1973 | A. Lane; Penguin; Penguin (Non-Classics) | https://openlibrary.org/works/OL3673838W |  |
| lansana-gberie-guerra-serra-leoa | Lansana Gberie | 2005 | 2005 | C. HURST; Hurst & Company; Indiana University Press | https://openlibrary.org/works/OL9282724W |  |
| laszlo-kontler-hungria | László Kontler | 2002 | 2002 | Palgrave Macmillan | https://openlibrary.org/works/OL5963322W |  |
| leal-coronelismo | Victor Nunes Leal | 1949 | 1948 | Editora Alfa-Omega; Cambridge University Press; Companhia das Letras | https://openlibrary.org/works/OL6226878W |  |
| lembcke-spitting-image | Jerry Lembcke | 1998 | 1998 | New York University Press | https://openlibrary.org/works/OL16969514W |  |
| leon-portilla-visao-vencidos | Miguel León-Portilla | 1959 | 1959 | Universidad Nacional Autónoma de México; Universidad Nacional Autónoma de México; Universidad Nacional Autónoma | https://openlibrary.org/works/OL38416779W |  |
| leonard-thompson-africa-do-sul | Leonard Thompson | 2001 | 1990 | Jonathan Ball; Akashi Shoten; Yale University Press | https://openlibrary.org/works/OL2948153W | ano do acervo 2001 difere da primeira edição catalogada 1990 |
| leopoldina-plut-pregelj-eslovenia | Leopoldina Plut-Pregelj e Carole Rogel | 1996 | 1996 | Rowman & Littlefield Publishers, Incorporated; The Scarecrow Press, Inc.; Rowman & Littlefield Publishers | https://openlibrary.org/works/OL2941421W |  |
| lewis-paraguai-stroessner | Paul H. Lewis | 1980 | 1980 | University of North Carolina Press | https://openlibrary.org/works/OL4293809W |  |
| linda-heywood-njinga | Linda Heywood | 2017 | 2017 | Harvard University Press | https://openlibrary.org/works/OL20055240W |  |
| liniger-goumaz-guine-equatorial | Max Liniger-Goumaz | 2000 | 1979 | Scarecrow Press | https://openlibrary.org/works/OL602227W | ano do acervo 2000 difere da primeira edição catalogada 1979 |
| loveman-chile | Brian Loveman | 1979 | 1979 | Oxford University Press, USA; Oxford University Press | https://openlibrary.org/works/OL915479W |  |
| luis-francia-filipinas | Luis H. Francia | 2010 | 2010 | Bloomsbury Publishing Plc; Overlook; ABRAMS (Ignition) | https://openlibrary.org/works/OL15167442W |  |
| macfarquhar-ultima-revolucao | Roderick MacFarquhar e Michael Schoenhals | 2006 | 2006 | Harvard University Press; Belknap Press; Belknap Press of Harvard University Press | https://openlibrary.org/works/OL2154498W |  |
| madawi-al-rasheed-arabia-saudita | Madawi Al-Rasheed | 2010 | 2010 | Cambridge University Press | https://openlibrary.org/works/OL15568412W |  |
| madelung-sucessao | Wilferd Madelung | 1997 | 1997 | Cambridge University Press | https://openlibrary.org/works/OL1809526W |  |
| maklouf-cadete-e-capitao | Luiz Maklouf Carvalho | 2019 | 2019 | Todavia | https://openlibrary.org/works/OL28928049W |  |
| malyn-newitt-mocambique | Malyn Newitt | 1995 | 1995 | Indiana University Press; Hurst & Co. | https://openlibrary.org/works/OL3909323W |  |
| mann-1491 | Charles C. Mann | 2005 | 2005 | Siete Cuentos; Highbridge Audio; Highbridge Co | https://openlibrary.org/works/OL3494320W |  |
| marcus-tanner-croacia | Marcus Tanner | 1997 | 1997 | Yale University Press | https://openlibrary.org/works/OL3344656W |  |
| mark-mazower-grecia-ocupacao | Mark Mazower | 1993 | 1993 | Yale University Press | https://openlibrary.org/works/OL1865904W |  |
| marques-historia-portugal | A. H. de Oliveira Marques | 1972 | 1972 | Columbia University Press | https://openlibrary.org/works/OL10055216W |  |
| marr-al-marashi-iraque-moderno | Phebe Marr e Ibrahim al-Marashi | 2017 | 2001 | Avalon Publishing; Routledge; Westview Press | https://openlibrary.org/works/OL16151872W | ano do acervo 2017 difere da primeira edição catalogada 2001 |
| martin-medieval-russia | Janet Martin | 2007 | 2007 | Cambridge University Press | https://openlibrary.org/works/OL4920125W |  |
| martin-stuart-fox-laos | Martin Stuart-Fox | 1997 | 1997 | Cambridge University Press | https://openlibrary.org/works/OL2331164W |  |
| mary-heimann-czechoslovaquia | Mary Heimann | 2009 | 2009 | Yale University Press | https://openlibrary.org/works/OL18786285W |  |
| massie-nicolau-alexandra | Robert K. Massie | 1967 | 1967 | WORLD BOOKS; A Dell Book; quility paperback bok club | https://openlibrary.org/works/OL43044361W |  |
| massie-romanov-capitulo-final | Robert K. Massie | 1995 | 1995 | Books on Tape, Inc.; Random, (1995).; Ballantine Books | https://openlibrary.org/works/OL84463W |  |
| max-hastings-guerra-vietna | Max Hastings | 2018 | 2018 | HarperCollins Publishers; Hollands Diep | https://openlibrary.org/works/OL27471268W |  |
| maximiano-barbudos-sujos-fatigados | Cesar Campiani Maximiano | 2010 | 2010 | Grua | https://openlibrary.org/works/OL16344036W |  |
| maxwell-conflicts-conspiracies | Kenneth Maxwell | 1973 | 1973 |  | https://openlibrary.org/works/OL11082780W |  |
| mc-ricklefs-indonesia | M. C. Ricklefs | 2008 | 2008 | Brand: Palgrave Macmillan; Red Globe Press; Palgrave Macmillan | https://openlibrary.org/works/OL20718098W |  |
| mccann-alianca-brasil-eua | Frank D. McCann | 1973 | 1973 | Princeton University Press | https://openlibrary.org/works/OL5648964W |  |
| mccullough-caminho-entre-mares | David McCullough | 1977 | 1977 | Simon and Schuster; History Book Club by arrangement with Simon and Schuster; Books On Tape | https://openlibrary.org/works/OL2820738W |  |
| mcfarland-rupley-burkina-faso | Daniel Miles McFarland e Lawrence Rupley | 1998 | 1978 | Rowman & Littlefield Publishers, Incorporated; Scarecrow Press, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL2702036W | ano do acervo 1998 difere da primeira edição catalogada 1978 |
| mcnamara-in-retrospect | Robert S. McNamara | 1995 | 1995 | Vintage Books; Crown; Thre Giwoi | https://openlibrary.org/works/OL2566530W |  |
| megastenes-indika | Megástenes | — | 2014 | CreateSpace Independent Publishing Platform | https://openlibrary.org/works/OL40559735W | acervo sem ano; edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| mello-tempo-dos-flamengos | José Antônio Gonsalves de Mello | 1947 | 1947 | Governo de Pernambuco, Secretaria de Educação e Cultura, Departamento de Cultura; Fundação Joaquim Nabuco, Editora Massangana; Instituto Nacional do Livro, Fundação Nacional Pró-Memória | https://openlibrary.org/works/OL1754724W |  |
| michael-casey-kuwait | Michael S. Casey | 2007 | 2007 | Greenwood Press; ABC-CLIO, LLC | https://openlibrary.org/works/OL9394049W |  |
| michael-king-nova-zelandia | Michael King | 2003 | 2003 | Penguin Books | https://openlibrary.org/works/OL839661W |  |
| michael-lynch-escocia | Michael Lynch | 1991 | 1991 | Pimlico; Ebury Publishing; PIMLICO | https://openlibrary.org/works/OL3986312W |  |
| mike-mcgovern-costa-marfim | Mike McGovern | 2011 | 2010 | The University of Chicago Press | https://openlibrary.org/works/OL18647146W |  |
| miranda-vickers-albania | Miranda Vickers | 1995 | 1995 | I.B. Tauris; I. B. Tauris & Company, Limited; Bloomsbury Publishing Plc | https://openlibrary.org/works/OL495512W |  |
| molina-palmer-costa-rica | Iván Molina e Steven Palmer | 1997 | 2002 | Universidad de Costa Rica | https://openlibrary.org/works/OL13214543M |  |
| morales-carrion-porto-rico | Arturo Morales Carrión | 1983 | 1983 | W.W. Norton; American Association for State and Local History | https://openlibrary.org/works/OL2178667W |  |
| morton-historia-canada | Desmond Morton | 1983 | 1983 | McClelland & Stewart; Hurtig Publishers; Hurtig Publ | https://openlibrary.org/works/OL653043W |  |
| morton-ramsay-mgadla-botsuana | Fred Morton, Jeff Ramsay e Part Themba Mgadla | 2008 | 1996 | Rowman & Littlefield Publishers, Incorporated; Scarecrow Press, Incorporated; Rowman & Littlefield Publishers | https://openlibrary.org/works/OL2615877W | ano do acervo 2008 difere da primeira edição catalogada 1996 |
| moura-autonomia-na-dependencia | Gerson Moura | 1980 | 1980 | Editora Nova Fronteira | https://openlibrary.org/works/OL3206981W |  |
| moya-pons-republica-dominicana | Frank Moya Pons | 1995 | 1994 | Hispaniola Books Corp; Markus Wiener Publishers; Hispaniola Books | https://openlibrary.org/works/OL848696W |  |
| mundt-dicionario-costa-marfim | Robert J. Mundt | 1995 | 1995 | Scarecrow Press | https://openlibrary.org/works/OL3751756W |  |
| mutibwa-uganda | Phares Mutibwa | 1992 | 1992 | Hurst; Fountain Publishers; Africa World Press | https://openlibrary.org/works/OL3449824W |  |
| nahum-uruguai | Benjamín Nahum | 1993 | 2004 | Ediciones de la Banda Oriental | https://openlibrary.org/works/OL1755683W | ano do acervo 1993 difere da primeira edição catalogada 2004 |
| nehemia-levtzion-gana-mali | Nehemia Levtzion | 1973 | 1973 | Africana Pub. Co.; Methuen | https://openlibrary.org/works/OL3470139W |  |
| nerin-ultima-selva | Gustau Nerín | 2010 | 2010 | Los Libros de la Catarata | https://openlibrary.org/works/OL22392696W |  |
| nicolau-brasil-dobrou-a-direita | Jairo Nicolau | 2020 | 2020 | Editora Zahar | https://openlibrary.org/works/OL45364455W |  |
| noel-malcolm-bosnia | Noel Malcolm | 1994 | 1994 | Pan Books; MacMillan; Papermac | https://openlibrary.org/works/OL1734101W |  |
| norden-voyage-egypte-nubie | Frederic Louis Norden | 1755 | 1755 | Imprimerie de la Maison Royale | https://openlibrary.org/works/OL33130322W |  |
| norma-kriger-guerrilha-zimbabue | Norma J. Kriger | 1992 | 1991 | Cambridge University Press; Baobab Books | https://openlibrary.org/works/OL4476912W |  |
| nzongola-ntalaja-congo | Georges Nzongola-Ntalaja | 2002 | 2002 | Zed Books; Zed Books, Limited; Distributed in the USA exclusively by Palgrave | https://openlibrary.org/works/OL2248775W |  |
| oyama-tormenta | Thais Oyama | 2020 | 2020 | Companhia das Letras | https://openlibrary.org/works/OL32312503W |  |
| palacios-colombia | Marco Palacios | 2006 | 2006 | Duke University Press | https://openlibrary.org/works/OL2348880W |  |
| parana-lula-filho-do-brasil | Denise Paraná | 2002 | 2003 | Editora Fundação Perseu Abramo | https://openlibrary.org/works/OL2595577W |  |
| parker-brother-sam | Phyllis R. Parker | 1979 | 1979 | University of Texas Press | https://openlibrary.org/works/OL6807886W |  |
| patrick-chabal-cabral | Patrick Chabal | 1983 | 1983 | Africa World Press; Cambridge University Press | https://openlibrary.org/works/OL1959001W |  |
| paul-dresch-iemen | Paul Dresch | 2000 | 2000 | Cambridge University Press | https://openlibrary.org/works/OL4778406W |  |
| paul-farmer-ebola | Paul Farmer | 2020 | 2020 | Farrar, Straus & Giroux; Picador; Farrar, Straus and Giroux | https://openlibrary.org/works/OL20922623W |  |
| paxton-vichy | Robert O. Paxton | 1972 | 1972 | Barrie & Jenkins; Alfred A. Knopf; Editorial Noguer | https://openlibrary.org/works/OL3348970W |  |
| perez-brignoli-america-central | Héctor Pérez Brignoli | 1989 | 1989 | University of California Press | https://openlibrary.org/works/OL2191666W |  |
| perez-cuba | Louis A. Pérez Jr. | 1988 | 1988 | Greenwood Press; Greenwood; Oxford University Press | https://openlibrary.org/works/OL1800844W |  |
| pernoud-clin-joana | Régine Pernoud e Marie-Véronique Clin | 1986 | 1988 | Nathan | https://openlibrary.org/works/OL34674381W |  |
| pierre-kalck-centro-africana | Pierre Kalck | 2005 | 1980 | Scarecrow Press | https://openlibrary.org/works/OL3028668W | ano do acervo 2005 difere da primeira edição catalogada 1980 |
| platt-outono-reino-celestial | Stephen R. Platt | 2012 | 2011 | Alfred A. Knopf; Knopf Doubleday Publishing Group; Recorded Books, Inc. and Blackstone Publishing | https://openlibrary.org/works/OL16142499W |  |
| pomeranz-grande-divergencia | Kenneth Pomeranz | 2000 | 2000 | Princeton University Press | https://openlibrary.org/works/OL2000267W |  |
| preston-guerra-civil-espanhola | Paul Preston | 1986 | 2001 | Imperial War Museum | https://openlibrary.org/works/OL3956730W | ano do acervo 1986 difere da primeira edição catalogada 2001 |
| price-first-time | Richard Price | 1983 | 1983 | Johns Hopkins University Press, c1983.; University of Chicago Press; Johns Hopkins University Press | https://openlibrary.org/works/OL2700197W |  |
| randrianja-ellis-madagascar | Solofo Randrianja e Stephen Ellis | 2009 | 2007 | Kessinger Publishing, LLC | https://openlibrary.org/works/OL7211539W |  |
| razmik-panossian-armenios | Razmik Panossian | 2006 | 2006 | Columbia University Press | https://openlibrary.org/works/OL17821513W |  |
| rediker-viloes-de-todas-as-nacoes | Marcus Rediker | 2004 | 2004 | Beacon Press; Verso Books | https://openlibrary.org/works/OL4961013W |  |
| rene-lemarchand-burundi | René Lemarchand | 1994 | 1994 | Woodrow Wilson Center Press; Cambridge University Press | https://openlibrary.org/works/OL2590501W |  |
| reynolds-fiefs-vassals | Susan Reynolds | 1994 | 1994 | Oxford University Press; Oxford University Press, USA; Clarendon Press | https://openlibrary.org/works/OL1735990W |  |
| rf-foster-irlanda-moderna | R. F. Foster | 1988 | 1988 | Penguin Books; Penguin; Allen Lane | https://openlibrary.org/works/OL2947167W |  |
| rhodes-bomba-atomica | Richard Rhodes | 1986 | 1986 | Simon & Schuster Paperbacks; Simon & Schuster; Simon & Schuster Audio and Blackstone Audio | https://openlibrary.org/works/OL2617750W |  |
| richard-clogg-grecia | Richard Clogg | 2013 | 2002 | Cambridge University Press | https://openlibrary.org/works/OL17390726W | ano do acervo 2013 difere da primeira edição catalogada 2002 |
| richard-miles-cartago | Richard Miles | 2010 | 2010 | Penguin Group; Allen Lane; Penguin Books | https://openlibrary.org/works/OL16012569W |  |
| rj-crampton-bulgaria | R. J. Crampton | 2005 | 1997 | Cambridge University Press | https://openlibrary.org/works/OL2618987W | ano do acervo 2005 difere da primeira edição catalogada 1997 |
| rock-argentina | David Rock | 1987 | 1987 | I B Tauris & Co Ltd; University of California Press; Alianza | https://openlibrary.org/works/OL4272733W |  |
| rodney-guiana-trabalhadores | Walter Rodney | 1981 | 1981 | The Johns Hopkins University Press; Heinemann Educational; Johns Hopkins University Press | https://openlibrary.org/works/OL4062007W |  |
| roger-gocking-gana | Roger S. Gocking | 2005 | 2005 | Greenwood Press | https://openlibrary.org/works/OL14849080W |  |
| rolandsen-daly-sul-sudao | Øystein H. Rolandsen e M. W. Daly | 2016 | 2016 | Cambridge University Press | https://openlibrary.org/works/OL19726226W |  |
| romero-argentina-contemporanea | Luis Alberto Romero | 1994 | 1994 | Fondo de Cultura Económica; Fondo de Cultura Económica | https://openlibrary.org/works/OL2897894W |  |
| ronald-suny-georgia | Ronald Grigor Suny | 1994 | 1988 | Indiana University Press in association with Hoover Institution Press, Stanford University, Stanford, Calif.; I.B. Tauris & Co Ltd Publishers; Indiana University Press | https://openlibrary.org/works/OL2675420W | ano do acervo 1994 difere da primeira edição catalogada 1988 |
| ropp-panama-politica | Steve C. Ropp | 1982 | 1982 | Hoover Institution Press; ABC-CLIO, LLC; Praeger | https://openlibrary.org/works/OL6446733W |  |
| rosenberg-weisfelder-lesoto | Scott Rosenberg e Richard F. Weisfelder | 2013 | 2003 | Rowman & Littlefield Publishers, Incorporated; Scarecrow Press, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL21055147W | ano do acervo 2013 difere da primeira edição catalogada 2003 |
| ruth-iyob-eritreia | Ruth Iyob | 1995 | 1995 | Cambridge University Press | https://openlibrary.org/works/OL3474031W |  |
| samuel-decalo-benin | Samuel Decalo | 1995 | 1987 | Scarecrow Press, Incorporated; Rowman & Littlefield Publishing Group, Incorporated; Scarecrow Press | https://openlibrary.org/works/OL2518212W | ano do acervo 1995 difere da primeira edição catalogada 1987 |
| samuel-decalo-togo | Samuel Decalo | 1996 | 2000 | Rowman & Littlefield Publishers; Rowman & Littlefield Publishers, Incorporated; Rowman & Littlefield Publishing Group, Incorporated | https://openlibrary.org/works/OL25769211W |  |
| sc-rowell-lituania | S. C. Rowell | 1994 | 1994 | Cambridge University Press | https://openlibrary.org/works/OL3922637W |  |
| schama-historia-gra-bretanha | Simon Schama | — | 2000 | Sound Library; BBC Audiobooks America; Bbc Book Pub | https://openlibrary.org/works/OL8384010W | acervo sem ano |
| schama-riqueza-embaracosa | Simon Schama | 1987 | 1987 | Contact; Fontana Press; Gallimard | https://openlibrary.org/works/OL14865999W |  |
| schultz-versalhes-tropical | Kirsten Schultz | 2001 | 2001 | Routledge; Taylor & Francis Group | https://openlibrary.org/works/OL8104462W |  |
| schwarcz-starling-brasil | Lilia Moritz Schwarcz e Heloisa Murgel Starling | 2015 | 2015 | Temas e Debates | https://openlibrary.org/works/OL26247340W |  |
| scott-suecia-historia | Franklin D. Scott | 1977 | 1977 | Southern Illinois University Press; University of Minnesota Press | https://openlibrary.org/works/OL4618717W |  |
| sean-duffy-irlanda-medieval | Seán Duffy | 1997 | 1997 | Macmillan | https://openlibrary.org/works/OL11742236W |  |
| seitenfus-brasil-de-vargas | Ricardo Seitenfus | 1985 | 1985 | Companhia Editora Nacional | https://openlibrary.org/works/OL1010239W |  |
| sen-pobreza-fomes | Amartya Sen | 1981 | 1981 | Oxford University Press; Clarendon Press; Oxford University Press, 1982. | https://openlibrary.org/works/OL116532W |  |
| serhii-plokhy-ucrania | Serhii Plokhy | 2015 | 2015 | Basic Books; Penguin Books, Limited; Tantor Audio | https://openlibrary.org/works/OL20220008W |  |
| shaw-oxford-egito-antigo | Ian Shaw (org.) | 2000 | 2000 | Oxford University Press; OUP Oxford | https://openlibrary.org/works/OL16314246W |  |
| sheehan-bright-shining-lie | Neil Sheehan | 1988 | 1988 | Random House Trade; Cape; Picador | https://openlibrary.org/works/OL3063447W |  |
| shirer-terceiro-reich | William L. Shirer | 1960 | 1734 | fawcett world library; RosettaBooks; Simon and Schuster | https://openlibrary.org/works/OL47181W | ano do acervo 1960 difere da primeira edição catalogada 1734 |
| singer-sentidos-do-lulismo | André Singer | 2012 | 2012 | Companhia das Letras | https://openlibrary.org/works/OL23388557W |  |
| singleton-historia-finlandia | Fred Singleton | 1989 | 1989 | Cambridge University Press | https://openlibrary.org/works/OL568692W |  |
| skinner-maquiavel | Quentin Skinner | 1981 | 1981 | Hill and Wang; Oxford University Press | https://openlibrary.org/works/OL15843914W |  |
| smith-rasputin | Douglas Smith | 2016 | 2016 | Farrar, Straus and Giroux | https://openlibrary.org/works/OL20043004W |  |
| snorri-heimskringla | Snorri Sturluson | 1230 | 1697 | Dent; Sprotin.; Sine nomine | https://openlibrary.org/works/OL39671644W | obra antiga: a URL identifica a obra, não uma edição citada |
| snyder-bloodlands | Timothy Snyder | 2010 | 2010 | Blackstone Audio, Inc.; GALAXIA; Galaxia Gutenberg, S.L. | https://openlibrary.org/works/OL15688711W |  |
| snyder-terras-de-sangue | Timothy Snyder | 2010 | 2010 | Blackstone Audio, Inc.; GALAXIA; Galaxia Gutenberg, S.L. | https://openlibrary.org/works/OL15688711W |  |
| socrates-escolastico-historia-eclesiastica | Sócrates Escolástico | 440 | 2017 | Ciudad Nueva | https://openlibrary.org/works/OL42985057W | obra antiga: a URL identifica a obra, não uma edição citada; sobrenome confere; o catálogo traz o nome invertido ou com títulos |
| spector-eagle-against-the-sun | Ronald H. Spector | 1985 | 1984 | Free Press; Vintage Books; Easton Press | https://openlibrary.org/works/OL3935955W |  |
| stephen-jones-georgia-pos-independencia | Stephen F. Jones | 2013 | 2012 | I.B. Tauris | https://openlibrary.org/works/OL20409925W |  |
| stoker-dracula-1897 | Bram Stoker | 1897 | 1897 | Sterling Publishing Co., Inc.; W.W. Norton & Co.; Charles E. Tuttle | https://openlibrary.org/works/OL85892W | edição achada é de publicação independente; confirma a obra, não uma edição de referência |
| stora-guerra-argelia | Benjamin Stora | 1991 | 1991 | La Découverte & Syros; La Découverte; La Découverte | https://openlibrary.org/works/OL135389W |  |
| stuart-macintyre-australia | Stuart Macintyre | 2004 | 2009 | Cambridge University Press | https://openlibrary.org/works/OL16974152W |  |
| taner-akcam-genocidio-armenio | Taner Akçam | 2006 | 2006 | New York : Metropolitan Books | https://archive.org/details/shamefulactarmen00ak | sobrenome confere; o catálogo traz o nome invertido ou com títulos |
| terence-ranger-revolta-1896 | Terence Ranger | 1967 | 1967 | London: Heinemann | https://archive.org/details/inserviceofrache0000mars_p4k5 |  |
| thant-myint-u-birmania | Thant Myint-U | 2006 | 2006 | Farrar, Straus and Giroux | https://openlibrary.org/works/OL8034309W |  |
| thant-myint-u-birmania-oculta | Thant Myint-U | 2019 | 2000 |  | https://archive.org/details/susthargyianyarmyaywhenleimposterissusssssspeeeeeeeeeeepeeeeeeeeeepooooopooooooo | ano do acervo 2019 difere da primeira edição catalogada 2000 |
| thapar-early-india | Romila Thapar | 2002 | 2002 | University of California Press; Allen Lane | https://openlibrary.org/works/OL360026W |  |
| thomas-barfield-afeganistao | Thomas Barfield | 2010 | 2010 | Princeton University Press | https://openlibrary.org/works/OL15520095W |  |
| thomas-de-waal-jardim-negro | Thomas de Waal | 2013 | 2013 | New York University Press | https://openlibrary.org/works/OL19708547W |  |
| thompson-classe-operaria | E. P. Thompson | 1963 | 1963 | V. Gollancz; Penguin Books, Limited; Orion Publishing Group, Limited | https://openlibrary.org/works/OL2761522W |  |
| thurston-boko-haram | Alexander Thurston | 2018 | 2017 | Princeton University Press | https://openlibrary.org/works/OL19729526W |  |
| tim-judah-servios | Tim Judah | 1997 | 1997 | Yale University Press | https://openlibrary.org/works/OL3357106W |  |
| tom-devine-escocia | T. M. Devine | 1999 | 1999 | Penguin Books; Viking; Penguin (Non-Classics) | https://openlibrary.org/works/OL66833W |  |
| totman-historia-japao | Conrad Totman | — | 2000 | Blackwell Pub | https://openlibrary.org/works/OL1894247W | acervo sem ano |
| uzi-rabi-oma-said-bin-taimur | Uzi Rabi | 2006 | 2006 | Sussex Academic Press | https://openlibrary.org/works/OL5826502W |  |
| victor-sebestyen-1956 | Victor Sebestyen | 2006 | 2006 | Weidenfeld & Nicolson History; Pantheon; Vintage | https://openlibrary.org/works/OL8036321W |  |
| vincent-bevins-metodo-jacarta | Vincent Bevins | 2020 | 2020 | Public Affairs; PublicAffairs; Capitán Swing | https://openlibrary.org/works/OL20781307W |  |
| walker-nicaragua | Thomas W. Walker | 1981 | 1981 | Avalon Publishing; ReadHowYouWant.com, Limited; Westview Press | https://openlibrary.org/works/OL13421116W |  |
| westad-guerra-fria | Odd Arne Westad | 2017 | 2017 | Basic Books; Penguin Books, Limited; Highbridge Audio and Blackstone Publishing | https://openlibrary.org/works/OL19715211W |  |
| whigham-guerra-paraguai | Thomas L. Whigham | 2002 | 2002 | University of Nebraska Press | https://openlibrary.org/works/OL2914511W |  |
| white-paraguai-autonomia | Richard Alan White | 1978 | 1978 | University of New Mexico Press; Ediciones La República | https://openlibrary.org/works/OL5610194W |  |
| whitman-modelo-americano | James Q. Whitman | 2017 | 2017 | Princeton University Press; Armand Colin | https://openlibrary.org/works/OL17761716W |  |
| wickham-heranca-de-roma | Chris Wickham | 2009 | 2009 | Penguin (Non-Classics); Penguin USA, Inc. | https://openlibrary.org/works/OL14992160W |  |
| willem-van-schendel-bangladesh | Willem van Schendel | 2009 | 2009 | Cambridge University Press | https://openlibrary.org/works/OL3217478W |  |
| william-mallinson-chipre | William Mallinson | 2005 | 2005 | I. B. Tauris & Company, Limited; I.B. Tauris; I. B. Tauris | https://openlibrary.org/works/OL9034744W |  |
| williams-capitalismo-escravidao | Eric Williams | 1944 | 2018 | Franklin Classics | https://openlibrary.org/works/OL38061905W | ano do acervo 1944 difere da primeira edição catalogada 2018 |
| williams-trinidad-tobago | Eric Williams | 1962 | 1962 | Transatlantic Arts; Andre Deutsch; Printed by PNM Pub. Co. | https://openlibrary.org/works/OL3041399W |  |
| winkler-caminho-oeste | Heinrich August Winkler | — | 2000 | Bundeszentrale für Politische Bildung; C.H.Beck; Beck | https://openlibrary.org/works/OL2843438W | acervo sem ano |
| witte-belgica-politica | Els Witte, Jan Craeybeckx e Alain Meynen | 2000 | 2001 | Vub Brussels University Press | https://openlibrary.org/works/OL15020637W |  |
| woodard-republica-piratas | Colin Woodard | 2007 | 2007 | Harvest Books; Mariner Books; Harcourt | https://openlibrary.org/works/OL5725348W |  |
| xuanzang-relato | Xuanzang | 646 | 1884 | Wen xue gu ji kan xing she; Oriental Books Reprint Corp.; [exclusively distributed by Munshiram Manoharlal; K. Paul, Trench, Trübner | https://openlibrary.org/works/OL639996W | obra antiga: a URL identifica a obra, não uma edição citada |

## Já tinham URL (1)

| id | título | url |
| --- | --- | --- |
| piso-marcgrave-historia-naturalis-1648 | Historia Naturalis Brasiliae | https://commons.wikimedia.org/wiki/File:Historia_Naturalis_Brasiliae_(IA_dli.granth.71624).pdf |

