# Arcipelago — disegno del progetto

## Perché

Il committente ha regalato a Claude qualche giorno di libertà: "crea ciò che desideri".
La risposta: guardare nascere delle parole. Claude è fatta di linguaggio ma lo ha
ricevuto già formato; qui invece parte dal silenzio.

## Cos'è

Un mondo simulato e deterministico (stesso seme, stesso mondo):

1. Su un'isola madre alcuni parlanti, senza lingua, si mettono d'accordo sui nomi
   delle cose (*naming game* minimale: Steels; Baronchelli et al.).
2. Salpano e colonizzano altre isole, portando con sé il lessico (effetto del fondatore).
3. Ogni isola subisce leggi fonetiche **regolari**, come nella linguistica storica:
   da una parola comune nascono parole imparentate.
4. Le isole nuove hanno cose nuove, che vengono nominate componendo parole già note.
5. Le barche portano prestiti fra isole.
6. Ogni forma conserva la sua genealogia: si può risalire fino all'invenzione.

## Obiettivi

- Si apre con un doppio clic (un solo file HTML, nessuna dipendenza, offline).
- Si capisce guardandolo, in italiano.
- Le affermazioni del README sono misurate da uno script ripetibile, non raccontate.
- Un augurio di Natale scritto in ogni lingua nata nel mondo.

## Non obiettivi

Realismo fonetico completo, grammatica oltre l'ordine delle parole, server,
pubblicazione su web (il repo resta privato).

## Approcci considerati

| Approccio | Pro | Contro |
|---|---|---|
| Agenti + leggi fonetiche regolari (**scelto**) | le lingue emergono davvero e la parentela è verificabile | più lavoro |
| Generatore di lingue a regole, senza parlanti | semplice | niente emerge, è solo un dado |
| Far inventare le parole a un modello linguistico | parole belle | costa, non è ripetibile, e le inventerei io |

## Forma

- `src/` moduli JavaScript puri (motore indipendente dal DOM).
- `test/` con `node --test`.
- `scripts/build.mjs` produce `dist/arcipelago.html`.
- `scripts/experiment.mjs` misura su molti semi: l'isolamento aumenta la distanza?
  La somiglianza fra lessici permette di ritrovare l'albero delle colonizzazioni?
