# Sito Pleom

Sito statico (HTML, CSS, JS) pubblicato con GitHub Pages dal ramo `main` su www.pleom.design.

## Versione inglese: va aggiornata a ogni modifica

Le pagine in `en/` sono create da quelle italiane: non modificarle a mano.

1. Modifica o aggiungi la pagina italiana.
2. Lancia `python3 _note/en.py`. Se elenca testi senza traduzione, aggiungili a
   `_note/en.json` (inglese britannico) e rilancialo. Una pagina nuova va prima
   aggiunta a `PAGINE` in `_note/en.py`, con il suo indirizzo inglese.
3. Controlla che i testi inglesi ci stiano (gli a capo `br-m` e `br-d` sono
   scritti a mano anche nelle traduzioni) e fai un solo commit con le due lingue.

I testi scritti dagli script (`assets/js`) hanno le due lingue nel codice: `en ? "…" : "…"`.

## Altre regole

- Se cambia un file css o js, aumenta il suo `?v=N` in tutte le pagine italiane, poi lancia `en.py`.
- Interlettera -4% su tutti i testi, niente corsivi.
- `_note/CHECKLIST.md` elenca cosa è fatto e cosa manca: tienila aggiornata.
