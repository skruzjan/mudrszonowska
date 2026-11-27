# mudrszonowska

Web ordinace praktického lékaře pro dospělé MUDr. Szonowská — statický web na GitHub Pages s registračním formulářem nových pacientů (odesílá se e-mailem přes formulářovou službu).

Stav: **M1 – prototyp** (úvod + registrace hotové s placeholdery, ostatní stránky jako kostra).

## Lokální náhled

```bash
python3 -m http.server 8000
# otevřít http://localhost:8000
```

Oznámení (`notice.html`) se načítá přes `fetch`, takže při otevření souboru přímo z disku (`file://`) se nezobrazí.

## Struktura

```
index.html                       úvod
o-nas/  ordinacni-hodiny/  sluzby/  kontakt/   podstránky (zatím kostra)
registrace/index.html            registrační formulář
registrace/dekujeme/index.html   cíl přesměrování bez JS
ochrana-osobnich-udaju/          GDPR (kostra)
notice.html                      oznámení nahoře na webu – edituje paní doktorka
assets/css/styles.css            styly (fialová paleta: #593F91, #3E4950, #F5F4F0, #2664A6, #01A8A3)
assets/js/site.js                menu + načtení oznámení
assets/js/form.js                validace a odeslání formuláře
```

## Placeholdery

Vše, co je třeba doplnit, je označeno třídou `ph` (žluté zvýraznění) nebo hranatými závorkami `[ ]`.
Najít je: `grep -rn 'class="ph"\|\[' --include=*.html .`

## Sestra Emmy

Odkaz pro stávající pacienty (objednání, recepty, dotazy) je na úvodu, v patičce všech stránek, na registraci a v kontaktu.
Zatím vede na obecný portál `https://moje.sestraemmy.cz/` — nahradit přímým odkazem na profil ordinace:

```bash
grep -rl 'https://moje.sestraemmy.cz/' --include=*.html . | xargs sed -i 's#https://moje.sestraemmy.cz/#<URL-profilu-ordinace>#g'
```

## Napojení formuláře

V `registrace/index.html`:

1. `action="FORM_ENDPOINT"` → URL zvolené služby (preferovaná EU-hosted; Web3Forms/Formspree jako záloha).
2. `access_key` / skrytá pole → podle služby.
3. `redirect` → `https://<doména>/registrace/dekujeme/`.

Předmět e-mailu: `Nová registrace: <Příjmení> <Jméno>`. Honeypot pole se jmenuje `web`.

## Nasazení

Settings → Pages → Deploy from branch → `main` / root. Odkazy jsou relativní, web funguje i na `skruzjan.github.io/mudrszonowska/` před napojením vlastní domény.
