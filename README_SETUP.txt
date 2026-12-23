================================================================
CALLS MP3 DIRECT DOWNLOAD FIX - SETUP GUIDE (Android + GitHub)
================================================================

ZIP MEIN KYA HAI:
1. calls.html            -> Tumhare GitHub Pages dashboard (Personal Tracker Free) ki fixed file
                            (ye ./app.js, style.css aur dashboard.html ke saath kaam karti hai).
2. calls-standalone.html -> Agar standalone Firebase Compat page use karna ho to ye wali file hai.
3. cloudflare-worker.js  -> Free proxy code jo private Telegram channel se file_id ke zariye
                            direct MP3 download aur inline Play chalata hai (BOT_TOKEN safe rehta hai).
4. README_SETUP.txt      -> Ye setup guide.

KYUN ZARURI HAI CLOUDFLARE WORKER?
Pehle download button seedha Telegram ke post_link (t.me/c/...) par bhej raha tha,
isliye browser mein MP3 download nahi hoti thi. Direct download ke liye BOT_TOKEN lagta hai,
aur GitHub Pages HTML mein BOT_TOKEN rakhna unsafe hota hai. Cloudflare Worker free hai
aur token server side par chhupa rehta hai.

----------------------------------------------------------------
STEP 1: Cloudflare Worker Deploy Karein (Phone Browser se)
----------------------------------------------------------------
1. Browser mein https://dash.cloudflare.com khol kar free login / signup karein.
2. Menu -> Workers & Pages -> Create -> Create Worker par tap karein -> Deploy karein.
3. Worker open karke "Edit code" par tap karein.
4. Purana code hata kar cloudflare-worker.js ka poora code paste karein -> Deploy karein.
5. Ab Worker ke Settings -> Variables and Secrets mein jayein -> Add:
   - Type  : Secret
   - Name  : BOT_TOKEN
   - Value : Apna Telegram Bot Token (ye bot private channel mein Admin hona chahiye)
   (Save / Deploy changes kar dein.)
6. Optional Security (recommended): Ek aur Secret add karein:
   - Name  : ACCESS_KEY
   - Value : Koi bhi lambi secret string (jaise: my_secret_98421)
   (Agar ye set kiya, to HTML file mein WORKER_KEY mein bhi yahi exact string daalna hoga.)
7. Worker ka URL copy kar lein. Example:
   https://mp3-proxy.yourname.workers.dev

Test: Browser mein ye URL kholein:
   https://YOUR-WORKER-URL/?ping=1
Screen par "OK: Worker active and BOT_TOKEN configured." aana chahiye.

----------------------------------------------------------------
STEP 2: HTML File Update Karein (Acode ya GitHub Website se)
----------------------------------------------------------------
1. calls.html ko open karein (Acode app ya GitHub repo edit mode mein).
2. Neeche wali line dhoondhein:
   const WORKER_URL = "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev";
3. Iski jagah apna copy kiya hua Worker URL daalein (aakhiri "/" mat lagana).
4. Agar Cloudflare mein ACCESS_KEY lagaya tha to const WORKER_KEY = ""; mein wahi value daalein.
5. Save karein.

Note: Agar calls-standalone.html use kar rahe ho to usme firebaseConfig mein apna
real apiKey, projectId, authDomain, appId wagairah bhi bharna hoga.
calls.html (Personal Tracker Free) mein Firebase config pehle se ./app.js se aata hai.

----------------------------------------------------------------
STEP 3: GitHub Repository par Upload Karein
----------------------------------------------------------------
1. Apne GitHub repo mein jahan app.js, style.css aur dashboard.html rakhe hain,
   wahan apni updated calls.html upload / commit (replace) kar dein.
2. 1-2 minute baad GitHub Pages refresh karke Calls page kholein.
3. Har matched call ke neeche 3 options dikhenge:
   - Download MP3  -> seedha phone Downloads mein .mp3 save hoga
   - Play          -> wahin card ke andar audio play hoga
   - Telegram      -> backup ke liye Telegram app mein post khulega

----------------------------------------------------------------
CHECKLIST AGAR KOI ERROR AAYE
----------------------------------------------------------------
- "Telegram getFile failed": Check karo ki bot private channel mein Admin hai aur
  Firebase ke device/{uid}/songs mein sahi file_id save ho raha hai.
- "20 MB se badi file": Telegram Bot API ki official limit 20 MB per file hoti hai;
  uske upar wali file "Telegram" button se app mein khol kar save karein.
- "Forbidden: invalid or missing key": Cloudflare ACCESS_KEY aur HTML WORKER_KEY match nahi kar rahe.
- "Direct Download Setup Pending" yellow banner dikh raha hai: Iska matlab WORKER_URL
  abhi replace nahi hua hai.
- Security tip: Agar BOT_TOKEN kahin chat ya screenshot mein leak ho gaya ho to @BotFather
  se /revoke karke naya token generate kar lena.
