# Comic Cinema (Android)

Upload a comic, manga or manhwa (CBZ, CBR, PDF, images) and it gets narrated like a movie: a cast of voices, emotions, music and sound effects. Library, playlists and "continue watching" are saved on your phone.

## Get the APK (no coding needed)

1. Create a free account at https://github.com and make a **new repository** (public or private).
2. Upload everything in this folder to it. On the repo page choose **Add file > Upload files** and drag in all files and folders. The `.github` folder is hidden on some systems, so make sure it is included, or the build won't start.
3. Open the **Actions** tab. If asked, click "I understand my workflows, enable them". The build starts by itself after you upload (or press **Run workflow** on "Build APK").
4. Wait about 5 to 10 minutes for a green tick.
5. Open the **Releases** section on the repo's main page. Download `ComicCinema.apk`. (It is also available as an artifact on the finished Actions run.)

## Install on a Samsung S23

1. Open the downloaded APK from the browser's downloads or the My Files app.
2. When asked, allow your browser or My Files to **install unknown apps**, then go back and tap Install.
3. If Play Protect warns about an unknown developer, choose **Install anyway**. The app is signed with a debug key because it isn't on the Play Store.

## First launch

The app reads comic pages with an AI model, so it needs a key:

1. Tap the gear icon in the top bar.
2. Create a free Gemini key at https://aistudio.google.com/apikey and paste it in. Tap **Test key**.
3. Upload a comic and press play.

The key stays on your phone. Pages are sent to the AI provider you choose in order to be read. Free tiers have daily limits, so a long series may need to be read over several days (progress is saved).

## Notes

- Voices come from the Android text-to-speech engine. For better voices, install more voices in Settings > General management > Language > Text-to-speech output.
- Voices are role-based (hero, villain, female, young and so on). They are not copies of real actors.
- To update: change files in the repo and the APK is rebuilt and replaces the one in Releases.
