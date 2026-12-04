# Ritm — obiceiuri zilnice + sarcini, în Telegram

Mini App pentru Telegram, în stil Apple minimalist:

- **Obiceiuri** care se repetă (zilnic, zile lucrătoare, zile alese) cu **streak 🔥** ca la Duolingo
- **Sarcini** de o zi (cumpărături, facturi…) — cele nefăcute trec automat pe ziua următoare ca „Restanță”
- Bara cu săptămâna curentă, inel de progres, istoric pe 12 săptămâni, record, procent pe 30 de zile
- **Memento la 21:00** (ora se poate schimba) — doar dacă ai ceva nefăcut, cu butoane ca să bifezi direct din chat
- Scrii botului un mesaj simplu (ex. „Plătește chiria”) → devine sarcină pentru azi
- **Mesaje vocale**: spui „Spală vesela la ora 21:00”, aplicația îți arată ce a înțeles, confirmi, apoi te întreabă dacă adaugi și în calendar
- **Calendarul telefonului**: orice sarcină se poate adăuga în Calendar iPhone, Google Calendar sau ca fișier `.ics` trimis în chat
- **Sarcini cu oră**: primești memento în Telegram exact la ora sarcinii
- **3 limbi**: română, русский, English (aplicația și botul)
- **Forward → sarcină**: dai forward botului la un mesaj de la cineva; botul propune sarcina („Trimite raportul lui Ion”), confirmi, iar sarcina păstrează mesajul original și numele expeditorului
- **Bifat prin voce sau text**: „am spălat vesela”, „я помыл посуду”, „I washed the dishes” → botul găsește și bifează sarcina/obiceiul potrivit, cu buton de anulare
- **Mesaj de dimineață** (implicit 08:00): ce ai azi, streak-urile și o frază motivațională
- **Raport duminică la 20:00** (sau oricând cu `/raport`): procentul săptămânii, comparația cu săptămâna trecută, cel mai bun obicei, ce a mers greu, zile perfecte
- **Ecran de statistici**: progres pe lună, cea mai consecventă zi a săptămânii, calendar anual ca pe GitHub, procent pe 30 de zile pentru fiecare obicei
- Animații: confetti la zi perfectă, particule la bifare, flacără animată, tranziții între zile
- Comenzi: `/azi`, `/ora 21:30`, `/memento`, `/limba`, `/raport`
- Mesajul de dimineață și raportul de duminică se pornesc/opresc din Setări → Notificări

Fără dependențe externe — doar Node.js 18+.

## Structura

```
server.js          serverul: Mini App + API + bot + memento
public/index.html  interfața
public/styles.css  designul
public/app.js      logica interfeței
public/core.js     streak-uri, reguli, parser de text (folosit și de server)
public/i18n.js     traducerile RO / RU / EN
public/config.js   lasă neschimbat dacă totul rulează pe același server
```

## Pasul 1 — Creează botul

1. În Telegram scrie la **@BotFather** → `/newbot` → alege nume și username.
2. Primești un **token**. Ține-l secret și nu-l trimite în chat-uri. Îl pui în `token.txt` (pasul următor).
3. Află-ți ID-ul Telegram scriindu-i la **@userinfobot** (ex. `123456789`). Îl folosești ca botul să fie doar al tău.

## Pasul 1½ — Cheile: rămân la tine, nu pe GitHub

Fișierul **`token.txt`** e trecut în `.gitignore`, deci **nu ajunge pe GitHub**. Cheile ajung la bot în două feluri, după unde rulează:

**A) Pe calculatorul tău** (pentru test): completează `token.txt` și pornește cu `npm start`.

```
BOT_TOKEN=123456789:AAH...tokenul de la BotFather
GROQ_API_KEY=gsk_...cheia de la Groq
WEBAPP_URL=https://adresa-serverului-tau
ALLOWED_USERS=123456789
```

**B) Pe server** (varianta finală): codul vine de pe GitHub fără chei, iar cheile le scrii direct în panoul hostului, la **Variables / Environment / Secrets**, cu aceleași nume: `BOT_TOKEN`, `GROQ_API_KEY`, `WEBAPP_URL`, `ALLOWED_USERS`. Acolo sunt criptate și nu le vede nimeni. Dacă hostul are „Secret Files”, poți urca acolo direct fișierul `token.txt`, iar serverul îl găsește și la `/etc/secrets/token.txt`.

> ⚠️ Dacă urci fișierele pe GitHub prin **drag & drop în browser**, `.gitignore` nu se aplică. **Nu trage `token.txt`** în fereastră. Cu GitHub Desktop sau `git`, fișierul e exclus automat.

La pornire, în Logs vezi de unde s-au citit cheile, de exemplu `🔑 Am citit 4 chei din token.txt`. Când cheile vin din variabilele serverului, mesajul nu apare, dar botul pornește normal.

## Pasul 2 — Pune codul pe GitHub

1. Pe github.com → **New repository** (recomand *Private*) → nume ex. `ritm-bot`.
2. **Add file → Upload files** → trage conținutul folderului `ritm-bot` (inclusiv folderul `public`), **în afară de `token.txt`** → **Commit**.

Fișierul `.gitignore` are grijă ca `data/` și `.env` să nu ajungă pe GitHub.

## Pasul 3 — Rulează-l pe un server

Serverul are nevoie de 4 lucruri:

1. **Node.js 18+** și comanda de pornire `npm start` (sau `node server.js`)
2. Să ruleze **non-stop** (altfel memento-ul de la 21:00 nu pleacă)
3. O **adresă publică HTTPS** (Telegram deschide Mini App-ul doar prin HTTPS)
4. **Stocare permanentă** pentru folderul de date (altfel datele se pierd la fiecare redeploy)

### Cheile pe server (Variables)

Pe server, cheile se pun aici, în panoul hostului, nu în cod.

| Variabilă | Obligatorie | Exemplu |
|---|---|---|
| `BOT_TOKEN` | da | tokenul de la BotFather |
| `WEBAPP_URL` | da* | `https://ritm-bot.up.railway.app` (adresa serverului tău) |
| `ALLOWED_USERS` | recomandat | `123456789` (ID-ul tău; mai multe separate prin virgulă) |
| `DATA_DIR` | dacă ai volum | `/data` |
| `DEFAULT_TZ` | nu | `Europe/Chisinau` |
| `GROQ_API_KEY` | pentru voce | cheia gratuită de la Groq (vezi mai jos) |

\* Pe Railway, Render și Koyeb adresa e detectată automat, dar e mai sigur s-o setezi manual.

### Despre TeleBotHost

TeleBotHost e gândit în principal pentru boți scriși în propriul lui limbaj de scripting, într-un editor de comenzi. Dacă în consola ta există opțiunea de a rula un **proiect Node.js din GitHub** cu adresă HTTPS publică, folosește-o cu setările de mai sus. Dacă nu există, alege una dintre variantele de mai jos — codul e același.

### Exemplu: Railway

1. railway.com → **New Project → Deploy from GitHub repo** → alege `ritm-bot`.
2. **Variables**: adaugă `BOT_TOKEN`, `GROQ_API_KEY`, `ALLOWED_USERS`, `DATA_DIR=/data`.
3. **Settings → Networking → Generate Domain** → copiază adresa și pune-o în `WEBAPP_URL`.
4. Click dreapta pe serviciu → **Attach Volume** → mount path `/data`.
5. Așteaptă deploy-ul. În **Logs** trebuie să vezi `✅ Server pornit` și `🤖 Bot: @numele_botului`.

Alte variante care merg: Render (planul gratuit „adoarme” și ratează memento-ul, deci ai nevoie de un plan plătit), Fly.io, Koyeb sau un VPS mic (Hetzner, DigitalOcean) cu `node server.js` pornit prin `pm2`. Există și un `Dockerfile`.

## Pasul 3½ — Mesaje vocale (gratuit, opțional)

Pentru recunoașterea vocii folosesc **Groq**: transcriere cu Whisper, apoi un model AI care scoate din frază titlul, data și ora. Groq are un plan gratuit (cu limite pe zi, mult peste nevoile unei persoane) și nu cere card.

1. Intră pe **console.groq.com** → creează cont (merge cu Google).
2. **API Keys → Create API Key** → copiază cheia (începe cu `gsk_`).
3. Pune-o în variabila `GROQ_API_KEY` pe server și repornește. În Logs trebuie să apară `🎙 Mesaje vocale: activ`.

Fără cheie, totul merge în continuare, doar fără voce. Mesajele **scrise** sunt înțelese oricum, fără internet: „Spală vesela mâine la 21”, „Купить хлеб завтра в 9 утра”, „Call mom on Friday at 10:30”.

Dacă într-o zi Groq retrage modelele, schimbi doar `GROQ_STT_MODEL` / `GROQ_LLM_MODEL` cu cele din lista lor de modele.

### Cum funcționează vocea

În chat: trimiți un vocal → botul răspunde „Am înțeles corect?” cu ce a auzit → **✅ Da** → sarcina e adăugată și te întreabă **„Adaug și în calendar?”** → **📅 Da** → primești un fișier `.ics`. Apeși pe el și se deschide în calendarul telefonului. Ai și buton pentru Google Calendar.

În aplicație: butonul cu microfon → vorbești → vezi textul și câmpurile (titlu, zi, oră), pe care le poți corecta → **Da, adaugă** → alegi calendarul. Pe unele telefoane Telegram nu dă acces la microfon din aplicație; atunci folosește vocalul în chat, care merge peste tot.

### Cum ajunge în calendar

- **iPhone**: „Calendar iPhone” deschide evenimentul în Safari, care arată „Adaugă în calendar”.
- **Android**: „Google Calendar” deschide evenimentul completat, apeși Salvează.
- **Varianta universală**: „Trimite fișier .ics în chat”. Apeși pe fișier în Telegram și îl deschizi cu aplicația de calendar.

Evenimentul are memento cu 10 minute înainte (sau la 9:00 dimineața, dacă sarcina n-are oră).

## Pasul 4 — Folosește-l

1. Deschide botul în Telegram → `/start`.
2. Apasă **📱 Deschide Ritm** (sau butonul **Ritm** de lângă câmpul de mesaj).
3. Adaugă obiceiuri cu **+**, bifează-le zilnic și urmărește streak-ul.

## Cum se calculează streak-ul

Se numără zilele **programate** consecutive în care ai bifat obiceiul. Zilele în care obiceiul nu e programat (ex. weekendul la „Zile lucrătoare”) nu rup streak-ul. Dacă azi nu ai bifat încă, streak-ul rămâne până la miezul nopții — de asta vine memento-ul de la 21:00. Zilele uitate le poți bifa retroactiv din istoricul obiceiului (atinge o zi din grilă).

## Rulare locală (opțional)

```bash
cp .env.example .env   # completează BOT_TOKEN
npm start
```

Local, Mini App-ul nu se deschide din Telegram fără HTTPS, dar botul, comenzile, vocea și memento-ul funcționează. Fișierul `index.html` deschis direct în browser pornește în **mod demo**, cu date de exemplu (inclusiv o simulare a mesajului vocal).
