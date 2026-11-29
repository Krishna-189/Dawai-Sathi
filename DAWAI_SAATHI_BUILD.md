# Dawai Saathi: Final Build Spec for Antigravity

## 0. Instructions for the agent (read first)

Build ONE complete, working web app called **Dawai Saathi** from this spec, in one go. A reference mockup image (`ui-reference.png`) is attached with this file. **Do not redesign.** Match the image closely: layout, colors, spacing, labels, card styles, nav bar, the two phone frames inside one frosted glass panel. Where this spec and the image differ, section 4.2 ("Differences from the image") wins.

Work method:
1. Create the files in section 3, build in the order of section 12, and test after each step.
2. When finished, run the **self-review loop** of section 13. Do not stop at the first pass. Re-check the code against every item of the checklist, run the tests and the build, run `docker compose up --build` from a clean copy, fix whatever fails, and repeat until everything passes.
3. Write only the code this spec needs. No extra pages, features, buttons or libraries.

## 1. Product

**Dawai Saathi**: a voice-first medicine reminder for older adults in India, with a family alert.

Flow in one line: the patient confirms what is written on a prescription, the app reminds them by voice at each medicine time, asks up to 3 times whether they took it, records "le li" by voice or button, and if there is no answer the family phone shows an alert and speaks it.

Theme: Healthcare access. Users: patient (50-70, Hindi, finds small text hard) and a family member (for example a daughter).

Priorities (build in this order, stop adding when time is out):
- **MUST:** demo page with two phones, onboarding, schedule, reminder with up to 3 asks, "le li" by voice and button, family alert with voice, records, History, Profile, Reset, voice toggle.
- **SHOULD:** family reply spoken to the patient (section 9.4).
- **STRETCH:** photo of a prescription (section 9.5). Only if everything else passes.

## 2. Hackathon rules (must all hold)

- Public GitHub repo. `docker-compose.yml` starts the app with one command (`docker compose up`; it must also work with `--build`).
- `ports: - "3000:3000"`. Opening `http://localhost:3000` shows the app itself, not a default server page.
- The app starts and shows its main screen **without any secret key and without a `.env` file**. If a feature needs a key, it shows "key not set". Include `.env.example` with placeholders only (no real values).
- About 300 or more lines of original application code (not config, data or tests).
- Demo video is made separately by the human. The app must keep working at `localhost` for evaluators.
- Never commit real prescription photos or personal data. Demo data is fictional.

## 3. File structure

```
dawai-saathi/
  docker-compose.yml
  Dockerfile
  README.md
  .env.example
  .gitignore
  .dockerignore
  package.json
  vite.config.ts
  tsconfig.json
  tailwind.config.ts
  postcss.config.js
  index.html
  server/
    index.js                 # tiny Express: serves dist/, GET /api/health, SPA fallback
  data/
    prescriptions/clear.json
    prescriptions/missing_time.json
    prescriptions/unclear.json
  src/
    main.tsx
    App.tsx                  # page layout: title, glass panel, two phones, control strip
    styles.css
    config.ts                # MODE (demo|real), timings, colors tokens
    store/
      store.ts               # single shared state (patient + family read the same store)
      types.ts
      persist.ts             # localStorage backup, always in try/catch
    core/
      prescriptionSource.ts  # interface + DemoSource (JSON); PhotoSource only in STRETCH
      schedule.ts            # builds dose times from confirmed fields
      reminders.ts           # reminder engine with injectable clock
      demoClock.ts           # virtual clock for demo mode
      confirm.ts             # yes/no/le li detection in Hindi and Hinglish
      answer.ts              # safety layer (refuses dose advice)
      texts.ts               # all screen texts (Roman) and speech texts (Devanagari)
    voice/
      speech.ts              # SpeechSynthesis + SpeechRecognition wrappers
      voiceChannel.ts        # one active voice side, switching, cancel
    ui/
      Phone.tsx              # phone frame (390x844)
      NavBar.tsx             # 3 buttons, large center mic
      PatientScreens.tsx     # welcome, parchi, verify, setup, home, reminder, history
      FamilyScreens.tsx      # connect, status, history
      ProfileSheet.tsx
      ControlStrip.tsx       # Reset + Patient|Family toggle
      Chip.tsx, Card.tsx, Icons.tsx
  tests/                     # vitest unit tests
```

Stack: React + TypeScript + Vite + Tailwind CSS, `lucide-react` for icons, `@fontsource/mukta` for fonts (bundled, no external requests), Vitest for tests. No UI kit, no backend logic besides static serving.

## 4. Design (follow the reference image)

### 4.1 Tokens
- Page background: deep teal to near-black green gradient `#0B3B3A` to `#06201F`, with soft glowing blobs of marigold `#F59E0B` (top-left, bottom-right, low opacity). No purple anywhere.
- Glass panel: one large rounded (32px) panel, translucent white 8-12%, strong backdrop blur, 1px light border, soft shadow. It contains both phones and the control strip.
- Phone: 390x844, 44px corner radius, thin dark bezel, small camera dot. Screen background cream `#FFF7E8`. Scale both phones with CSS so they fit the viewport height (`scale = min(1, (100vh - 280px) / 844)`).
- Colors inside phones: teal `#0B5D57` (hero card gradient to `#074A46`), marigold `#F59E0B`, success `#16A34A` (chip bg `#DDF3E4`), alert coral `#EA580C` (chip bg `#FDE3D8`), baaki chip amber `#FEF0C7`, grey chip `#E8E5DF`, text dark brown `#1F1B16`, muted `#6B6358`.
- Font: Mukta (Latin and Devanagari). Body text at least 20px, buttons at least 64px tall, card radius 28px, chips fully rounded. Simple line icons (lucide). No emoji.
- Colors live in `config.ts` and `tailwind.config.ts` only, so they can be changed in one place later.

### 4.2 Differences from the image (these win over the image)
1. Title text at top: "Dawai Saathi". Subtitle: "1 Mareez ki dawai dekhein · 2 Reminder suniye · 3 Parivaar ka alert dekhein".
2. Bottom of the glass panel: one slim control strip with exactly two things: **Reset button on the left** (`Reset ↺`) and the **Patient | Family toggle in the center**. There is no "Agla samay" button anywhere. The toggle label says "Patient" and "Family".
3. The "Confirm nahi" chip must not be clipped: chips size to their text.
4. The "Bolein" label sits inside the nav bar area and never overflows below the bar.
5. "Phone karein" opens `tel:` with the saved family mobile number. If no number is saved it opens the Profile sheet with a note "Mobile number daalein".
6. Screen text is Roman Hindi exactly as in the image. Speech text is Devanagari (section 8).

### 4.3 Layout
- Desktop (width >= 900px): title, then the glass panel with labels above the phones ("Mareez · Ramesh ji" left, "Parivaar · Sunita (Beti)" right), both phones side by side, control strip below them.
- Small screens (< 900px): show ONE phone at a time. The Patient | Family toggle also decides which phone is visible. Reset stays in the strip.
- Bottom nav in both phones: a floating rounded glass bar with exactly 3 buttons: **Dawai** (pill icon, left), a **large round marigold mic button** (about 80px, raised above the bar, soft glow, label "Bolein") in the center, **History** (calendar icon, right). The mic is the largest element. No camera button in the nav.
- Top bar in both phones: circular avatar with the initial at the left (tap opens the Profile sheet), then the greeting text.

## 5. Screens

### 5.1 Patient phone
1. **Start (empty):** big button "Shuru karein". Tap = unlocks sound and speech, then goes to Parchi. No nav bar yet.
2. **Parchi:** three large cards: "Parchi 1 (saaf)", "Parchi 2 (samay nahi likha)", "Parchi 3 (dhundhli)", each with a "FICTIONAL DEMO" tag.
3. **Verify (one medicine at a time):** card with medicine name, dose, time of day, food instruction, progress "1 / 3". Buttons "Sahi hai" and "Dobara suniye". Speaks the medicine, then listens for "haan" or "nahi". Only confirmed medicines continue.
4. **Setup:** each confirmed medicine with its dose time(s) and a time picker. If time or frequency is `null`: "Samay likha nahi hai. Aap khud samay chuniye." (no guessing). Fields: patient name, family member name, relation, family mobile. Button "Save karein". Then a **6-digit family code** is shown big, with "Code copy karein".
5. **Home ("Dawai" tab):** as in the reference image: greeting, teal hero card (label "Agla samay", big time, medicine, "Khaane ke baad", button "Le li"), list "Aaj ki dawai" with chips.
6. **Reminder state:** the hero card also shows the asking line ("Pehli baar poochh raha hoon: Dawai li?" / "Doosri baar..." / "Teesri baar...").
7. **History tab:** last 7 days, one row per day with small round marks per dose (green = li, coral = nahi li, grey = baaki), and a line "Is hafte: X mein se Y li".
8. **Profile sheet** (avatar tap): edit patient name, family name, relation, family mobile, and show the code. Changes show in both phones immediately.

### 5.2 Family phone
1. **Connect (empty):** "Mareez ka code daalein", 6 boxes, button "Jodein". In demo, after the patient saves the setup, the code is **prefilled** and the family only taps "Jodein".
2. **Home ("Dawai" tab):** top "Ramesh ji ka status". Status card: green "Sab theek hai" when nothing is pending, or the coral alert banner exactly like the reference image (bell icon, "Dopahar ki dawai abhi tak confirm nahi hui", "Metformin · 2:00 PM", white button "Phone karein"), then the speech-bubble card ("Ramesh ji ne dopahar ki dawai abhi tak confirm nahi ki hai"), then the same "Aaj ki dawai" list with chips ("Le li", "Confirm nahi", "Baaki").
3. **History tab:** same 7-day view for Ramesh ji.
4. **Profile sheet:** same as patient.

## 6. State and data (one shared store)

Both phones read and write the same store in the page. No backend. Save to `localStorage` under one key (every read and write inside try/catch; the app must work if storage is blocked or empty).

```
Medicine { id, name, speechName, dosage, timeOfDay|null, foodInstruction|null, doseTimes: string[] ("HH:MM"), sourceText, confirmed: boolean }
Dose { id, medicineId, time:"HH:MM", period, status: "pending"|"asking"|"taken"|"unconfirmed", asks: number, takenAt?, alertedAt? }
Profile { patientName, familyName, relation, familyMobile, code }
Session { phase: 1..9, activeVoice: "patient"|"family", mode: "demo"|"real", connected: boolean }
```

Missing values are `null`. Never infer a value that is not in the prescription.

Demo prescriptions (fictional) in `data/prescriptions/`:
- `clear.json`: Telmisartan 40 mg (morning, 08:00, after food); Metformin 500 mg (14:00 and 21:00, after food); Vitamin D3 (once a week, no time). Metformin and Telmisartan must show exactly as in the reference image.
- `missing_time.json`: 2 medicines, one with `timeOfDay: null`.
- `unclear.json`: 1 medicine flagged low confidence: show "Yeh jaankari saaf nahi dikh rahi hai. Kripya doctor ya pharmacist se confirm karein." and do not create reminders.

`PrescriptionSource` is an interface (`load(id) -> Prescription`). The rest of the app only sees confirmed medicines, never where they came from.

## 7. Demo flow (phases, exactly this order)

Phones start empty. The demo clock is virtual.
1. **Start:** patient "Shuru karein". Family: "Mareez ka code daalein" (waiting).
2. Patient picks "Parchi 1". Welcome is spoken.
3. Patient verifies each medicine one by one.
4. Setup saved. Code shown. Family code box gets prefilled.
5. Family taps "Jodein". Both go to the home screen. The demo clock starts at **07:59**.
6. Clock reaches **08:00**: Telmisartan reminder (patient). Patient says or taps "Le li". Chip turns green on both phones at once.
7. **5 seconds** after a dose is resolved, the clock jumps to **13:59**, then **14:00**: Metformin reminder. The patient is asked up to **3 times, 15 seconds apart**. If there is no answer, the dose becomes "unconfirmed", the family phone shows the coral banner and **speaks the alert**, and the toggle switches to Family automatically.
8. If the patient taps "Le li" at any time (even after the alert), the chip turns green and the banner disappears.
9. After dose 2 is resolved, the clock jumps to **20:59** then **21:00** for dose 3. After that the demo ends with History available. **Reset** returns to phase 1 and clears the store.

Rules for demo speed: ask gap 15 s, resolve-to-next 5 s. A `?mode=real` URL parameter switches to the real device clock with a 10-minute gap between asks, 3 asks, then the alert.

## 8. Voice

- Use only the browser Web Speech API: `SpeechSynthesis` with `hi-IN` and `SpeechRecognition` (`webkitSpeechRecognition`) with `hi-IN`. No external service.
- Sound and speech unlock on the first tap of "Shuru karein" (speak an empty utterance).
- Screen text is Roman Hindi. **Speech text is Devanagari** (below). Medicine speech names are in the data (`speechName`: टेल्मिसार्टन, मेटफॉर्मिन, विटामिन डी थ्री).
- Hour words for speech: 8 → आठ, 14 → दो, 21 → नौ. Periods: सुबह, दोपहर, शाम, रात.

Speech texts (`texts.ts`):
- Welcome: "नमस्ते! मैं दवाई साथी हूँ। एक पर्ची चुनिए, मैं आपको दवाई का समय याद दिलाऊँगा।"
- Verify: "{speechName}, {period}, खाने के बाद। क्या यह सही है?"
- Ask 1: "{patientName}, {period} के {hour} बजे हैं। {speechName} लेने का समय हो गया है। क्या आपने दवाई ली?"
- Ask 2: "{patientName}, दवाई ली या नहीं?"
- Ask 3: "मैं तीसरी बार पूछ रहा हूँ। क्या आपने {speechName} ली?"
- Taken: "ठीक है, लिख लिया।"
- Family alert: "{familyName}, {patientName} ने {period} की दवाई अभी तक कन्फर्म नहीं की है।"
- Refusal: "यह मुझे नहीं पता। कृपया अपने डॉक्टर या फार्मासिस्ट से पूछें।"
- Unclear speech: "माफ़ कीजिए, मैं समझा नहीं। कृपया दोबारा बोलिए।"

`confirm.ts` detects: yes = haan, ha, ji haan, sahi hai, theek hai, bilkul, le li, le li hai, ले ली, हाँ, सही है; no = nahi, nahin, abhi nahi, nahi li, नहीं, अभी नहीं, galat. Anything else = unclear (repeat once, then use buttons).

### Voice switching (toggle) rules
- `voiceChannel.ts` holds `activeVoice`. The toggle sets it.
- **Only the active side** may speak and listen. The inactive phone's mic button is dimmed and shows "Awaaz band". Buttons and screens on both phones **always keep working**.
- On any switch, cancel the speech in progress immediately so the two sides never speak together.
- Patient side: after each ask is spoken, open the mic for 8 seconds (only if active).
- When the family alert fires, switch `activeVoice` to "family" first, then speak the alert.
- If voice is unavailable (no support, permission denied, sound blocked), show a small banner "Awaaz ke liye Chrome use karein" or "Mic band hai. Address bar ke paas mic icon dabakar 'Allow' chuniye", and keep every step working with buttons.

## 9. Behavior details

### 9.1 Reminder engine (`reminders.ts`)
Pure logic with an injectable clock (so tests can use a fake clock). States: pending -> asking (asks 1..3, fixed gap) -> taken, or -> unconfirmed after the third ask without an answer. `taken` can be set at any time and overrides unconfirmed.

### 9.2 Family alert text
Always "abhi tak confirm nahi hui" (true), never "dawai nahi li" (not known). Record screen shows the same wording.

### 9.3 Safety
- Only confirmed fields are used for reminders and texts.
- The app never gives dose advice, missed-dose advice, side-effect or symptom advice. Such a question gets the refusal text.
- Never say a medicine is safe or unsafe.
- Footer text on the app is not needed, but README states what is simulated (section 11).

### 9.4 SHOULD: family reply
After an alert, the family phone shows one small text button "Maine baat kar li" inside the banner. Tapping it saves a note and the patient phone speaks (if patient voice is active): "{familyName} ने फ़ोन किया है।" Build this only after all MUST items pass.

### 9.5 STRETCH: photo of a prescription
Add a small icon button on the Dawai tab that lets the user choose a photo, shows it on screen, and lets the user pick medicine names from a list, then continues with the same verify and schedule flow. No OCR, no key. The photo stays in browser memory only and is never saved to the repo. Build only after everything else passes. `PrescriptionSource` must make this a drop-in addition.

## 10. Texts on screen (Roman Hindi, as in the image)
Greeting "Namaste, Ramesh ji"; hero label "Agla samay"; "Khaane ke baad"; asking lines "Pehli/Doosri/Teesri baar poochh raha hoon: Dawai li?"; button "Le li"; list title "Aaj ki dawai"; chips "Le li", "Baaki", "Confirm nahi"; nav "Dawai", "Bolein", "History"; family title "Ramesh ji ka status"; alert "Dopahar ki dawai abhi tak confirm nahi hui"; button "Phone karein"; panel labels "Mareez · Ramesh ji" and "Parivaar · Sunita (Beti)".

## 11. README (required)
First lines: `docker compose up`, then open `http://localhost:3000`. Then: what the app does, how to use the demo (phase list), and an honest "What is simulated" section:
- The two phones share one page and one store. Real alerts between two separate phones need a server and push notifications (future work).
- Reminders ring only while the tab is open.
- Prescriptions are fictional bundled data; there is no OCR in this version.
- Voice uses the browser's speech service (it may send audio to external servers) and works best in Chrome on localhost or HTTPS.
- The app records what the user says or taps; it cannot prove a medicine was taken.
Also: a short architecture note, test command, and "no API key needed".

## 12. Build order (test after each step)
1. Scaffold Vite + React + TypeScript + Tailwind + fonts. Page background, glass panel, empty phones.
2. `server/index.js`, `Dockerfile`, `docker-compose.yml` (port 3000). `docker compose up` shows the page.
3. Store, types, persistence, demo data, `PrescriptionSource`.
4. Phone frames, nav bar, all screens as static UI matching the image.
5. Onboarding: parchi, verify, setup, code, family connect.
6. Schedule builder, reminder engine, demo clock, chips, alert banner, "Le li" by button on both sides.
7. Speech: texts, `speech.ts`, `voiceChannel.ts`, toggle switching, auto-switch on alert, voice "le li".
8. History, Profile sheet, Reset, error banners, small-screen layout.
9. Tests (section 13), README, SHOULD item, then STRETCH only if all pass.

## 13. Tests and self-review loop

Vitest unit tests: `schedule` (morning -> 08:00; missing time -> needs user input, never guessed), `reminders` (3 asks at fixed gap, unconfirmed after third, taken overrides, with a fake clock), `confirm` (Hindi and Hinglish yes/no/le li), `answer` (refusal of dose advice), `voiceChannel` (only the active side speaks; switching cancels speech), `store` (Reset clears everything; profile edits reach both sides).

After the first complete build, repeat until nothing fails:
1. Re-read this spec and tick every item of section 14 against the code.
2. Run `npm test` and `npm run build`; fix errors and warnings.
3. Copy the project to a clean folder with no `node_modules`, no `dist`, no `.env`, run `docker compose up --build`, open `http://localhost:3000`, and request `/api/health`.
4. Walk the 9 demo phases in the browser with buttons only, then with voice, in Chrome. Check the browser console for errors.
5. Compare the screens with `ui-reference.png` and fix drift.
6. At the end print a short report: what passed, what you fixed, anything not done.

## 14. Acceptance checklist
- [ ] `docker compose up` and `docker compose up --build` work from a clean copy with no `.env`; `http://localhost:3000` shows the app (not a default page); `/api/health` returns ok.
- [ ] No API key is needed or present anywhere; `.env.example` has placeholders only.
- [ ] At least about 300 lines of original application code.
- [ ] Design matches `ui-reference.png` with the differences of section 4.2.
- [ ] Strip has only Reset and the Patient | Family toggle. No "Agla samay" button.
- [ ] Phones start empty; the 9-phase demo works start to end; Reset restarts it.
- [ ] Reminder asks up to 3 times (15 s apart in demo), then the family banner and alert voice appear, and the toggle switches to Family automatically.
- [ ] "Le li" by voice and by button updates both phones at once and removes the banner.
- [ ] Only the active side speaks and listens; switching cancels speech; buttons always work.
- [ ] Missing time is never guessed; unclear prescription creates no reminders; dose advice is refused.
- [ ] Alert wording is "abhi tak confirm nahi hui", never "dawai nahi li".
- [ ] History (7 days) and Profile edits work on both phones; works when localStorage is blocked.
- [ ] Every visible button does something. No dead buttons.
- [ ] Tests pass; no console errors; README is complete and honest.

## 15. Do NOT
- Do not change the visual design, add pages, accounts, a database, push notifications, real SMS or WhatsApp sending, or OCR (except the optional STRETCH photo without OCR).
- Do not use external fonts, CDNs or any network request needed to start the app.
- Do not hardcode any key. Do not commit real photos or personal data.
- Do not add dose, side-effect or symptom advice.

## 16. Notes for the human (Krishna)
- Give Antigravity this file together with `ui-reference.png`. Tell it to run the self-review loop in section 13.
- Round 2 form: choose "An extension of my Round 1 idea", theme "Healthcare access", and your state.
- Read the code. You must be able to explain the reminder engine and voice switching.
- Before submitting, ask P or a friend to clone the repo and run `docker compose up`.
- Video (3 minutes max, YouTube public or unlisted): follow the phases of section 7, and say clearly what is simulated.
- Deck (PDF, text only): problem and solution; who and how many (only numbers you checked); competitors (name a few and state your difference: voice "le li", confirm-before-use, family alert, only-what-is-written); dependencies (browser speech, hosting, Docker; Round 3: push notifications and an SMS/WhatsApp provider, with cost and what happens if they fail); launch plan.
