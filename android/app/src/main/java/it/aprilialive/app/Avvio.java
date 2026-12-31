package it.aprilialive.app;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/**
 * L'app: mostra aprilialive.it dentro una finestra sua, senza passare da Chrome.
 * Gli articoli dei giornali si aprono in {@link Articolo}, mappe e telefonate nelle app del telefono.
 */
public class Avvio extends Activity {
    private static final int RICHIESTA_POSIZIONE = 1;
    private static final long DOPO_UN_RIFIUTO = 3000; // millesimi di secondo

    private WebView pagina;
    private View senzaRete;
    private String origineInAttesa;
    private GeolocationPermissions.Callback rispostaInAttesa;
    private long ultimoRifiuto = -DOPO_UN_RIFIUTO;

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT);
        setContentView(R.layout.avvio);
        Finestre.staDentroLeBarre(findViewById(R.id.tutto));
        pagina = findViewById(R.id.pagina);
        senzaRete = findViewById(R.id.senza_rete);
        findViewById(R.id.riprova).setOnClickListener(v -> pagina.reload());

        Finestre.prepara(pagina);
        // Il sito riconosce l'app da qui, e dal numero capisce se è vecchia (numeroApk in app/js/installa.js)
        pagina.getSettings().setUserAgentString(pagina.getSettings().getUserAgentString() + " ApriliaLive/" + BuildConfig.VERSION_CODE);
        pagina.getSettings().setTextZoom(100); // la grandezza delle scritte si sceglie nelle Impostazioni dell'app
        pagina.setOverScrollMode(View.OVER_SCROLL_NEVER);
        pagina.setWebViewClient(new Navigazione());
        pagina.setWebChromeClient(new Permessi());
        pagina.setDownloadListener((indirizzo, chi, disposizione, tipo, peso) -> scarica(Uri.parse(indirizzo), tipo));

        if (stato == null || pagina.restoreState(stato) == null) pagina.loadUrl(daAprire(getIntent()));
    }

    /** L'indirizzo del collegamento toccato, se è del nostro sito; altrimenti il menù. */
    private String daAprire(Intent richiesta) {
        Uri dove = richiesta.getData();
        return dove != null && Finestre.eNostro(dove) ? dove.toString() : getString(R.string.indirizzo);
    }

    @Override
    protected void onNewIntent(Intent richiesta) {
        super.onNewIntent(richiesta);
        if (richiesta.getData() != null) pagina.loadUrl(daAprire(richiesta));
    }

    @Override
    protected void onSaveInstanceState(Bundle stato) {
        super.onSaveInstanceState(stato);
        pagina.saveState(stato);
    }

    @Override
    protected void onResume() {
        super.onResume();
        pagina.onResume();
    }

    @Override
    protected void onPause() {
        if (rispostaInAttesa == null) pagina.onPause(); // mentre il telefono chiede la posizione la pagina aspetta, altrimenti la richiede da capo
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        pagina.destroy();
        super.onDestroy();
    }

    /** Il sito tiene il conto delle schermate (indietro.js): quando non c'è più niente dietro, l'app si chiude. */
    @Override
    public void onBackPressed() {
        if (pagina.canGoBack()) pagina.goBack();
        else super.onBackPressed();
    }

    private class Navigazione extends WebViewClient {
        private boolean errore;

        @Override
        public boolean shouldOverrideUrlLoading(WebView vista, WebResourceRequest richiesta) {
            Uri dove = richiesta.getUrl();
            if (!richiesta.isForMainFrame() || Finestre.eNostro(dove)) return false;
            if ("aprilialive".equals(dove.getScheme())) comando(dove);
            else if (Finestre.eWeb(dove) && !Finestre.eDiUnaltraApp(dove)) startActivity(new Intent(Avvio.this, Articolo.class).setData(dove));
            else Finestre.apriFuori(Avvio.this, dove);
            return true;
        }

        @Override
        public void onPageStarted(WebView vista, String indirizzo, Bitmap icona) {
            errore = false;
        }

        @Override
        public void onReceivedError(WebView vista, WebResourceRequest richiesta, WebResourceError problema) {
            if (!richiesta.isForMainFrame()) return;
            errore = true;
            senzaRete.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView vista, String indirizzo) {
            if (!errore) senzaRete.setVisibility(View.GONE);
        }

        /** Il telefono, a corto di memoria, ha chiuso la pagina: si riparte invece di chiudere l'app. */
        @Override
        public boolean onRenderProcessGone(WebView vista, RenderProcessGoneDetail dettaglio) {
            recreate();
            return true;
        }
    }

    /**
     * Quello che il sito chiede all'app (condividi.js):
     * "aprilialive:condividi?titolo=...&testo=..." apre il menù di condivisione del telefono;
     * "aprilialive:articolo?indirizzo=...&titolo=...&testo=...&pagina=...&riserva=..." apre una notizia, con le parole per condividerla dalla barra.
     */
    private void comando(Uri dati) {
        Uri domanda = Uri.parse("https://aprilialive.it/?" + dati.toString().replaceFirst("^[^?]*\\?", "")); // così Android sa leggerne i pezzi
        if (dati.toString().startsWith("aprilialive:articolo?")) {
            String indirizzo = domanda.getQueryParameter("indirizzo");
            if (indirizzo == null || !Finestre.eWeb(Uri.parse(indirizzo))) return;
            Intent articolo = new Intent(this, Articolo.class).setData(Uri.parse(indirizzo));
            for (String nome : Articolo.PAROLE) articolo.putExtra(nome, domanda.getQueryParameter(nome));
            startActivity(articolo);
        } else {
            Finestre.condividi(this, domanda.getQueryParameter("titolo"), domanda.getQueryParameter("testo"));
        }
    }

    private class Permessi extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origine, GeolocationPermissions.Callback risposta) {
            boolean appenaRifiutata = SystemClock.elapsedRealtime() - ultimoRifiuto < DOPO_UN_RIFIUTO; // un "no" vale: non si insiste
            if (!Finestre.eNostro(Uri.parse(origine)) || appenaRifiutata) {
                risposta.invoke(origine, false, false);
            } else if (haPosizione()) {
                risposta.invoke(origine, true, false);
            } else {
                origineInAttesa = origine;
                rispostaInAttesa = risposta;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, RICHIESTA_POSIZIONE);
            }
        }
    }

    /** Basta anche la posizione approssimativa. */
    private boolean haPosizione() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int richiesta, String[] permessi, int[] esiti) {
        super.onRequestPermissionsResult(richiesta, permessi, esiti);
        if (richiesta != RICHIESTA_POSIZIONE || rispostaInAttesa == null) return;
        if (!haPosizione()) ultimoRifiuto = SystemClock.elapsedRealtime();
        rispostaInAttesa.invoke(origineInAttesa, haPosizione(), false);
        rispostaInAttesa = null;
    }

    /** Il file dell'app nuova o un PDF dei turni: lo scarica il telefono, e la sua notifica lo apre. */
    private void scarica(Uri file, String tipo) {
        if (!Finestre.eNostro(file)) return;
        String nome = file.getLastPathSegment();
        boolean app = nome != null && nome.endsWith(".apk");
        getSystemService(DownloadManager.class).enqueue(new DownloadManager.Request(file)
                .setTitle(nome)
                .setMimeType(app ? "application/vnd.android.package-archive" : tipo)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, nome));
        if (app) Toast.makeText(this, R.string.scarico, Toast.LENGTH_LONG).show(); // per un PDF bastano il pulsante e la notifica
    }
}
