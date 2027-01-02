# Checklist: nuovo sito Pleom

Il nuovo sito è online dal 26 dicembre 2026. Qui c'è quello che resta da fare.
Le modifiche vanno sul branch `main` e sono subito online.
(La cartella inizia con `_`, così GitHub Pages non la pubblica.)

## 1. Richieste di Samuele

- [ ] **Ottimizzare il sito da mobile** (home, Servizi, Progetti, menu, footer)
  - [x] sezioni bloccate anche su telefono, senza script che insegue lo scroll
  - [x] card con foto in caroselli orizzontali (Tecnologie, Progetti, Servizi, archivio): foto grande sopra, testi sotto, pallini fuori dalla card; tecnologie e progetti senza descrizione; Processo con le 4 card che si girano
  - [x] un solo corpo per tutti i testi (`--text` in blocks.css), titoli delle sezioni più piccoli e più staccati dalla navbar
  - [x] blocco delle card alto uguale in tutte le sezioni (`--cards`), stesso spazio fra navbar, titolo, card, testo e bordo in basso (`--space`), misurato con la barra del browser aperta (fisso, non cambia scorrendo; su iPhone l'altezza viene dal modello, non da `svh`)
  - [x] menu e footer con Home, Servizi, Progetti in tutte le pagine
- [ ] **Riscrivere meglio i testi di tutte le card**
  - [ ] 4 fasi del processo
  - [ ] 6 tecnologie
  - [ ] 5 servizi e il testo in fondo alla pagina Servizi
  - [ ] 6 progetti in home e 7 in archivio
- [ ] **Card dei progetti**
  - [ ] aggiungere elementi alle card (da definire quali)
  - [ ] sistemare i progetti esposti in home (ora 6)
  - [ ] sistemare i progetti esposti nell'archivio (ora 7)

## 2. Contenuti da completare

- [ ] Cambiare le foto di Bridge Manufacturing e Custom branding in Servizi (ora sono le stesse di Progetti)
- [ ] Confermare che "Decorazioni natalizie" sia il progetto di Frolla e che la foto sia giusta
- [x] Nomi nell'hero: "Organizer da ufficio" e "Tag personalizzati" (Piantala), quest'ultimo in tutto il sito; l'indirizzo della pagina resta `progetto-allestimento-b2b`
- [ ] Almeno altri 2 oggetti per l'hero (con 6 diversi se ne vedono 6 alla volta, ora 4), e un PNG più grande del centrotavola (almeno 900 px)

## 3. Pagine

- [x] Cinque pagine dei servizi individuali, IT/EN, con illustrazioni SVG, link dalla pagina Servizi, transizioni della home e sitemap.
- [ ] Verificare su dispositivi reali impaginazione e testi dei nuovi servizi.

- [x] Footer nuovo: un foglio grigio largo quanto lo schermo, con link, lingua (menu a tendina) e una riga con copyright, privacy e cookie; da telefono sale con lo scroll mentre la pagina resta ferma, fino allo stesso spazio che c'è fra card e testo, poi scorrono insieme (home compresa); su telefono si vede solo scorrendo
- [x] Versione inglese in `en/`, creata da `_note/en.py` con le traduzioni di `_note/en.json` (rilanciarlo a ogni modifica)
  - [ ] Far rileggere le traduzioni, soprattutto la privacy policy
- [x] Vecchia versione rimossa: pagine Vision e Sostenibilità, loro foto e loghi clienti, script e stili che usavano solo loro (tutto recuperabile dalla cronologia di GitHub, prima del 29/12/2026)
- [x] Pagine dei singoli progetti (`progetto-….html`), collegate dalle card dell'archivio e dagli oggetti dell'hero
  - [ ] Dati mancanti (ora c'è una lineetta): Wedge, Globulo, Twist, Tag personalizzati: tecnologia, materiale, anno; Portachiavi: materiale, anno; Decorazioni natalizie: anno
  - [x] Clic sulla foto grande: a tutto schermo, nelle proporzioni originali
  - [ ] Foto: 3 posti vuoti (`foto-vuota.svg`) da riempire in Twist, Decorazioni natalizie, Portachiavi; 2 foto per Giro, Wedge, Globulo, Tag personalizzati (fino a 4)
  - [ ] Descrizioni definitive (ora c'è quella di Giro, le altre riprendono le card)
  - [ ] Nome: "Sottobicchiere Giro" nella pagina e nell'hero, "Sottobicchieri Giro" nelle card
  - [ ] Pagina per l'organizer da ufficio
- [ ] Portare Privacy e 404 alla grafica nuova (la navbar è già aggiornata)

## 4. Funzioni e parte legale

- [ ] Form contatti: ora apre l'app di posta del visitatore. Collegarlo a un servizio di invio, o decidere di lasciarlo così
- [x] Newsletter tolta dal footer, dagli script e dalla privacy policy
- [ ] Privacy policy: inserire i dati legali del titolare (ora c'è solo "Pleom") e aggiornarla se cambia il form

## 5. Controlli sul sito online

- [ ] Safari su Mac
- [ ] iPhone e Android veri
- [ ] Link, form, tastiera e velocità di caricamento su tutte le pagine

## Fatto

- [x] Pubblicazione: nuova home, Servizi e Progetti online, con dati per Google, sitemap e link aggiornati
- [x] Home nuova per desktop: hero, processo, tecnologie, progetti, contatti
- [x] Pagina Progetti (archivio) per desktop: tre card per riga (foto quadrata, sotto nome e cliente) che scorrono verso il basso; su telefono la card arriva fino alla barra del browser, con lo stesso spazio che c'è sotto il titolo
- [x] Pagina Servizi per desktop: card apribili come nella home e testo sotto
- [x] Navbar nuova
- [x] Desktop: metà scroll per attraversare la home
- [x] Processo: icone vettoriali in assonometria obliqua
- [x] Telefono: dissolvenza fra le sezioni , titolo card e testo insieme
- [x] Home, telefono: parte centrale quadrata in tutte le sezioni e quattro spazi uguali
- [x] Home, telefono: form in un'unica card nera
- [x] Telefono: la dissolvenza non si interrompe più a metà strisciata
- [x] Telefono, hero: il cursore va su un prodotto solo quando il nome si legge
- [x] Telefono: la strisciata cambia sezione senza far scorrere la pagina (su iPhone la dissolvenza si perdeva)
- [x] Telefono, hero: la freccia non resta più ferma in attesa
- [x] Tecnologie: cronometri dei tempi; telefono: pallini con pill che svaniscono 3 s dopo lo swipe, il carosello riparte da capo quando si cambia sezione, form con più aria
- [x] Hero: scritta più grande (66 px da pc, 42 da telefono), ferma
- [ ] Home: testi definitivi
- [x] Processo: titoli nella linea sotto le card, al posto di "Fase 1-4" (desktop)
- [x] Oggetti dell'hero più grandi, con un flusso costante sopra e sotto il titolo, senza doppioni e con entrata in dissolvenza
- [x] Telefono: titolo dell'hero a metà fra la navbar e la barra del browser aperta
- [x] Telefono: nell'hero un cursore finto passa da un prodotto all'altro e ne mostra il nome per 5 secondi
- [x] Nuova frase dell'hero: "Il tuo Brand come non l'hai mai toccato."
- [x] Card dell'archivio che compaiono e svaniscono in dissolvenza ogni volta che entrano ed escono dallo schermo
- [x] Sfumatura che nasconde i contenuti dietro e sopra la navbar (desktop e tablet)
- [x] Arashiyama tolto dai progetti, Portachiavi per Casali Solutions in home e archivio
- [x] Navbar più larga e più in alto, con i contenuti di tutte le pagine riallineati (desktop)
- [x] Telefono in orizzontale: fasce nere fino al bordo fisico (viewport-fit=cover solo in orizzontale), scala tipografica del telefono in verticale, 36px fra titolo e card e 64px fra sezioni; scroll naturale dei servizi mantenuto
- [x] Servizi desktop: illustrazioni più grandi verso sinistra, CTA delle card in basso con margini simmetrici e pillola più larga; pulsante invio form con peso normale
- [x] Pillole desktop uniformate a Contattaci: 42px di altezza, 22px di padding laterale e stesso corpo tipografico, larghezza secondo il testo, semibold (600) e colori invariati
- [x] Archivio Progetti: copertine WebP trasparenti ove disponibili (sei progetti), su desktop e mobile; foto originali mantenute per Globulo e Twist
- [x] Home: nomi delle quattro fasi del processo in regular (400), desktop e mobile, italiano e inglese
- [x] Archivio Progetti: sfondo bianco per le sole copertine WebP scontornate.
- [x] Schede dei progetti: WebP scontornato come foto iniziale e prima miniatura, ove disponibile (sei progetti); le foto ambientate restano nella galleria.
- [x] Globulo: aggiunte due foto di dettaglio in WebP; rimossa dalla galleria la foto con Arashiyama (restano tre foto).
- [x] Casali Solutions: aggiunta una foto ambientata dell’organizer in WebP, in terza posizione della galleria.
- [x] Archivio Progetti desktop: padding delle card uniformato a 30u come le fisarmoniche; mobile invariato.
- [x] Globulo: WebP trasparente nella rotazione Hero (pillola Globulo), copertina archivio e prima foto nella scheda; versione leggera per Hero e miniature, originale per lo zoom.
- [x] Globulo: rimossa dalla scheda la vecchia foto non scontornata; restano WebP trasparente e due foto di dettaglio.
- [x] Schede Wedge, Decorazioni natalizie e Globulo: dati di produzione, anno, descrizioni e meta description aggiornati in IT/EN.
- [x] Schede Twist, Piantala, Casali Solutions e FKA 059: specifiche e testi aggiornati in IT/EN.
- [x] Globulo: WebP trasparente sostituito con versione dai toni più caldi; margini trasparenti rifilati, cache aggiornata.
