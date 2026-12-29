package it.aprilialive.app;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.TextView;

/** L'articolo del giornale (o un altro sito, o il pannello), con la nostra barra: X per chiudere, nome del sito, "Apri nel browser". */
public class Articolo extends Activity {
    private WebView pagina;
    private TextView sito;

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
        });
        if (stato == null || pagina.restoreState(stato) == null) pagina.loadUrl(dove.toString());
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
