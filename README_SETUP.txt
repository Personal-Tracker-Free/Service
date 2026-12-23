================================================================
CALLS MP3 DIRECT DOWNLOAD FIX (v2) - SETUP GUIDE
================================================================

IS UPDATE (v2) MEIN KYA NAYA HAI:
1. calls.html mein ab "Uploaded Recordings (Latest 10)" section alag se neeche dikhta hai.
   Iska fayda: agar koi recording latest 10 calls se purani ho (jaise 19 Dec ki
   CALL_UNKNOWN_20261219_072010.mp3) ya timestamp match na ho, phir bhi uska
   Download / Play / Telegram button hamesha dikhega.
2. Firebase songs ke exact fields (name, file_id, post_link, message_id, uploaded_at)
   ke saath tested format.
3. Android bottom navigation bar ke peeche last card na kate isliye extra bottom padding.

SETUP STEPS:
1. Cloudflare Dashboard (https://dash.cloudflare.com) -> Workers & Pages -> Create Worker.
2. Edit code mein `cloudflare-worker.js` paste karke Deploy karein.
3. Settings -> Variables and Secrets -> Add Secret:
   - Name  : BOT_TOKEN
   - Value : Wahi Bot Token jisne Telegram channel mein MP3 upload ki hai
             (Telegram file_id sirf usi bot se kaam karta hai, aur bot Admin hona chahiye).
   - Optional Secret: ACCESS_KEY (agar lagayein to calls.html mein WORKER_KEY mein wahi daalein).
4. Test URL browser mein kholein:
   https://YOUR-WORKER-URL/?ping=1
   Output: "OK: Worker active and BOT_TOKEN configured."
5. `calls.html` mein WORKER_URL ki jagah apna Worker URL paste karein (end mein "/" mat lagana).
6. Updated `calls.html` ko GitHub repo (tracker-free.github.io) mein upload/replace kar dein.

CHECKLIST:
- Agar 23 Dec ki calls par "Recording match nahi hui" aa raha ho, to "Uploaded Recordings"
  section aur Firebase `device/{uid}/songs` mein check karein ki 23 Dec ki koi MP3 upload hui
  ya nahi (agar sirf 19 Dec wali file hai to Android app ke CallRecordService / Mp3UploadService
  ka upload check karna hoga).
- Security note: Firebase Realtime Database Rules mein auth check zaroor rakhein:
  device -> $uid -> ".read": "auth != null && auth.uid == $uid"
  aur ".write": "auth != null && auth.uid == $uid"
- Telegram Bot API se lagbhag 20 MB tak ki files direct download hoti hain; badi files ke liye
  "Telegram" button se app mein khol kar save karein.
