package it.aprilialive.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

/** L'articolo del giornale (o un altro sito, o il pannello), con la nostra barra: X per chiudere, nome del sito, Condividi, "Apri nel browser". */
public class Articolo extends Activity {
    /** Le parole per condividere, preparate dal sito: titolo, testo con la nostra pagina, indirizzo della nostra pagina, testo di riserva con il link del giornale. */
    static final String[] PAROLE = {"titolo", "testo", "pagina", "riserva"};
    private static final int ATTESA = 1500; // millesimi di secondo
    private static final int SCELTA_IMMAGINE = 1;

    private WebView pagina;
    private TextView sito;
    private ValueCallback<Uri[]> immagineInAttesa;

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        Uri dove = getIntent().getData();
        if (dove == null || !Finestre.eWeb(dove)) { finish(); return; }
        setContentView(R.layout.articolo);
        Finestre.staDentroLeBarre(findViewById(R.id.tutto));
        pagina = findViewById(R.id.pagina);
        sito = findViewById(R.id.sito);
        ProgressBar avanzamento = findViewById(R.id.avanzamento);
        mostraSito(dove);

        findViewById(R.id.chiudi).setOnClickListener(v -> finish());
        findViewById(R.id.fuori).setOnClickListener(v -> {
            String ora = pagina.getUrl();
            Finestre.apriFuori(this, ora == null ? dove : Uri.parse(ora));
        });

        View condividi = findViewById(R.id.condividi);
        if (Finestre.ePannello(dove)) condividi.setVisibility(View.GONE);
        condividi.setOnClickListener(v -> condividi(v));

        Finestre.prepara(pagina);
        if (Finestre.ePannello(dove)) Finestre.permettiImpronta(pagina);
        pagina.setDownloadListener((indirizzo, chi, disposizione, tipo, peso) -> Finestre.apriFuori(this, Uri.parse(indirizzo)));
        pagina.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView vista, WebResourceRequest richiesta) {
                Uri prossimo = richiesta.getUrl();
                if (Finestre.eWeb(prossimo) && !Finestre.eDiUnaltraApp(prossimo)) return false;
                if (richiesta.isForMainFrame() && richiesta.hasGesture()) Finestre.apriFuori(Articolo.this, prossimo); // mai da sola: certe pubblicità ci provano
                return true;
            }

            @Override
            public void onPageFinished(WebView vista, String indirizzo) {
                mostraSito(Uri.parse(indirizzo));
            }

            @Override
            public boolean onRenderProcessGone(WebView vista, RenderProcessGoneDetail dettaglio) {
                finish();
                return true;
            }
        });
        pagina.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView vista, int parte) {
                avanzamento.setProgress(parte);
                avanzamento.setVisibility(parte < 100 ? View.VISIBLE : View.INVISIBLE);
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origine, GeolocationPermissions.Callback risposta) {
                risposta.invoke(origine, false, false); // la posizione è solo per la nostra app, mai per i giornali
            }

            /** L'immagine di un messaggio (admin/pubblico/js/messaggi.js). Solo per il pannello: ai giornali i file del telefono non servono. */
            @Override
            public boolean onShowFileChooser(WebView vista, ValueCallback<Uri[]> risposta, FileChooserParams richiesta) {
                if (vista.getUrl() == null || !Finestre.ePannello(Uri.parse(vista.getUrl()))) return false;
                if (immagineInAttesa != null) immagineInAttesa.onReceiveValue(null);
                immagineInAttesa = risposta;
                try {
                    startActivityForResult(richiesta.createIntent(), SCELTA_IMMAGINE);
                } catch (ActivityNotFoundException e) {
                    immagineInAttesa = null;
                    Toast.makeText(Articolo.this, R.string.nessuna_app, Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });
        if (stato == null || pagina.restoreState(stato) == null) pagina.loadUrl(dove.toString());
    }

    /**
     * Si manda la nostra pagina della notizia, che in chat ha foto e fascia. Se non è ancora pronta, il link del giornale.
     * Chi dall'articolo è passato a un'altra pagina manda quella che sta guardando.
     */
    private void condividi(View tasto) {
        String titolo = getIntent().getStringExtra("titolo"), testo = getIntent().getStringExtra("testo"), nostra = getIntent().getStringExtra("pagina");
        String riserva = getIntent().getStringExtra("riserva");
        if (riserva == null || pagina.canGoBack()) {
            String ora = pagina.getUrl() == null ? String.valueOf(getIntent().getData()) : pagina.getUrl();
            Finestre.condividi(this, pagina.getTitle(), ora);
            return;
        }
        if (testo == null || nostra == null || !Finestre.eNostro(Uri.parse(nostra))) { Finestre.condividi(this, titolo, riserva); return; }
        tasto.setEnabled(false); // un tocco solo, mentre si controlla
        new Thread(() -> {
            boolean pronta = Finestre.esiste(nostra, ATTESA);
            runOnUiThread(() -> {
                tasto.setEnabled(true);
                if (!isFinishing() && !isDestroyed()) Finestre.condividi(this, titolo, pronta ? testo : riserva);
            });
        }).start();
    }

    /** Anche chi torna indietro senza scegliere va detto alla pagina, altrimenti il tasto non risponde più. */
    @Override
    protected void onActivityResult(int richiesta, int esito, Intent dati) {
        super.onActivityResult(richiesta, esito, dati);
        if (richiesta != SCELTA_IMMAGINE || immagineInAttesa == null) return;
        immagineInAttesa.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(esito, dati));
        immagineInAttesa = null;
    }

    private void mostraSito(Uri dove) {
        String nome = Finestre.ePannello(dove) ? getString(R.string.pannello) : dove.getHost();
        if (nome != null) sito.setText(nome.replaceFirst("^www\\.", ""));
    }

    @Override
    protected void onSaveInstanceState(Bundle stato) {
        super.onSaveInstanceState(stato);
        if (pagina != null) pagina.saveState(stato);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pagina != null) pagina.onResume();
    }

    @Override
    protected void onPause() {
        if (pagina != null) pagina.onPause(); // i video si fermano
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (pagina != null) pagina.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (pagina != null && pagina.canGoBack()) pagina.goBack();
        else super.onBackPressed();
    }
}
