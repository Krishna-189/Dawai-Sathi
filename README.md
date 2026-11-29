# Dawai Saathi

```bash
docker compose up
```

Then open [http://localhost:3000](http://localhost:3000). **No API key or `.env` file is needed.**

## What Dawai Saathi does

Dawai Saathi is a voice-first medicine reminder prototype for older adults in India, paired with a family alert phone view:

1. The patient confirms what is written on their prescription one medicine at a time.
2. Missing times are never guessed — the user chooses a time if it is not written. Unclear prescriptions create no reminders.
3. At each scheduled medicine time, the patient phone reminds them by voice in Hindi and asks up to 3 times whether they took it.
4. Saying or tapping **"Le li"** updates both phones immediately.
5. If there is no answer after 3 asks, the dose becomes **"Confirm nahi"**, the family phone shows an alert banner (**"abhi tak confirm nahi hui"**), and speaks the alert in Hindi.

## Demo walkthrough (9 phases)

1. **Start:** Patient taps **Shuru karein**; Family waits at **Mareez ka code daalein**.
2. **Parchi:** Patient picks **Parchi 1 (saaf)** (welcome prompt is spoken).
3. **Verify:** Patient confirms each medicine one by one (**Sahi hai** / **Dobara suniye**).
4. **Setup & Code:** Patient taps **Save karein**. A 6-digit code is shown and prefilled on the Family phone.
5. **Connect:** Family taps **Jodein**. Both phones open Home; demo clock starts at **07:59**.
6. **08:00 (Telmisartan):** Patient says or taps **Le li**. Chip turns green on both phones.
7. **13:59 -> 14:00 (Metformin):** After 5 seconds, clock jumps to 13:59 then 14:00. Up to 3 asks (15s apart). Without an answer, Family shows the coral banner, speaks the alert, and the voice toggle switches to **Family**.
8. **Late confirm:** Tapping **Le li** on the Patient phone (even after the alert) turns the chip green and clears the Family banner.
9. **20:59 -> 21:00 (Metformin):** After 5 seconds, clock jumps to 20:59 then 21:00 for dose 3. Check **History** for the 7-day view, or tap **Reset** to restart at phase 1.

Append `?mode=real` to the URL to use the real device clock with a 10-minute gap between asks.

## What is simulated

- The two phones share one page and one in-memory/`localStorage` store. Real alerts between two separate physical phones require a backend server and push/SMS/WhatsApp notifications (future work).
- Reminders ring only while the browser tab is open.
- Prescriptions are fictional bundled JSON data (`data/prescriptions/`); there is no OCR in this version (the optional photo picker keeps the image in browser memory only).
- Voice uses the browser's Web Speech API (`SpeechSynthesis` and `SpeechRecognition` in `hi-IN`), which may send audio to external browser speech servers and works best in Chrome on `localhost` or HTTPS.
- The app records what the user says or taps; it cannot prove a medicine was physically taken.

## Architecture

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + bundled `@fontsource/mukta` + `lucide-react` (no external CDN requests).
- **Core logic (`src/core/`):** Pure TypeScript modules for prescription loading (`PrescriptionSource`), schedule generation, injectable-clock reminder engine, Hindi/Hinglish intent detection, medical-advice safety refusal, and Devanagari/Roman Hindi texts.
- **Voice (`src/voice/`):** `VoiceChannel` enforces single-side active voice and cancels speech immediately on side switch.
- **Server (`server/index.js`):** Minimal Express server serving the built `dist/` bundle with `/api/health` and SPA fallback on port `3000`.

## Tests

```bash
npm test
npm run build
```
