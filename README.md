# Feestspel voor Fenne en Jokke

## Bestanden
- `index.html` : het grote scherm (tv of laptop)
- `speler.html` : de gsm-controller (open je via de QR-code)
- `js/net.js` : verbinding gsm en scherm (PeerJS)
- `js/host.js` : startscherm, stemrad, uitslag, scores
- `js/speler.js` : wat de gsm toont
- `js/art.js` : alle tekeningen (figuurtjes, spelplaatjes). Uiterlijk aanpassen kan hier.
- `js/sound.js` : geluidjes en muziekjes (live gemaakt, geen bestanden)
- `js/games.js` : lijst van de vijf spellen
- `js/games/pinata.js` : spel 1
- `js/storage.js` : lege plek voor de latere top 3

## Testen op de laptop
In deze map: `python3 -m http.server 8000` en open `http://localhost:8000/`.
- Klik op de QR-code: er opent een extra "gsm" in een nieuw tabblad.
- Zonder internet: `http://localhost:8000/?local=1` (alles via tabbladen in dezelfde browser).

## Online zetten (GitHub Pages)
Alle bestanden in een GitHub-repository zetten, Pages aanzetten. Geen server nodig.
