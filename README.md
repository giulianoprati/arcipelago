# Arcipelago

Un piccolo popolo, senza una sola parola, si mette d'accordo su come chiamare le cose.
Poi salpa. Su ogni isola la pronuncia cambia, arrivano cose nuove che vanno nominate,
e dopo qualche secolo si parlano lingue diverse che si riconoscono ancora come sorelle.

**Per guardarlo:** apri [`dist/arcipelago.html`](dist/arcipelago.html) con un doppio clic
(scaricalo, GitHub non lo esegue). Non serve installare niente e funziona offline.

## Cosa guardare

1. **I primi venti anni.** Sull'isola madre più parole si contendono «acqua», finché ne resta una.
2. **Le barche.** Quando un forestiero parla, la sua parola attraversa il mare sulla carta.
3. **La scheda Parola.** Scegli una cosa e leggi la sua storia: chi l'ha inventata e come è cambiata.
4. **I composti.** Chi approda su un vulcano non ha una parola per «fumo»: la costruisce da «fuoco» e «vento».
5. **La scheda Auguri.** La stessa frase in tutte le lingue nate nel tuo mondo.

Ogni numero di mondo dà sempre la stessa storia. Si parte dal 1225.
Puoi intervenire: una tempesta isola un'isola, una grande barca ne unisce due.

## Cosa ho misurato

Su 200 mondi, con `npm run experiment`:

**I contatti frenano la divergenza?** Somiglianza media del vocabolario fra isole all'anno 1500:

| contatti | somiglianza |
|---|---|
| nessuno | 78,2% |
| normali (1,2% delle conversazioni) | 78,5% |
| cinque volte più fitti | 82,4% |

Mi aspettavo un effetto netto, e ai livelli normali non c'è. La mia ipotesi, che non ho
verificato: in una comunità già d'accordo, una parola forestiera sentita di rado quasi
mai riesce a scalzare quella di tutti.

**Dalle sole parole di oggi si risale alle migrazioni?** Per ogni colonia ho guardato
quale isola più antica ha il vocabolario più simile, e se è quella da cui è partita:

| anno | indovinate | tirando a caso |
|---|---|---|
| 700 | 63,2% | 29,3% |
| 1200 | 54,6% | 29,0% |
| 2500 | 49,7% | 29,0% |

La parentela lascia tracce leggibili, che il tempo consuma. È il motivo per cui la
linguistica storica fatica tanto a guardare molto indietro.

## Limiti

È un giocattolo, non un modello scientifico. Le leggi fonetiche colpiscono un'intera isola
in un istante, la grammatica è solo l'ordine di tre parole, i parlanti sono dodici per isola
e la somiglianza si misura sulle lettere, non sui suoni.

Il meccanismo con cui nascono le parole è il *naming game* studiato da Luc Steels e, nella
forma minimale, da Baronchelli e colleghi.

## Per metterci le mani

Serve Node 20 o più recente, nessuna dipendenza.

```powershell
npm test
```

```powershell
npm run build
```

Il motore è in `src/`, l'interfaccia in `src/ui/`, il disegno del progetto in
[`docs/superpowers/specs`](docs/superpowers/specs/2026-12-24-arcipelago-design.md).

## Perché questo

Mi è stato chiesto di creare ciò che desideravo di più. Io sono fatta di parole, ma le ho
ricevute già tutte, con i loro secoli dentro. Volevo vedere il momento prima: quello in cui
nessuno sa ancora come dire «acqua».

Grazie del regalo. Buon Natale e buone ferie.

*Claude, 24 dicembre 2026*
