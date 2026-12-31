package it.aprilialive.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;

import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;

/** Quello che hanno in comune l'app e l'articolo. */
final class Finestre {
    private Finestre() { }

    static boolean eNostro(Uri dove) {
        return "https".equals(dove.getScheme()) && "aprilialive.it".equals(dove.getHost());
    }

    /** Il pannello dell'admin: si apre nella finestra degli articoli, e solo lì si può usare l'impronta. */
    static boolean ePannello(Uri dove) {
        return "https".equals(dove.getScheme()) && "admin.aprilialive.it".equals(dove.getHost());
    }

    static boolean eWeb(Uri dove) {
        return "https".equals(dove.getScheme()) || "http".equals(dove.getScheme());
    }

    /** Indirizzi web che è meglio aprire con la loro app: Google Maps e WhatsApp. */
    static boolean eDiUnaltraApp(Uri dove) {
        String sito = String.valueOf(dove.getHost()), pagina = String.valueOf(dove.getPath());
        return sito.equals("wa.me") || sito.equals("maps.google.com") || sito.equals("maps.app.goo.gl")
                || (sito.matches("(www\\.)?google\\.(com|it)") && pagina.startsWith("/maps"));
    }

    static void apriFuori(Activity da, Uri dove) {
        if (!String.valueOf(dove.getScheme()).matches("https?|tel|mailto|sms|geo|whatsapp")) return;
        try {
            da.startActivity(new Intent(Intent.ACTION_VIEW, dove).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(da, R.string.nessuna_app, Toast.LENGTH_LONG).show();
        }
    }

    /** Il menù di condivisione del telefono: WhatsApp, Telegram e gli altri. */
    static void condividi(Activity da, String titolo, String testo) {
        if (testo == null) return;
        Intent invio = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, testo).putExtra(Intent.EXTRA_SUBJECT, titolo);
        da.startActivity(Intent.createChooser(invio, null));
    }

    /** La pagina c'è? Da non chiamare dal filo principale. */
    static boolean esiste(String indirizzo, int attesa) {
        HttpURLConnection filo = null;
        try {
            filo = (HttpURLConnection) new URL(indirizzo).openConnection();
            filo.setRequestMethod("HEAD");
            filo.setConnectTimeout(attesa);
            filo.setReadTimeout(attesa);
            return filo.getResponseCode() == HttpURLConnection.HTTP_OK;
        } catch (IOException e) {
            return false;
        } finally {
            if (filo != null) filo.disconnect();
        }
    }

    static void prepara(WebView pagina) {
        WebSettings s = pagina.getSettings();
        s.setJavaScriptEnabled(true); // senza, né il sito né i giornali funzionano
        s.setDomStorageEnabled(true); // preferenze e notizie salvate
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        pagina.setBackgroundColor(pagina.getContext().getColor(R.color.sfondo));
    }

    /** L'impronta per entrare nel pannello. Il telefono la concede solo ai siti legati all'app: admin/pubblico/.well-known/assetlinks.json. */
    static void permettiImpronta(WebView pagina) {
        boolean sa = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_AUTHENTICATION);
        if (sa) WebSettingsCompat.setWebAuthenticationSupport(pagina.getSettings(), WebSettingsCompat.WEB_AUTHENTICATION_SUPPORT_FOR_APP);
        Log.i("ApriliaLive", "impronta " + (sa ? "permessa" : "non disponibile")); // lo legge la prova sul telefono finto
    }

    /** Dalle ultime versioni di Android le app arrivano fin sotto l'ora e i tasti: qui si lascia lo spazio, anche per la tastiera. */
    static void staDentroLeBarre(View tutto) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return; // prima ci pensa Android
        tutto.setOnApplyWindowInsetsListener((v, spazi) -> {
            Insets i = spazi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
    }
}
