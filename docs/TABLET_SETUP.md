# Running EchoLink on a tablet

A tablet reaches the laptop over Wi-Fi by its LAN address. Browsers only allow the microphone (Content library) and
service workers (offline mode) on **https** pages, or on `localhost`, so there is an HTTPS preview:

```bash
npm run preview:https   # builds, then API on :4000 + built app on https://<laptop-LAN-IP>:4443 (printed as "Network")
```

Keep the laptop and tablet on the same Wi-Fi, and allow Node.js through the Windows firewall when asked.

## Quick check (no setup)

A self-signed certificate is generated. The tablet's browser warns once (*Advanced → Proceed*). After that the app
and the microphone work, but **Chrome will not install the service worker** for an untrusted certificate, so there is
no offline mode. The app logs a warning and otherwise works online.

## Full PWA with offline mode

Use a certificate the tablet trusts, made with [mkcert](https://github.com/FiloSottile/mkcert):

```bash
mkcert -install                                   # once per laptop: creates a local certificate authority
mkdir frontend/certs
mkcert -cert-file frontend/certs/echolink.pem -key-file frontend/certs/echolink-key.pem localhost 127.0.0.1 <laptop-LAN-IP>
```

Copy `rootCA.pem` from the folder printed by `mkcert -CAROOT` to the tablet and install it as a trusted CA:

- **Android:** Settings → Security → Encryption & credentials → Install a certificate → CA certificate.
- **iPad:** AirDrop or email it → Settings → *Profile Downloaded* → Install → Settings → General → About →
  Certificate Trust Settings → turn it on.

`npm run preview:https` uses `frontend/certs/` automatically when both files are there. The folder is in
`.gitignore`, so keys are never committed. Then open the Network URL on the tablet, log in once with Wi-Fi, and
(optionally) *Add to Home Screen* to run EchoLink full-screen as an app.

## Notes

- On the laptop itself, `npm run preview` (http://localhost:4173) has full offline mode with no certificate.
- **Clearing a tablet:** Chrome → Settings → Site settings → the EchoLink address → *Clear data* removes the cached
  app, media and IndexedDB, **including records not yet uploaded**. Check that the home screen says *"All saved"*
  first.
- App updates are installed only on the home or login screen, never in the middle of a session.
